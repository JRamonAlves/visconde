import { _electron as electron, expect, test, type ElectronApplication } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { mkdtemp, mkdir, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

let scratch: string;
let app: ElectronApplication | undefined;

test.beforeEach(async () => {
  scratch = await realpath(await mkdtemp(join(tmpdir(), "visconde-e2e-")));
});

test.afterEach(async () => {
  await app?.close();
  await rm(scratch, { recursive: true, force: true });
});

async function launch() {
  const launched = await electron.launch({
    // On Linux, runs without a display server (CI and terminals without DISPLAY).
    args: [...(process.platform === "linux" ? ["--ozone-platform=headless"] : []), join(import.meta.dirname, "..")],
    env: { ...process.env, VISCONDE_USER_DATA: join(scratch, "app-data") },
  });
  app = launched;
  return launched.firstWindow();
}

/** Answers the system directory picker on the user's behalf. */
async function willChoose(dir: string) {
  if (!app) throw new Error("Launch the app before answering its dialogs.");
  await app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, dir);
}

test("opens a Git repository and reaches the empty project screen", async () => {
  const repo = join(scratch, "shop");
  await mkdir(repo);
  execFileSync("git", ["init", "-q"], { cwd: repo });
  const notRepo = join(scratch, "loose");
  await mkdir(notRepo);

  const window = await launch();

  await willChoose(notRepo);
  await window.getByRole("button", { name: "Open repository…" }).click();
  await expect(window.getByRole("alert")).toContainText("not a Git repository");
  await expect(window.getByRole("dialog")).toHaveCount(0);

  await willChoose(repo);
  await window.getByRole("button", { name: "Open repository…" }).click();
  const dialog = window.getByRole("dialog");
  await expect(dialog.getByRole("radio", { name: /Visconde's directory/ })).toBeChecked();
  await dialog.getByRole("radio", { name: /Inside the repository/ }).check();
  await expect(dialog.getByRole("checkbox", { name: /\.gitignore/ })).toBeChecked();
  await dialog.getByRole("button", { name: "Open" }).click();

  await expect(window.getByRole("button", { name: "Analyze code" })).toBeVisible();
  await expect(window.getByText("This repository has no map yet")).toBeVisible();
  await expect(window.getByRole("tree")).toHaveCount(0);
  await expect(window.getByText(join(repo, ".visconde", "snapshot.json"))).toBeVisible();
  expect(await readFile(join(repo, ".gitignore"), "utf8")).toContain(".visconde/");

  // The window never leaves Visconde's interface.
  const url = window.url();
  await window.evaluate("location.href = 'file:///etc/hosts'");
  await window.waitForTimeout(300);
  expect(window.url()).toBe(url);
});
