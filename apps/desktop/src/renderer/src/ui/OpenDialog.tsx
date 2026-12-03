import { useState } from "react";
import type { OpenRequest, Project, RepositoryCandidate, SnapshotLocation } from "../../../shared/api";
import { I } from "./icons";

/** Props for {@link OpenDialog}. */
export interface OpenDialogProps {
  /** Inspected repository the user is opening. */
  candidate: RepositoryCandidate;
  /** Called when the user gives up on opening. */
  onCancel: () => void;
  /** Called with the project once the main process has opened it. */
  onOpened: (project: Project) => void;
  /** Called with a message for the user when opening fails. */
  onError: (message: string) => void;
}

/**
 * Dialog for opening a repository: the user chooses where to store the snapshot and, if inside the
 * repository, whether `.visconde/` goes into `.gitignore`.
 */
export function OpenDialog({ candidate, onCancel, onOpened, onError }: OpenDialogProps) {
  const [location, setLocation] = useState<SnapshotLocation>("app");
  const [addToGitignore, setAddToGitignore] = useState(true);
  const [busy, setBusy] = useState(false);

  async function open() {
    setBusy(true);
    try {
      const dir = candidate.root;
      const request: OpenRequest =
        location === "repo" ? { dir, snapshotLocation: "repo", addToGitignore } : { dir, snapshotLocation: "app" };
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
            <I.folder /> Open repository
          </h2>
          <p>
            <code>{candidate.root}</code>
          </p>
        </div>
        <div className="dialog-body">
          <div className="field" role="radiogroup" aria-label="Where to store the snapshot">
            <span>Where to store the snapshot</span>
            <label className={`choice${location === "app" ? " on" : ""}`}>
              <input type="radio" name="snapshot" checked={location === "app"} onChange={() => setLocation("app")} />
              <span>
                <b>Visconde's directory</b> <span className="chip">default</span>
                <div className="faint mono" style={{ fontSize: 11.5 }}>
                  {candidate.snapshotPaths.app}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Stays on this machine only. Leaves the repository untouched.
                </div>
              </span>
            </label>
            <label className={`choice${location === "repo" ? " on" : ""}`}>
              <input type="radio" name="snapshot" checked={location === "repo"} onChange={() => setLocation("repo")} />
              <span>
                <b>
                  Inside the repository, in <code>.visconde/</code>
                </b>
                <div className="faint mono" style={{ fontSize: 11.5 }}>
                  {candidate.snapshotPaths.repo}
                </div>
                <div className="muted" style={{ fontSize: 12 }}>
                  Can be committed and shared.
                </div>
              </span>
            </label>
          </div>
          {location === "repo" &&
            (candidate.snapshotDirIgnored ? (
              <div className="callout">
                <code>.visconde/</code> is already ignored by Git in this repository.
              </div>
            ) : (
              <label className="row">
                <input type="checkbox" checked={addToGitignore} onChange={(e) => setAddToGitignore(e.target.checked)} />
                <span>
                  Add <code>.visconde/</code> to <code>.gitignore</code>
                </span>
              </label>
            ))}
        </div>
        <div className="dialog-foot">
          <button className="btn ghost" disabled={busy} onClick={onCancel}>
            Cancel
          </button>
          <button className="btn primary" disabled={busy} onClick={() => void open()}>
            Open
          </button>
        </div>
      </div>
    </div>
  );
}
