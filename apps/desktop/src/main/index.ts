/*
 * Main-process entry: creates the window and wires IPC to the core ({@link createCore}).
 */
import { BrowserWindow, app, dialog, ipcMain, type OpenDialogOptions } from "electron";
import { join } from "node:path";
import { createCore } from "./core";
import { parseDir, parseOpenRequest } from "./requests";

// Visconde's data directory (ADR-0038): ~/.config/Visconde on Linux and
// ~/Library/Application Support/Visconde on macOS. Tests point it at a temporary directory.
app.setName("Visconde");
app.setPath("userData", process.env.VISCONDE_USER_DATA ?? join(app.getPath("appData"), "Visconde"));

const core = createCore({ appDataDir: app.getPath("userData") });

ipcMain.handle("vis:chooseDirectory", async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = { title: "Open repository", properties: ["openDirectory"] };
  const result = window ? await dialog.showOpenDialog(window, options) : await dialog.showOpenDialog(options);
  return result.canceled ? null : (result.filePaths[0] ?? null);
});
// Whatever the renderer sends is validated here, before it reaches the core.
ipcMain.handle("vis:inspect", (_event, value: unknown) => {
  const dir = parseDir(value);
  if (dir === null) throw new Error("vis:inspect: invalid directory");
  return core.inspect(dir);
});
ipcMain.handle("vis:open", (_event, value: unknown) => {
  const request = parseOpenRequest(value);
  if (request === null) throw new Error("vis:open: invalid request");
  return core.open(request);
});
ipcMain.handle("vis:project", () => core.project());

/** Creates the main window, which only ever shows Visconde's interface. */
function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: "Visconde",
    show: false,
    // The interface has its own title bar; Electron's default menu only shows with Alt.
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      sandbox: true,
      contextIsolation: true,
    },
  });
  window.once("ready-to-show", () => window.show());
  // The window only shows Visconde's interface: no navigating to another page (for example, a
  // file dropped onto the window) and no new windows, which would inherit the preload.
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  if (process.env.ELECTRON_RENDERER_URL) void window.loadURL(process.env.ELECTRON_RENDERER_URL);
  else void window.loadFile(join(import.meta.dirname, "../renderer/index.html"));
}

void app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
