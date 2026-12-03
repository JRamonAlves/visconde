import { execFileSync } from "node:child_process";
import { chmod, mkdtemp, mkdir, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCore } from "./core";

let scratch: string;
let appDataDir: string;

beforeEach(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "visconde-core-")));
  appDataDir = join(scratch, "app-data");
});

afterEach(async () => {
  vi.unstubAllEnvs();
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

  it("abre a raiz do repositório quando o usuário escolhe uma subpasta", async () => {
    const dir = await gitRepo("loja");
    await mkdir(join(dir, "src", "pedidos"), { recursive: true });
    const core = createCore({ appDataDir });

    await core.open({ dir: join(dir, "src", "pedidos"), snapshotLocation: "app", addToGitignore: false });

    expect(core.project()).toMatchObject({ name: "loja", root: dir });
  });

  it("preserva espaços no fim do nome do diretório", async () => {
    const dir = await gitRepo("loja ");
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app", addToGitignore: false });

    expect(result).toMatchObject({ ok: true, project: { name: "loja ", root: dir } });
  });

  it("ignora GIT_DIR e GIT_WORK_TREE herdados do ambiente", async () => {
    const other = await gitRepo("outro");
    vi.stubEnv("GIT_DIR", join(other, ".git"));
    vi.stubEnv("GIT_WORK_TREE", other);
    const dir = join(scratch, "solto");
    await mkdir(dir);

    expect(await createCore({ appDataDir }).inspect(dir)).toMatchObject({ ok: false, error: "not_git" });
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

describe("escrever no .gitignore", () => {
  it("não segue um .gitignore que é symlink para fora do repositório, e não abre o projeto", async () => {
    const dir = await gitRepo("loja");
    const outside = join(scratch, "bashrc");
    await writeFile(outside, "export PATH\n");
    await symlink(outside, join(dir, ".gitignore"));
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(result).toMatchObject({ ok: false, error: "gitignore_failed" });
    expect(await readFile(outside, "utf8")).toBe("export PATH\n");
    expect(core.project()).toBeNull();
  });

  it.skipIf(process.getuid?.() === 0)("devolve um erro legível quando o repositório não tem permissão de escrita", async () => {
    const dir = await gitRepo("loja");
    await chmod(dir, 0o555);
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });
    await chmod(dir, 0o755);

    expect(result).toMatchObject({ ok: false, error: "gitignore_failed", message: expect.stringContaining("sem permissão de escrita") });
    expect(core.project()).toBeNull();
  });

  it("mantém os finais de linha CRLF de um .gitignore do Windows", async () => {
    const dir = await gitRepo("loja");
    await writeFile(join(dir, ".gitignore"), "node_modules\r\ndist");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe("node_modules\r\ndist\r\n.visconde/\r\n");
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

  it("considera .visconde/ ignorado mesmo quando o snapshot já foi commitado", async () => {
    const dir = await gitRepo("loja");
    await mkdir(join(dir, ".visconde"));
    await writeFile(join(dir, ".visconde", "snapshot.json"), "{}");
    execFileSync("git", ["add", ".visconde/snapshot.json"], { cwd: dir });
    await writeFile(join(dir, ".gitignore"), ".visconde/\n");
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: true, snapshotDirIgnored: true });
    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });
    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe(".visconde/\n");
  });

  it("não abre o projeto ao inspecionar", async () => {
    const dir = await gitRepo("loja");
    const core = createCore({ appDataDir });

    await core.inspect(dir);

    expect(core.project()).toBeNull();
  });
});

describe("falhas do git", () => {
  it("diz que o Git não foi encontrado, em vez de dizer que o diretório não é repositório", async () => {
    const dir = await gitRepo("loja");
    const emptyBin = join(scratch, "bin-vazio");
    await mkdir(emptyBin);
    vi.stubEnv("PATH", emptyBin);
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: false, error: "git_missing" });
    expect(await core.open({ dir, snapshotLocation: "app", addToGitignore: false })).toMatchObject({ ok: false, error: "git_missing" });
    expect(core.project()).toBeNull();
  });
});

describe("repositório desconhecido não executa código ao ser aberto", () => {
  it("não roda o core.fsmonitor do repositório ao inspecionar nem ao abrir", async () => {
    const dir = await gitRepo("hostil");
    await writeFile(join(dir, "a.ts"), "export {};\n");
    execFileSync("git", ["add", "a.ts"], { cwd: dir });
    const marker = join(scratch, "fsmonitor-rodou");
    execFileSync("git", ["config", "core.fsmonitor", `touch '${marker}'; false`], { cwd: dir });
    const core = createCore({ appDataDir });

    await core.inspect(dir);
    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    await expect(readFile(marker)).rejects.toThrow();
  });
});
