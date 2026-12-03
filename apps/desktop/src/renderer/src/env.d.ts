import type { VisApi } from "../../shared/api";

declare global {
  interface Window {
    /** API exposed by the preload. The main process owns the open project. */
    visconde: VisApi;
  }
}
