// Contrato entre o renderer e o main process. O main process é dono do projeto aberto.

/** Onde o snapshot fica guardado (ADRs 0033 e 0038). */
export type SnapshotLocation = "app" | "repo";

export interface OpenRequest {
  dir: string;
  snapshotLocation: SnapshotLocation;
  /** Só vale com `snapshotLocation: "repo"`: incluir `.visconde/` no `.gitignore`. */
  addToGitignore: boolean;
}

export interface Project {
  name: string;
  /** Raiz do repositório Git. */
  root: string;
  snapshotLocation: SnapshotLocation;
  snapshotPath: string;
}

export type InspectResult =
  | {
      ok: true;
      /** Raiz do repositório Git que contém o diretório escolhido. */
      root: string;
      name: string;
      /** `.visconde/` já é ignorado pelo Git, e não há o que oferecer no `.gitignore`. */
      snapshotDirIgnored: boolean;
      /** Onde o snapshot ficaria em cada local. */
      snapshotPaths: Record<SnapshotLocation, string>;
    }
  | OpenError;

/** Repositório Git que passou na inspeção e espera a escolha do local do snapshot. */
export type RepositoryCandidate = Extract<InspectResult, { ok: true }>;

export type OpenError = {
  ok: false;
  /**
   * `not_git`: o diretório não está num repositório Git.
   * `git_missing`: o Git não está instalado ou não está no PATH.
   * `git_failed`: o Git recusou o diretório por outro motivo (a mensagem traz o do Git).
   * `gitignore_failed`: o usuário pediu para incluir `.visconde/` no `.gitignore` e não foi possível.
   */
  error: "not_git" | "git_missing" | "git_failed" | "gitignore_failed";
  /** Texto para mostrar ao usuário. */
  message: string;
};

export type OpenResult = { ok: true; project: Project } | OpenError;

export interface VisApi {
  /** Mostra o seletor de diretório do sistema e devolve o escolhido, ou `null` se o usuário cancelar. */
  chooseDirectory(): Promise<string | null>;
  inspect(dir: string): Promise<InspectResult>;
  open(request: OpenRequest): Promise<OpenResult>;
  project(): Promise<Project | null>;
}
