import { useState } from "react";
import type { OpenRequest, Project, RepositoryCandidate, SnapshotLocation } from "../../../shared/api";
import { I } from "./icons";

/** Props de {@link OpenDialog}. */
export interface OpenDialogProps {
  /** Repositório inspecionado que o usuário está abrindo. */
  candidate: RepositoryCandidate;
  /** Chamado quando o usuário desiste de abrir. */
  onCancel: () => void;
  /** Chamado com o projeto depois que o main process o abriu. */
  onOpened: (project: Project) => void;
  /** Chamado com uma mensagem para o usuário quando a abertura falha. */
  onError: (message: string) => void;
}

/**
 * Diálogo de abertura de um repositório: o usuário escolhe onde guardar o snapshot e, se for dentro
 * do repositório, se `.visconde/` entra no `.gitignore`.
 */
export function OpenDialog({ candidate, onCancel, onOpened, onError }: OpenDialogProps) {
  const [location, setLocation] = useState<SnapshotLocation>("app");
  const [addToGitignore, setAddToGitignore] = useState(true);
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      const dir = candidate.root;
      const request: OpenRequest = location === "repo" ? { dir, snapshotLocation: "repo", addToGitignore } : { dir, snapshotLocation: "app" };
      const result = await window.visconde.open(request);
      if (result.ok) onOpened(result.project);
      else onError(result.message);
    } catch (error) {
      onError(error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => !busy && e.target === e.currentTarget && onCancel()}>
      <div className="dialog" role="dialog" aria-labelledby="open-dialog-title">
        <div className="dialog-head">
          <h2 id="open-dialog-title">
            <I.folder /> Abrir repositório
          </h2>
          <p>
            <code>{candidate.root}</code>
          </p>
        </div>
        <div className="dialog-body">
          <div className="field" role="radiogroup" aria-label="Onde guardar o snapshot">
            <span>Onde guardar o snapshot</span>
            <label className={`choice${location === "app" ? " on" : ""}`}>
              <input type="radio" name="snapshot" checked={location === "app"} onChange={() => setLocation("app")} />
              <span>
                <b>Diretório do Visconde</b> <span className="chip">padrão</span>
                <div className="faint mono" style={{ fontSize: 11.5 }}>
                  {candidate.snapshotPaths.app}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Fica só nesta máquina. Não toca no repositório.
                </div>
              </span>
            </label>
            <label className={`choice${location === "repo" ? " on" : ""}`}>
              <input type="radio" name="snapshot" checked={location === "repo"} onChange={() => setLocation("repo")} />
              <span>
                <b>
                  Dentro do repositório, em <code>.visconde/</code>
                </b>
                <div className="faint mono" style={{ fontSize: 11.5 }}>
                  {candidate.snapshotPaths.repo}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Pode ser commitado e compartilhado.
                </div>
              </span>
            </label>
          </div>
          {location === "repo" &&
            (candidate.snapshotDirIgnored ? (
              <div className="callout">
                <code>.visconde/</code> já é ignorado pelo Git neste repositório.
              </div>
            ) : (
              <label className="row">
                <input type="checkbox" checked={addToGitignore} onChange={(e) => setAddToGitignore(e.target.checked)} />
                <span>
                  Incluir <code>.visconde/</code> no <code>.gitignore</code>
                </span>
              </label>
            ))}
        </div>
        <div className="dialog-foot">
          <button className="btn ghost" disabled={busy} onClick={onCancel}>
            Cancelar
          </button>
          <button className="btn primary" disabled={busy} onClick={open}>
            Abrir
          </button>
        </div>
      </div>
    </div>
  );
}
