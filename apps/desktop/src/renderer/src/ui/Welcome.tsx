import { I, Logo } from "./icons";

/** Props for {@link Welcome}. */
export interface WelcomeProps {
  /** Message from the last failed attempt to open, or `null`. */
  error: string | null;
  /** Called when the user asks to open a repository. */
  onOpen: () => void;
}

/** Start screen, before any project is open. */
export function Welcome({ error, onOpen }: WelcomeProps) {
  return (
    <div className="welcome">
      <div className="welcome-inner">
        <div className="hero">
          <Logo className="logo" />
          <div>
            <h1>Visconde</h1>
            <p>
              A coding agent, on your own subscription, reads the repository and presents it as a navigable map of
              behaviors, relations and code.
            </p>
          </div>
        </div>
        <div className="card welcome-card">
          <h3>
            <I.folder /> Repository
          </h3>
          {error && (
            <div className="callout danger" role="alert">
              {error}
            </div>
          )}
          <div>
            <button className="btn primary" onClick={onOpen}>
              Open repository…
            </button>
          </div>
          <div className="faint" style={{ fontSize: 12 }}>
            One Git repository per project. TypeScript and TSX first.
          </div>
        </div>
      </div>
    </div>
  );
}
