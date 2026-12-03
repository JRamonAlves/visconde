import { I, Logo } from "./icons";

/** Props de {@link Welcome}. */
export interface WelcomeProps {
  /** Mensagem da última tentativa de abrir que falhou, ou `null`. */
  error: string | null;
  /** Chamado quando o usuário pede para abrir um repositório. */
  onOpen: () => void;
}

/** Tela inicial, antes de haver um projeto aberto. */
export function Welcome({ error, onOpen }: WelcomeProps) {
  return (
    <div className="welcome">
      <div className="welcome-inner">
        <div className="hero">
          <Logo className="logo" />
          <div>
            <h1>Visconde</h1>
            <p>Um agente de código, com a sua assinatura, lê o repositório e o apresenta como um mapa navegável de comportamentos, relações e código.</p>
          </div>
        </div>
        <div className="card welcome-card">
          <h3>
            <I.folder /> Repositório
          </h3>
          {error && (
            <div className="callout danger" role="alert">
              {error}
            </div>
          )}
          <div>
            <button className="btn primary" onClick={onOpen}>
              Abrir repositório…
            </button>
          </div>
          <div className="faint" style={{ fontSize: 12 }}>
            Um repositório Git por projeto. TypeScript e TSX primeiro.
          </div>
        </div>
      </div>
    </div>
  );
}
