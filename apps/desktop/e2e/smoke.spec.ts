import { _electron as electron, expect, test, type ElectronApplication } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

let scratch: string;
let app: ElectronApplication;

test.beforeEach(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "visconde-e2e-")));
});

test.afterEach(async () => {
  await app?.close();
  await rm(scratch, { recursive: true, force: true });
});

async function launch() {
  app = await electron.launch({
    // No Linux, roda sem servidor gráfico (CI e terminais sem DISPLAY).
    args: [...(process.platform === "linux" ? ["--ozone-platform=headless"] : []), join(import.meta.dirname, "..")],
    env: { ...process.env, VISCONDE_USER_DATA: join(scratch, "app-data") },
  });
  return app.firstWindow();
}

/** Responde ao seletor de diretório do sistema no lugar do usuário. */
async function willChoose(dir: string) {
  await app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = (async () => ({ canceled: false, filePaths: [chosen] })) as typeof dialog.showOpenDialog;
  }, dir);
}

test("abre um repositório Git e chega à tela do projeto vazia", async () => {
  const repo = join(scratch, "loja");
  await mkdir(repo);
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const notRepo = join(scratch, "solto");
  await mkdir(notRepo);

  const window = await launch();

  await willChoose(notRepo);
  await window.getByRole("button", { name: "Abrir repositório…" }).click();
  await expect(window.getByRole("alert")).toContainText("não é um repositório Git");
  await expect(window.getByRole("dialog")).toHaveCount(0);

  await willChoose(repo);
  await window.getByRole("button", { name: "Abrir repositório…" }).click();
  const dialog = window.getByRole("dialog");
  await expect(dialog.getByRole("radio", { name: /Diretório do Visconde/ })).toBeChecked();
  await dialog.getByRole("radio", { name: /Dentro do repositório/ }).check();
  await expect(dialog.getByRole("checkbox", { name: /\.gitignore/ })).toBeChecked();
  await dialog.getByRole("button", { name: "Abrir" }).click();

  await expect(window.getByRole("button", { name: "Analisar código" })).toBeVisible();
  await expect(window.getByText("Este repositório ainda não tem mapa")).toBeVisible();
  await expect(window.getByRole("tree")).toHaveCount(0);
  await expect(window.getByText(join(repo, ".visconde", "snapshot.json"))).toBeVisible();
  expect(await readFile(join(repo, ".gitignore"), "utf8")).toContain(".visconde/");

  // A janela não sai da interface do Visconde.
  const url = window.url();
  await window.evaluate("location.href = 'file:///etc/hosts'");
  await window.waitForTimeout(300);
  expect(window.url()).toBe(url);
});
