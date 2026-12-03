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

describe("opening a repository", () => {
  it("rejects a directory that is not a Git repository and does not open the project", async () => {
    const dir = join(scratch, "loose");
    await mkdir(dir);
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app" });

    expect(result).toMatchObject({ ok: false, error: "not_git" });
    expect(core.project()).toBeNull();
  });

  it("opens the repository root when the user picks a subfolder", async () => {
    const dir = await gitRepo("shop");
    await mkdir(join(dir, "src", "orders"), { recursive: true });
    const core = createCore({ appDataDir });

    await core.open({ dir: join(dir, "src", "orders"), snapshotLocation: "app" });

    expect(core.project()).toMatchObject({ name: "shop", root: dir });
  });

  it("keeps trailing spaces in the directory name", async () => {
    const dir = await gitRepo("shop ");
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app" });

    expect(result).toMatchObject({ ok: true, project: { name: "shop ", root: dir } });
  });

  it("ignores GIT_DIR and GIT_WORK_TREE inherited from the environment", async () => {
    const other = await gitRepo("other");
    vi.stubEnv("GIT_DIR", join(other, ".git"));
    vi.stubEnv("GIT_WORK_TREE", other);
    const dir = join(scratch, "loose");
    await mkdir(dir);

    expect(await createCore({ appDataDir }).inspect(dir)).toMatchObject({ ok: false, error: "not_git" });
  });

  it("opens a Git repository with the snapshot in Visconde's data directory", async () => {
    const dir = await gitRepo("shop");
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "app" });

    expect(result.ok).toBe(true);
    const project = core.project();
    expect(project).toMatchObject({ name: "shop", root: dir, snapshotLocation: "app" });
    expect(project?.snapshotPath.startsWith(appDataDir + "/")).toBe(true);
    expect(project?.snapshotPath.endsWith("/snapshot.json")).toBe(true);
  });

  it("gives each repository its own snapshot in the data directory, stable across openings", async () => {
    const a = await gitRepo("a/shop");
    const b = await gitRepo("b/shop");

    const pathOf = async (dir: string) => {
      const result = await createCore({ appDataDir }).open({ dir, snapshotLocation: "app" });
      return result.ok ? result.project.snapshotPath : null;
    };

    expect(await pathOf(a)).not.toBe(await pathOf(b));
    expect(await pathOf(a)).toBe(await pathOf(a));
  });

  it("stores the snapshot in .visconde/ when the user picks the repository, leaving .gitignore alone if they decline", async () => {
    const dir = await gitRepo("shop");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: false });

    expect(core.project()?.snapshotPath).toBe(join(dir, ".visconde", "snapshot.json"));
    await expect(readFile(join(dir, ".gitignore"), "utf8")).rejects.toThrow();
  });

  it("adds .visconde/ to .gitignore when the user accepts, keeping the existing rules", async () => {
    const dir = await gitRepo("shop");
    await writeFile(join(dir, ".gitignore"), "node_modules");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(gitIgnores(dir, ".visconde/snapshot.json")).toBe(true);
    expect(gitIgnores(dir, "node_modules/x.js")).toBe(true);
  });

  it("leaves .gitignore alone when .visconde/ is already ignored", async () => {
    const dir = await gitRepo("shop");
    await writeFile(join(dir, ".gitignore"), ".visconde\n");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe(".visconde\n");
  });
});

describe("writing .gitignore", () => {
  it("does not follow a .gitignore symlinked outside the repository, and does not open the project", async () => {
    const dir = await gitRepo("shop");
    const outside = join(scratch, "bashrc");
    await writeFile(outside, "export PATH\n");
    await symlink(outside, join(dir, ".gitignore"));
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(result).toMatchObject({ ok: false, error: "gitignore_failed" });
    expect(await readFile(outside, "utf8")).toBe("export PATH\n");
    expect(core.project()).toBeNull();
  });

  it.skipIf(process.getuid?.() === 0)("returns a readable error when the repository is not writable", async () => {
    const dir = await gitRepo("shop");
    await chmod(dir, 0o555);
    const core = createCore({ appDataDir });

    const result = await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });
    await chmod(dir, 0o755);

    expect(result).toMatchObject({ ok: false, error: "gitignore_failed" });
    expect(result.ok ? "" : result.message).toContain("no write permission");
    expect(core.project()).toBeNull();
  });

  it("keeps the CRLF line endings of a Windows .gitignore", async () => {
    const dir = await gitRepo("shop");
    await writeFile(join(dir, ".gitignore"), "node_modules\r\ndist");
    const core = createCore({ appDataDir });

    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe("node_modules\r\ndist\r\n.visconde/\r\n");
  });
});

