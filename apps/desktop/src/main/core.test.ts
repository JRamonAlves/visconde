import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createCore } from "./core";

let scratch: string;
let appDataDir: string;

beforeEach(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "visconde-core-")));
  appDataDir = join(scratch, "app-data");
});

afterEach(async () => {
  await rm(scratch, { recursive: true, force: true });
});

function gitIgnores(dir: string, path: string): boolean {
  try {
    execFileSync("git", ["check-ignore", "-q", path], { cwd: dir });
    return true;
  } catch {
    return false;
  }
}

async function gitRepo(name: string): Promise<string> {
  const dir = join(scratch, name);
  await mkdir(dir, { recursive: true });
  execFileSync("git", ["init", "-q"], { cwd: dir });
  return dir;
}

describe("abrir repositório", () => {
  it("recusa um diretório que não é repositório Git e não abre o projeto", async () => {
    const dir = join(scratch, "solto");
    await mkdir(dir);
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app", addToGitignore: false });

    expect(result).toMatchObject({ ok: false, error: "not_git" });
    expect(core.project()).toBeNull();
  });

  it("abre um repositório Git com o snapshot no diretório de dados do Visconde", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app", addToGitignore: false });

    expect(result.ok).toBe(true);
    const project = core.project()!;
    expect(project).toMatchObject({ name: "loja", root: dir, snapshotLocation: "app" });
    expect(project.snapshotPath.startsWith(appDataDir + "/")).toBe(true);
    expect(project.snapshotPath.endsWith("/snapshot.json")).toBe(true);
  });

  it("dá a cada repositório o seu snapshot no diretório de dados, estável entre aberturas", async () => {
    const a = await gitRepo("a/loja");
    const b = await gitRepo("b/loja");

    const pathOf = async (dir: string) => {
      const result = await createCore({ appDataDir }).open({ dir, snapshotLocation: "app", addToGitignore: false });
      return result.ok ? result.project.snapshotPath : null;
    };

    expect(await pathOf(a)).not.toBe(await pathOf(b));
    expect(await pathOf(a)).toBe(await pathOf(a));
  });

  it("guarda o snapshot em .visconde/ quando o usuário escolhe o repositório, sem tocar no .gitignore se ele recusar", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: false });

    expect(core.project()!.snapshotPath).toBe(join(dir, ".visconde", "snapshot.json"));
    await expect(readFile(join(dir, ".gitignore"), "utf8")).rejects.toThrow();
  });

  it("inclui .visconde/ no .gitignore quando o usuário aceita, sem estragar as regras que já existiam", async () => {
    const dir = await gitRepo("loja");
    await writeFile(join(dir, ".gitignore"), "node_modules");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(gitIgnores(dir, ".visconde/snapshot.json")).toBe(true);
    expect(gitIgnores(dir, "node_modules/x.js")).toBe(true);
  });

  it("não mexe no .gitignore quando .visconde/ já está ignorado", async () => {
    const dir = await gitRepo("loja");
    await writeFile(join(dir, ".gitignore"), ".visconde\n");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe(".visconde\n");
  });
});

describe("inspecionar diretório antes de abrir", () => {
  it("avisa que o diretório não é repositório Git", async () => {
    const dir = join(scratch, "solto");
    await mkdir(dir);

    expect(await createCore({ appDataDir }).inspect(dir)).toMatchObject({ ok: false, error: "not_git" });
  });

  it("aponta a raiz do repositório e se .visconde/ já está ignorado", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: true, root: dir, name: "loja", snapshotDirIgnored: false });

    await writeFile(join(dir, ".gitignore"), "dist/\n.visconde/\n");
    expect(await core.inspect(dir)).toMatchObject({ ok: true, snapshotDirIgnored: true });
  });

  it("mostra, para cada local, o mesmo caminho de snapshot que a abertura usa", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    const inspected = await core.inspect(dir);
    const inApp = await core.open({ dir, snapshotLocation: "app", addToGitignore: false });
    const inRepo = await core.open({ dir, snapshotLocation: "repo", addToGitignore: false });

    expect(inspected.ok && inspected.snapshotPaths).toEqual({
      app: inApp.ok && inApp.project.snapshotPath,
      repo: inRepo.ok && inRepo.project.snapshotPath,
    });
  });

  it("não abre o projeto ao inspecionar", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    await core.inspect(dir);

    expect(core.project()).toBeNull();
  });
});
