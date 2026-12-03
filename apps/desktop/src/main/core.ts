import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import type { InspectResult, OpenError, OpenRequest, OpenResult, Project, SnapshotLocation } from "../shared/api";

const exec = promisify(execFile);

/**
 * Roda o git no diretório, sem as variáveis `GIT_*` herdadas (como `GIT_DIR` vindo de um hook),
 * que fariam o git olhar outro repositório.
 */
function git(args: string[], cwd: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
  return exec("git", args, { cwd, env });
}

/** Pasta do snapshot dentro do repositório (ADR-0033). */
const SNAPSHOT_DIR = ".visconde";
const SNAPSHOT_FILE = "snapshot.json";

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
      if (typeof root !== "string") return root;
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
      if (typeof root !== "string") return root;
      if (request.snapshotLocation === "repo" && request.addToGitignore && !(await snapshotDirIgnored(root))) {
        const failure = await ignoreSnapshotDir(root);
        if (failure) return failure;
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

/** Raiz do repositório Git que contém `dir`, ou o motivo de não haver uma. */
async function gitRoot(dir: string): Promise<string | OpenError> {
  try {
    const { stdout } = await git(["rev-parse", "--show-toplevel"], dir);
    // Só a quebra de linha final: espaços podem fazer parte do caminho.
    return stdout.replace(/\r?\n$/, "");
  } catch (error) {
    return gitFailure(error);
  }
}

function gitFailure(error: unknown): OpenError {
  const { code, stderr } = error as { code?: unknown; stderr?: string };
  if (code === "ENOENT") {
    return { ok: false, error: "git_missing", message: "O Git não foi encontrado. Instale o Git e abra o Visconde de novo." };
  }
  const detail = (stderr ?? "").trim();
  if (detail === "" || /not a git repository/i.test(detail)) {
    return { ok: false, error: "not_git", message: "Este diretório não é um repositório Git." };
  }
  // Por exemplo `dubious ownership` (safe.directory) ou, no macOS, o git sem as Command Line Tools.
  return { ok: false, error: "git_failed", message: `O Git falhou neste diretório: ${detail}` };
}

async function snapshotDirIgnored(root: string): Promise<boolean> {
  try {
    // `--no-index` não lê o índice: assim o `core.fsmonitor` do repositório não roda, e um
    // snapshot já commitado também conta como ignorado.
    await git(["check-ignore", "-q", "--no-index", `${SNAPSHOT_DIR}/${SNAPSHOT_FILE}`], root);
    return true;
  } catch {
    return false;
  }
}

/**
 * Acrescenta `.visconde/` ao `.gitignore` da raiz, preservando o que já existe.
 * Recusa um `.gitignore` que não seja um arquivo comum: um symlink levaria a escrita para fora
 * do repositório.
 */
async function ignoreSnapshotDir(root: string): Promise<OpenError | null> {
  let file: FileHandle | undefined;
  try {
    file = await open(join(root, ".gitignore"), constants.O_RDWR | constants.O_APPEND | constants.O_CREAT | constants.O_NOFOLLOW);
    if (!(await file.stat()).isFile()) throw Object.assign(new Error("não é um arquivo comum"), { code: "ENOTFILE" });
    const existing = await file.readFile("utf8");
    const eol = existing.includes("\r\n") ? "\r\n" : "\n";
    const separator = existing === "" || existing.endsWith("\n") ? "" : eol;
    await file.appendFile(`${separator}${SNAPSHOT_DIR}/${eol}`);
    return null;
  } catch (error) {
    return { ok: false, error: "gitignore_failed", message: `Não foi possível incluir ${SNAPSHOT_DIR}/ no .gitignore: ${gitignoreReason(error)}.` };
  } finally {
    await file?.close();
  }
}

function gitignoreReason(error: unknown): string {
  switch ((error as { code?: unknown }).code) {
    case "ELOOP":
    case "ENOTFILE":
      return "o .gitignore deste repositório não é um arquivo comum (é um link simbólico ou outro tipo de arquivo)";
    case "EACCES":
    case "EPERM":
    case "EROFS":
      return "sem permissão de escrita no repositório";
    default:
      return error instanceof Error ? error.message : String(error);
  }
}
