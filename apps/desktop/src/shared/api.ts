/*
 * Contrato entre o renderer e o main process. O main process é dono do projeto aberto; o renderer
 * só pede, pela API que o preload expõe em `window.visconde`.
 */

/**
 * Onde o snapshot do projeto fica guardado.
 *
 * @remarks
 * `"app"` é o diretório de dados do Visconde, só nesta máquina (ADR-0038). `"repo"` é a pasta
 * `.visconde/` dentro do repositório, que pode ser commitada (ADR-0033).
 */
export type SnapshotLocation = "app" | "repo";

/**
 * Pedido para abrir um repositório como projeto.
 *
 * @remarks
 * A escolha sobre o `.gitignore` só existe quando o snapshot fica dentro do repositório.
 */
export type OpenRequest =
  | {
      /** Diretório escolhido pelo usuário; pode ser uma subpasta do repositório. */
      dir: string;
      snapshotLocation: "app";
    }
  | {
      /** Diretório escolhido pelo usuário; pode ser uma subpasta do repositório. */
      dir: string;
      snapshotLocation: "repo";
      /** Incluir `.visconde/` no `.gitignore` da raiz, se ainda não for ignorado. */
      addToGitignore: boolean;
    };

/** Repositório aberto no Visconde. */
export interface Project {
  /** Nome da pasta raiz do repositório. */
  name: string;
  /** Caminho absoluto da raiz do repositório Git. */
  root: string;
  /** Onde o usuário escolheu guardar o snapshot. */
  snapshotLocation: SnapshotLocation;
  /** Caminho absoluto do arquivo de snapshot. */
  snapshotPath: string;
}

/**
 * Repositório Git que passou na inspeção e espera o usuário escolher onde guardar o snapshot.
 */
export interface RepositoryCandidate {
  ok: true;
  /** Caminho absoluto da raiz do repositório Git que contém o diretório escolhido. */
  root: string;
  /** Nome da pasta raiz do repositório. */
  name: string;
  /** `.visconde/` já é ignorado pelo Git, e não há o que oferecer no `.gitignore`. */
  snapshotDirIgnored: boolean;
  /** Onde o snapshot ficaria em cada local, para o usuário ver antes de escolher. */
  snapshotPaths: Record<SnapshotLocation, string>;
}

/** Motivo de um diretório não ter sido inspecionado ou aberto. */
export interface OpenError {
  ok: false;
  /**
   * Tipo da falha.
   *
   * @remarks
   * - `not_git`: o diretório não está num repositório Git.
   * - `git_missing`: o Git não está instalado ou não está no `PATH`.
   * - `git_failed`: o Git recusou o diretório por outro motivo; a mensagem traz o texto do Git.
   * - `gitignore_failed`: o usuário pediu para incluir `.visconde/` no `.gitignore` e não foi possível.
   */
  error: "not_git" | "git_missing" | "git_failed" | "gitignore_failed";
  /** Texto em português para mostrar ao usuário. */
  message: string;
}

/** Resultado de {@link VisApi.inspect}. */
export type InspectResult = RepositoryCandidate | OpenError;

/** Resultado de {@link VisApi.open}. */
export type OpenResult = { ok: true; project: Project } | OpenError;

/** API que o preload expõe ao renderer em `window.visconde`. */
export interface VisApi {
  /**
   * Mostra o seletor de diretório do sistema.
   *
   * @returns O diretório escolhido, ou `null` se o usuário cancelar.
   */
  chooseDirectory(): Promise<string | null>;
  /**
   * Descobre o repositório Git que contém `dir`, sem abri-lo nem escrever nada.
   *
   * @param dir - Diretório escolhido pelo usuário.
   */
  inspect(dir: string): Promise<InspectResult>;
  /**
   * Abre o repositório como projeto e, se pedido, inclui `.visconde/` no `.gitignore`.
   *
   * @param request - Diretório e escolhas do usuário sobre o snapshot.
   */
  open(request: OpenRequest): Promise<OpenResult>;
  /**
   * @returns O projeto aberto, ou `null` se nenhum foi aberto ainda.
   */
  project(): Promise<Project | null>;
}
