/*
 * Preload: exposes {@link VisApi} to the renderer as `window.visconde`, each method as an IPC call.
 */
import { contextBridge, ipcRenderer } from "electron";
import type { VisApi } from "../shared/api";

const api: VisApi = {
  chooseDirectory: () => ipcRenderer.invoke("vis:chooseDirectory"),
  inspect: (dir) => ipcRenderer.invoke("vis:inspect", dir),
  open: (request) => ipcRenderer.invoke("vis:open", request),
  project: () => ipcRenderer.invoke("vis:project"),
};

contextBridge.exposeInMainWorld("visconde", api);
