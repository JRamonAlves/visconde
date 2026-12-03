import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import type { InspectResult, OpenError, OpenRequest, OpenResult, Project, SnapshotLocation } from "../shared/api";

const exec = promisify(execFile);

/** Pasta do snapshot dentro do repositório (ADR-0033). */
const SNAPSHOT_DIR = ".visconde";
/** Nome do arquivo de snapshot, nos dois locais. */
const SNAPSHOT_FILE = "snapshot.json";

/** Opções de {@link createCore}. */
export interface CoreOptions {
  /** Diretório de dados do Visconde (ADR-0038), onde ficam os snapshots fora do repositório. */
  appDataDir: string;
}

/**
 * Núcleo do main process: abre repositórios e guarda o projeto aberto.
 *
 * @remarks
 * Não depende do Electron; o Electron só liga o IPC a esta interface. Tudo o que o núcleo faz num
 * repositório desconhecido é seguro: não roda hooks nem o `core.fsmonitor` do repositório e não
 * escreve fora dele.
 */
export interface Core {
  /**
   * Descobre o repositório Git que contém `dir`, sem abri-lo nem escrever nada.
   *
   * @param dir - Diretório escolhido pelo usuário; pode ser uma subpasta do repositório.
   * @returns O repositório encontrado, ou o motivo de não haver um.
   */
  inspect(dir: string): Promise<InspectResult>;
  /**
   * Abre o repositório que contém `request.dir` como o projeto atual.
   *
   * @param request - Diretório e escolhas do usuário sobre o snapshot.
   * @returns O projeto aberto, ou o motivo da falha; numa falha, o projeto atual não muda.
   */
  open(request: OpenRequest): Promise<OpenResult>;
  /**
   * @returns O projeto aberto, ou `null` se nenhum foi aberto ainda.
   */
  project(): Project | null;
}

/**
 * Cria o núcleo do main process.
 *
 * @param options - Onde ficam os dados do Visconde.
 */
export function createCore({ appDataDir }: CoreOptions): Core {
  let current: Project | null = null;

  return {
    async inspect(dir) {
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
    async open(request) {
      const root = await gitRoot(request.dir);
      if (typeof root !== "string") return root;
      if (request.snapshotLocation === "repo" && request.addToGitignore && !(await snapshotDirIgnored(root))) {
        const failure = await ignoreSnapshotDir(root);
        if (failure) return failure;
      }
      current = { name: basename(root), root, snapshotLocation: request.snapshotLocation, snapshotPath: snapshotPath(root, request.snapshotLocation) };
      return { ok: true, project: current };
    },
    project() {
      return current;
    },
  };

  /**
   * Caminho do snapshot de um repositório.
   *
   * @remarks
   * No diretório do Visconde, a pasta do projeto leva o nome do repositório, para ser legível, e
   * um hash da raiz, para separar repositórios de mesmo nome.
   */
  function snapshotPath(root: string, location: SnapshotLocation): string {
    if (location === "repo") return join(root, SNAPSHOT_DIR, SNAPSHOT_FILE);
    const id = createHash("sha256").update(root).digest("hex").slice(0, 12);
    return join(appDataDir, "projetos", `${basename(root)}-${id}`, SNAPSHOT_FILE);
  }
}

/**
 * Roda o git em `cwd`.
 *
 * @remarks
 * Tira do ambiente as variáveis `GIT_*` herdadas (como `GIT_DIR`, vinda de um hook), que fariam o
 * git olhar outro repositório.
 */
function git(args: string[], cwd: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
  return exec("git", args, { cwd, env });
}

/**
 * @returns A raiz do repositório Git que contém `dir`, ou o motivo de não haver uma.
 */
async function gitRoot(dir: string): Promise<string | OpenError> {
  try {
    const { stdout } = await git(["rev-parse", "--show-toplevel"], dir);
    // Só a quebra de linha final: espaços podem fazer parte do caminho.
    return stdout.replace(/\r?\n$/, "");
  } catch (error) {
    return gitFailure(error);
  }
}

/** Traduz a falha de uma execução do git para o usuário. */
function gitFailure(error: unknown): OpenError {
  if (errorCode(error) === "ENOENT") {
    return { ok: false, error: "git_missing", message: "O Git não foi encontrado. Instale o Git e abra o Visconde de novo." };
  }
  const detail = gitStderr(error).trim();
  if (detail === "" || /not a git repository/i.test(detail)) {
    return { ok: false, error: "not_git", message: "Este diretório não é um repositório Git." };
  }
  // Por exemplo `dubious ownership` (safe.directory) ou, no macOS, o git sem as Command Line Tools.
  return { ok: false, error: "git_failed", message: `O Git falhou neste diretório: ${detail}` };
}

/**
 * Diz se `.visconde/snapshot.json` é ignorado pelo Git no repositório.
 *
 * @remarks
 * `--no-index` não lê o índice: assim o `core.fsmonitor` do repositório não roda, e um snapshot já
 * commitado também conta como ignorado.
 */
async function snapshotDirIgnored(root: string): Promise<boolean> {
  try {
    await git(["check-ignore", "-q", "--no-index", `${SNAPSHOT_DIR}/${SNAPSHOT_FILE}`], root);
    return true;
  } catch {
    return false;
  }
}

/** Falha de {@link ignoreSnapshotDir} quando o `.gitignore` existe mas não é um arquivo comum. */
class NotARegularFileError extends Error {
  readonly code = "ENOTFILE";
}

/**
 * Acrescenta `.visconde/` ao `.gitignore` da raiz, preservando o que já existe e a quebra de linha
 * do arquivo.
 *
 * @remarks
 * Recusa um `.gitignore` que não seja um arquivo comum: um link simbólico levaria a escrita para
 * fora do repositório.
 *
 * @returns `null` se deu certo, ou a falha para mostrar ao usuário.
 */
async function ignoreSnapshotDir(root: string): Promise<OpenError | null> {
  let file: FileHandle | undefined;
  try {
    file = await open(join(root, ".gitignore"), constants.O_RDWR | constants.O_APPEND | constants.O_CREAT | constants.O_NOFOLLOW);
    if (!(await file.stat()).isFile()) throw new NotARegularFileError("não é um arquivo comum");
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

/** Explica ao usuário por que o `.gitignore` não pôde ser escrito. */
function gitignoreReason(error: unknown): string {
  switch (errorCode(error)) {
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

/** @returns O `code` de um erro do Node (como `"ENOENT"`), se houver. */
function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

/** @returns O stderr de um erro do `execFile`, ou texto vazio. */
function gitStderr(error: unknown): string {
  return typeof error === "object" && error !== null && "stderr" in error && typeof error.stderr === "string" ? error.stderr : "";
}
