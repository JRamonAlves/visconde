import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFile, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import type { InspectResult, OpenRequest, OpenResult, Project, SnapshotLocation } from "../shared/api";

const exec = promisify(execFile);

/** Pasta do snapshot dentro do repositório (ADR-0033). */
const SNAPSHOT_DIR = ".visconde";
const SNAPSHOT_FILE = "snapshot.json";

const notGit = { ok: false, error: "not_git", message: "Este diretório não é um repositório Git." } as const;

export interface CoreOptions {
  /** Diretório de dados do Visconde (ADR-0038). */
  appDataDir: string;
}

/** Núcleo do main process, sem Electron. O Electron só liga o IPC a esta interface. */
export function createCore({ appDataDir }: CoreOptions) {
  let current: Project | null = null;

  return {
    async inspect(dir: string): Promise<InspectResult> {
      const root = await gitRoot(dir);
      if (!root) return notGit;
      return {
        ok: true,
        root,
        name: basename(root),
        snapshotDirIgnored: await snapshotDirIgnored(root),
        snapshotPaths: { app: snapshotPath(root, "app"), repo: snapshotPath(root, "repo") },
      };
    },
    async open(request: OpenRequest): Promise<OpenResult> {
      const root = await gitRoot(request.dir);
      if (!root) return notGit;
      if (request.snapshotLocation === "repo" && request.addToGitignore && !(await snapshotDirIgnored(root))) {
        await ignoreSnapshotDir(root);
      }
      const name = basename(root);
      current = { name, root, snapshotLocation: request.snapshotLocation, snapshotPath: snapshotPath(root, request.snapshotLocation) };
      return { ok: true, project: current };
    },
    project(): Project | null {
      return current;
    },
  };

  function snapshotPath(root: string, location: SnapshotLocation): string {
    if (location === "repo") return join(root, SNAPSHOT_DIR, SNAPSHOT_FILE);
    // O hash da raiz separa repositórios de mesmo nome; o nome deixa a pasta legível.
    const id = createHash("sha256").update(root).digest("hex").slice(0, 12);
    return join(appDataDir, "projetos", `${basename(root)}-${id}`, SNAPSHOT_FILE);
  }
}

async function gitRoot(dir: string): Promise<string | null> {
  try {
    const { stdout } = await exec("git", ["rev-parse", "--show-toplevel"], { cwd: dir });
    return stdout.trim();
  } catch {
    return null;
  }
}

async function snapshotDirIgnored(root: string): Promise<boolean> {
  try {
    await exec("git", ["check-ignore", "-q", `${SNAPSHOT_DIR}/${SNAPSHOT_FILE}`], { cwd: root });
    return true;
  } catch {
    return false;
  }
}

/** Acrescenta `.visconde/` ao `.gitignore` da raiz, preservando o que já existe. */
async function ignoreSnapshotDir(root: string): Promise<void> {
  const path = join(root, ".gitignore");
  const existing = await readFile(path, "utf8").catch(() => "");
  const separator = existing === "" || existing.endsWith("\n") ? "" : "\n";
  await appendFile(path, `${separator}${SNAPSHOT_DIR}/\n`);
}
