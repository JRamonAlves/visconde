import { useEffect, useState } from "react";
import type { Project, RepositoryCandidate } from "../../shared/api";
import { OpenDialog } from "./ui/OpenDialog";
import { ProjectScreen } from "./ui/ProjectScreen";
import { Welcome } from "./ui/Welcome";

/**
 * Interface root: the start screen or the open project's screen, with the open dialog on top.
 *
 * @remarks
 * The open project belongs to the main process; the interface only mirrors it.
 */
export function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [candidate, setCandidate] = useState<RepositoryCandidate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void window.visconde.project().then(setProject);
  }, []);

  /** Asks the user for a directory and, if it is a Git repository, shows the open dialog. */
  async function chooseRepository() {
    try {
      const dir = await window.visconde.chooseDirectory();
      if (!dir) return;
      const inspected = await window.visconde.inspect(dir);
      if (inspected.ok) {
        setError(null);
        setCandidate(inspected);
      } else {
        setError(`${inspected.message} (${dir})`);
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : String(error));
    }
  }

  return (
    <div className="app">
      {project ? <ProjectScreen project={project} /> : <Welcome error={error} onOpen={() => void chooseRepository()} />}
      {candidate && (
        <OpenDialog
          candidate={candidate}
          onCancel={() => setCandidate(null)}
          onOpened={(opened) => {
            setCandidate(null);
            setProject(opened);
          }}
          onError={(message) => {
            setCandidate(null);
            setError(message);
          }}
        />
      )}
    </div>
  );
}
