import type { Project } from "../../../shared/api";
import { I, Logo } from "./icons";

/** Props de {@link ProjectScreen}. */
export interface ProjectScreenProps {
  /** Projeto aberto. */
  project: Project;
}

/**
 * Tela do projeto aberto.
 *
 * @remarks
 * Não há árvore de arquivos (ADR-0004): o mapa é o caminho de entrada no código.
 */
export function ProjectScreen({ project }: ProjectScreenProps) {
  return (
    <>
      <header className="titlebar">
        <div className="wordmark">
          <Logo className="logo" /> Visconde
        </div>
        <span className="sep" />
        <div className="project">
          <I.folder size={14} />
          <b>{project.name}</b>
          <span className="faint mono ellipsis" style={{ fontSize: 11.5 }}>
            {project.root}
          </span>
        </div>
      </header>
      <div className="workspace">
        <div className="center">
          <div className="canvas-wrap">
            <div className="empty-map">
              <div className="box card">
                <Logo className="logo" />
                <h2>Este repositório ainda não tem mapa</h2>
                <p>O agente lê o repositório e monta o overview: principais responsabilidades, pontos de entrada e relações, com referências ao código. O que ele não ler fica marcado como não investigado.</p>
                <button className="btn primary lg" disabled title="A análise ainda não está disponível nesta versão.">
                  <I.play /> Analisar código
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      <footer className="statusbar">
        <span className="item">
          <I.layers size={11} /> snapshot <b>{project.snapshotPath}</b>
        </span>
      </footer>
    </>
  );
}