describe("inspecting a directory before opening", () => {
  it("reports that the directory is not a Git repository", async () => {
    const dir = join(scratch, "loose");
    await mkdir(dir);

    expect(await createCore({ appDataDir }).inspect(dir)).toMatchObject({ ok: false, error: "not_git" });
  });

  it("reports the repository root and whether .visconde/ is already ignored", async () => {
    const dir = await gitRepo("shop");
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: true, root: dir, name: "shop", snapshotDirIgnored: false });

    await writeFile(join(dir, ".gitignore"), "dist/\n.visconde/\n");
    expect(await core.inspect(dir)).toMatchObject({ ok: true, snapshotDirIgnored: true });
  });

  it("shows, for each location, the same snapshot path that opening uses", async () => {
    const dir = await gitRepo("shop");
    const core = createCore({ appDataDir });

    const inspected = await core.inspect(dir);
    const inApp = await core.open({ dir, snapshotLocation: "app" });
    const inRepo = await core.open({ dir, snapshotLocation: "repo", addToGitignore: false });

    expect(inspected.ok && inspected.snapshotPaths).toEqual({
      app: inApp.ok && inApp.project.snapshotPath,
      repo: inRepo.ok && inRepo.project.snapshotPath,
    });
  });

  it("treats .visconde/ as ignored even when the snapshot is already committed", async () => {
    const dir = await gitRepo("shop");
    await mkdir(join(dir, ".visconde"));
    await writeFile(join(dir, ".visconde", "snapshot.json"), "{}");
    execFileSync("git", ["add", ".visconde/snapshot.json"], { cwd: dir });
    await writeFile(join(dir, ".gitignore"), ".visconde/\n");
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: true, snapshotDirIgnored: true });
    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });
    expect(await readFile(join(dir, ".gitignore"), "utf8")).toBe(".visconde/\n");
  });

  it("does not open the project when inspecting", async () => {
    const dir = await gitRepo("shop");
    const core = createCore({ appDataDir });

    await core.inspect(dir);

    expect(core.project()).toBeNull();
  });
});

describe("git failures", () => {
  it("says Git was not found, instead of saying the directory is not a repository", async () => {
    const dir = await gitRepo("shop");
    const emptyBin = join(scratch, "empty-bin");
    await mkdir(emptyBin);
    vi.stubEnv("PATH", emptyBin);
    const core = createCore({ appDataDir });

    expect(await core.inspect(dir)).toMatchObject({ ok: false, error: "git_missing" });
    expect(await core.open({ dir, snapshotLocation: "app" })).toMatchObject({ ok: false, error: "git_missing" });
    expect(core.project()).toBeNull();
  });
});

describe("an unknown repository runs no code when opened", () => {
  it("does not run the repository's core.fsmonitor when inspecting or opening", async () => {
    const dir = await gitRepo("hostile");
    await writeFile(join(dir, "a.ts"), "export {};\n");
    execFileSync("git", ["add", "a.ts"], { cwd: dir });
    const marker = join(scratch, "fsmonitor-ran");
    execFileSync("git", ["config", "core.fsmonitor", `touch '${marker}'; false`], { cwd: dir });
    const core = createCore({ appDataDir });

    await core.inspect(dir);
    await core.open({ dir, snapshotLocation: "repo", addToGitignore: true });

    await expect(readFile(marker)).rejects.toThrow();
  });
});
