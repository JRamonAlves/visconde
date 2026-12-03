import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { constants } from "node:fs";
import { open, type FileHandle } from "node:fs/promises";
import { basename, join } from "node:path";
import { promisify } from "node:util";
import type { InspectResult, OpenError, OpenRequest, OpenResult, Project, SnapshotLocation } from "../shared/api";

const exec = promisify(execFile);

/** Snapshot folder inside the repository (ADR-0033). */
const SNAPSHOT_DIR = ".visconde";
/** Snapshot file name, in both locations. */
const SNAPSHOT_FILE = "snapshot.json";

/** Options for {@link createCore}. */
export interface CoreOptions {
  /** Visconde's data directory (ADR-0038), where snapshots outside the repository live. */
  appDataDir: string;
}

/**
 * Main-process core: opens repositories and holds the open project.
 *
 * @remarks
 * It does not depend on Electron; Electron only wires IPC to this interface. Everything the core
 * does in an unknown repository is safe: it runs neither the repository's hooks nor its
 * `core.fsmonitor`, and it never writes outside the repository.
 */
export interface Core {
  /**
   * Finds the Git repository containing `dir`, without opening it or writing anything.
   *
   * @param dir - Directory chosen by the user; may be a subfolder of the repository.
   * @returns The repository found, or why there is none.
   */
  inspect(dir: string): Promise<InspectResult>;
  /**
   * Opens the repository containing `request.dir` as the current project.
   *
   * @param request - Directory and the user's snapshot choices.
   * @returns The opened project, or why opening failed; on failure the current project is unchanged.
   */
  open(request: OpenRequest): Promise<OpenResult>;
  /**
   * @returns The open project, or `null` if none has been opened yet.
   */
  project(): Project | null;
}

/**
 * Creates the main-process core.
 *
 * @param options - Where Visconde keeps its data.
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
      current = {
        name: basename(root),
        root,
        snapshotLocation: request.snapshotLocation,
        snapshotPath: snapshotPath(root, request.snapshotLocation),
      };
      return { ok: true, project: current };
    },
    project() {
      return current;
    },
  };

  /**
   * Path of a repository's snapshot.
   *
   * @remarks
   * In Visconde's directory, the project folder carries the repository name, to stay readable, and
   * a hash of the root, to keep same-named repositories apart.
   */
  function snapshotPath(root: string, location: SnapshotLocation): string {
    if (location === "repo") return join(root, SNAPSHOT_DIR, SNAPSHOT_FILE);
    const id = createHash("sha256").update(root).digest("hex").slice(0, 12);
    return join(appDataDir, "projects", `${basename(root)}-${id}`, SNAPSHOT_FILE);
  }
}

/**
 * Runs git in `cwd`.
 *
 * @remarks
 * Strips inherited `GIT_*` variables (such as `GIT_DIR` from a hook) from the environment, since
 * they would point git at another repository.
 */
function git(args: string[], cwd: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
  return exec("git", args, { cwd, env });
}

/**
 * @returns The root of the Git repository containing `dir`, or why there is none.
 */
async function gitRoot(dir: string): Promise<string | OpenError> {
  try {
    const { stdout } = await git(["rev-parse", "--show-toplevel"], dir);
    // Only the trailing newline: spaces can be part of the path.
    return stdout.replace(/\r?\n$/, "");
  } catch (error) {
    return gitFailure(error);
  }
}

/** Turns a failed git run into a message for the user. */
function gitFailure(error: unknown): OpenError {
  if (errorCode(error) === "ENOENT") {
    return { ok: false, error: "git_missing", message: "Git was not found. Install Git and open Visconde again." };
  }
  const detail = gitStderr(error).trim();
  if (detail === "" || /not a git repository/i.test(detail)) {
    return { ok: false, error: "not_git", message: "This directory is not a Git repository." };
  }
  // For example `dubious ownership` (safe.directory) or, on macOS, git without the Command Line Tools.
  return { ok: false, error: "git_failed", message: `Git failed in this directory: ${detail}` };
}

/**
 * Tells whether Git ignores `.visconde/snapshot.json` in the repository.
 *
 * @remarks
 * `--no-index` skips the index, so the repository's `core.fsmonitor` never runs, and an
 * already-committed snapshot still counts as ignored.
 */
async function snapshotDirIgnored(root: string): Promise<boolean> {
  try {
    await git(["check-ignore", "-q", "--no-index", `${SNAPSHOT_DIR}/${SNAPSHOT_FILE}`], root);
    return true;
  } catch {
    return false;
  }
}

/** Failure of {@link ignoreSnapshotDir} when `.gitignore` exists but is not a regular file. */
class NotARegularFileError extends Error {
  readonly code = "ENOTFILE";
}

/**
 * Appends `.visconde/` to the root `.gitignore`, keeping its existing content and line endings.
 *
 * @remarks
 * Refuses a `.gitignore` that is not a regular file: a symbolic link would carry the write outside
 * the repository.
 *
 * @returns `null` on success, or the failure to show the user.
 */
async function ignoreSnapshotDir(root: string): Promise<OpenError | null> {
  let file: FileHandle | undefined;
  try {
    file = await open(
      join(root, ".gitignore"),
      constants.O_RDWR | constants.O_APPEND | constants.O_CREAT | constants.O_NOFOLLOW,
    );
    if (!(await file.stat()).isFile()) throw new NotARegularFileError("not a regular file");
    const existing = await file.readFile("utf8");
    const eol = existing.includes("\r\n") ? "\r\n" : "\n";
    const separator = existing === "" || existing.endsWith("\n") ? "" : eol;
    await file.appendFile(`${separator}${SNAPSHOT_DIR}/${eol}`);
    return null;
  } catch (error) {
    return {
      ok: false,
      error: "gitignore_failed",
      message: `Could not add ${SNAPSHOT_DIR}/ to .gitignore: ${gitignoreReason(error)}.`,
    };
  } finally {
    await file?.close();
  }
}

/** Explains to the user why `.gitignore` could not be written. */
function gitignoreReason(error: unknown): string {
  switch (errorCode(error)) {
    case "ELOOP":
    case "ENOTFILE":
      return "this repository's .gitignore is not a regular file (it is a symbolic link or another kind of file)";
    case "EACCES":
    case "EPERM":
    case "EROFS":
      return "no write permission in the repository";
    default:
      return error instanceof Error ? error.message : String(error);
  }
}

/** @returns The `code` of a Node error (such as `"ENOENT"`), if any. */
function errorCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

/** @returns The stderr of an `execFile` error, or an empty string. */
function gitStderr(error: unknown): string {
  return typeof error === "object" && error !== null && "stderr" in error && typeof error.stderr === "string"
    ? error.stderr
    : "";
}
