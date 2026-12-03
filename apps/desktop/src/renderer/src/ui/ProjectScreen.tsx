import type { Project } from "../../../shared/api";
import { I, Logo } from "./icons";

/** Props for {@link ProjectScreen}. */
export interface ProjectScreenProps {
  /** The open project. */
  project: Project;
}

/**
 * Screen of the open project.
 *
 * @remarks
 * There is no file tree (ADR-0004): the map is the way into the code.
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
                <h2>This repository has no map yet</h2>
                <p>
                  The agent reads the repository and builds the overview: main responsibilities, entry points and
                  relations, with code references. Whatever it does not read is marked as uninvestigated.
                </p>
                <button className="btn primary lg" disabled title="Analysis is not available in this version yet.">
                  <I.play /> Analyze code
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
