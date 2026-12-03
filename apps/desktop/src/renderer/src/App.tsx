import { useEffect, useState } from "react";
import type { Project, RepositoryCandidate } from "../../shared/api";
import { OpenDialog } from "./ui/OpenDialog";
import { ProjectScreen } from "./ui/ProjectScreen";
import { Welcome } from "./ui/Welcome";

/**
 * Raiz da interface: a tela inicial ou a do projeto aberto, e o diálogo de abertura por cima.
 *
 * @remarks
 * O projeto aberto pertence ao main process; a interface só o espelha.
 */
export function App() {
  const [project, setProject] = useState<Project | null>(null);
  const [candidate, setCandidate] = useState<RepositoryCandidate | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void window.visconde.project().then(setProject);
  }, []);

  /** Pede um diretório ao usuário e, se for um repositório Git, abre o diálogo de abertura. */
  async function chooseRepository() {
    const dir = await window.visconde.chooseDirectory();
    if (!dir) return;
    const inspected = await window.visconde.inspect(dir);
    if (inspected.ok) {
      setError(null);
      setCandidate(inspected);
    } else {
      setError(`${inspected.message} (${dir})`);
    }
  }

  return (
    <div className="app">
      {project ? <ProjectScreen project={project} /> : <Welcome error={error} onOpen={chooseRepository} />}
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
