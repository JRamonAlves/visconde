import { describe, expect, it } from "vitest";
import { parseDir, parseOpenRequest } from "./requests";

describe("Pedidos do renderer", () => {
  it("aceita um diretório que é texto", () => {
    expect(parseDir("/home/ana/repo")).toBe("/home/ana/repo");
  });

  it.each([undefined, null, 42, ["/repo"], { dir: "/repo" }])("recusa um diretório que não é texto: %j", (value) => {
    expect(parseDir(value)).toBeNull();
  });

  it("aceita abrir com o snapshot no diretório do Visconde", () => {
    expect(parseOpenRequest({ dir: "/repo", snapshotLocation: "app" })).toEqual({ dir: "/repo", snapshotLocation: "app" });
  });

  it("aceita abrir com o snapshot no repositório e a escolha sobre o .gitignore", () => {
    expect(parseOpenRequest({ dir: "/repo", snapshotLocation: "repo", addToGitignore: true })).toEqual({
      dir: "/repo",
      snapshotLocation: "repo",
      addToGitignore: true,
    });
  });

  it("descarta campos que o pedido não tem", () => {
    expect(parseOpenRequest({ dir: "/repo", snapshotLocation: "app", addToGitignore: true, extra: 1 })).toEqual({
      dir: "/repo",
      snapshotLocation: "app",
    });
  });

  it.each([
    undefined,
    null,
    "/repo",
    { snapshotLocation: "app" },
    { dir: 42, snapshotLocation: "app" },
    { dir: "/repo" },
    { dir: "/repo", snapshotLocation: "elsewhere" },
    { dir: "/repo", snapshotLocation: "repo" },
    { dir: "/repo", snapshotLocation: "repo", addToGitignore: "yes" },
  ])("recusa um pedido malformado: %j", (value) => {
    expect(parseOpenRequest(value)).toBeNull();
  });
});
