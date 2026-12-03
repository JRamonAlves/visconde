/*
 * Contract between the renderer and the main process. The main process owns the open project; the
 * renderer only asks, through the API the preload exposes as `window.visconde`.
 */

/**
 * Where the project's snapshot is stored.
 *
 * @remarks
 * `"app"` is Visconde's data directory, on this machine only (ADR-0038). `"repo"` is the
 * `.visconde/` folder inside the repository, which can be committed (ADR-0033).
 */
export type SnapshotLocation = "app" | "repo";

/**
 * Request to open a repository as a project.
 *
 * @remarks
 * The `.gitignore` choice only exists when the snapshot lives inside the repository.
 */
export type OpenRequest =
  | {
      /** Directory chosen by the user; may be a subfolder of the repository. */
      dir: string;
      snapshotLocation: "app";
    }
  | {
      /** Directory chosen by the user; may be a subfolder of the repository. */
      dir: string;
      snapshotLocation: "repo";
      /** Add `.visconde/` to the root `.gitignore`, unless it is already ignored. */
      addToGitignore: boolean;
    };

/** A repository open in Visconde. */
export interface Project {
  /** Name of the repository's root folder. */
  name: string;
  /** Absolute path of the Git repository root. */
  root: string;
  /** Where the user chose to store the snapshot. */
  snapshotLocation: SnapshotLocation;
  /** Absolute path of the snapshot file. */
  snapshotPath: string;
}

/**
 * A Git repository that passed inspection and is waiting for the user to choose where to store
 * the snapshot.
 */
export interface RepositoryCandidate {
  ok: true;
  /** Absolute path of the root of the Git repository containing the chosen directory. */
  root: string;
  /** Name of the repository's root folder. */
  name: string;
  /** Git already ignores `.visconde/`, so there is nothing to offer for `.gitignore`. */
  snapshotDirIgnored: boolean;
  /** Where the snapshot would live in each location, shown to the user before they choose. */
  snapshotPaths: Record<SnapshotLocation, string>;
}

/** Why a directory could not be inspected or opened. */
export interface OpenError {
  ok: false;
  /**
   * Kind of failure.
   *
   * @remarks
   * - `not_git`: the directory is not inside a Git repository.
   * - `git_missing`: Git is not installed or not on `PATH`.
   * - `git_failed`: Git rejected the directory for another reason; the message carries Git's text.
   * - `gitignore_failed`: the user asked to add `.visconde/` to `.gitignore` and it could not be done.
   */
  error: "not_git" | "git_missing" | "git_failed" | "gitignore_failed";
  /** Text to show the user. */
  message: string;
}

/** Result of {@link VisApi.inspect}. */
export type InspectResult = RepositoryCandidate | OpenError;

/** Result of {@link VisApi.open}. */
export type OpenResult = { ok: true; project: Project } | OpenError;

/** API the preload exposes to the renderer as `window.visconde`. */
export interface VisApi {
  /**
   * Shows the system directory picker.
   *
   * @returns The chosen directory, or `null` if the user cancels.
   */
  chooseDirectory(): Promise<string | null>;
  /**
   * Finds the Git repository containing `dir`, without opening it or writing anything.
   *
   * @param dir - Directory chosen by the user.
   */
  inspect(dir: string): Promise<InspectResult>;
  /**
   * Opens the repository as a project and, if asked, adds `.visconde/` to `.gitignore`.
   *
   * @param request - Directory and the user's snapshot choices.
   */
  open(request: OpenRequest): Promise<OpenResult>;
  /**
   * @returns The open project, or `null` if none has been opened yet.
   */
  project(): Promise<Project | null>;
}
