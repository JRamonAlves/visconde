import type { VisApi } from "../../shared/api";

declare global {
  interface Window {
    /** API exposta pelo preload. O main process é dono do projeto aberto. */
    visconde: VisApi;
  }
}
