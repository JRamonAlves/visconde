/*
 * Entrada do main process: cria a janela e liga o IPC ao núcleo ({@link createCore}).
 */
import { BrowserWindow, app, dialog, ipcMain, type OpenDialogOptions } from "electron";
import { join } from "node:path";
import { createCore } from "./core";
import { parseDir, parseOpenRequest } from "./requests";

// Diretório de dados do Visconde (ADR-0038): ~/.config/Visconde no Linux e
// ~/Library/Application Support/Visconde no macOS. Os testes apontam para um diretório temporário.
app.setName("Visconde");
app.setPath("userData", process.env.VISCONDE_USER_DATA ?? join(app.getPath("appData"), "Visconde"));

const core = createCore({ appDataDir: app.getPath("userData") });

ipcMain.handle("vis:chooseDirectory", async (event) => {
  const window = BrowserWindow.fromWebContents(event.sender);
  const options: OpenDialogOptions = { title: "Abrir repositório", properties: ["openDirectory"] };
  const result = window ? await dialog.showOpenDialog(window, options) : await dialog.showOpenDialog(options);
  return result.canceled ? null : (result.filePaths[0] ?? null);
});
// O que chega do renderer é validado aqui, antes de chegar ao núcleo.
ipcMain.handle("vis:inspect", (_event, value: unknown) => {
  const dir = parseDir(value);
  if (dir === null) throw new Error("vis:inspect: diretório inválido");
  return core.inspect(dir);
});
ipcMain.handle("vis:open", (_event, value: unknown) => {
  const request = parseOpenRequest(value);
  if (request === null) throw new Error("vis:open: pedido inválido");
  return core.open(request);
});
ipcMain.handle("vis:project", () => core.project());

/** Cria a janela principal, que só mostra a interface do Visconde. */
function createWindow(): void {
  const window = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: "Visconde",
    show: false,
    // A interface tem a própria barra de título; o menu padrão do Electron só aparece com Alt.
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, "../preload/index.cjs"),
      sandbox: true,
      contextIsolation: true,
    },
  });
  window.once("ready-to-show", () => window.show());
  // A janela só mostra a interface do Visconde: nada de navegar para outra página (por exemplo,
  // um arquivo arrastado para a janela) nem abrir janelas novas, que herdariam o preload.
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
