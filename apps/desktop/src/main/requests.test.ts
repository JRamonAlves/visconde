import { describe, expect, it } from "vitest";
import { parseDir, parseOpenRequest } from "./requests";

describe("renderer requests", () => {
  it("accepts a directory that is a string", () => {
    expect(parseDir("/home/ana/repo")).toBe("/home/ana/repo");
  });

  it.each([undefined, null, 42, ["/repo"], { dir: "/repo" }])(
    "rejects a directory that is not a string: %j",
    (value) => {
      expect(parseDir(value)).toBeNull();
    },
  );

  it("accepts opening with the snapshot in Visconde's directory", () => {
    expect(parseOpenRequest({ dir: "/repo", snapshotLocation: "app" })).toEqual({
      dir: "/repo",
      snapshotLocation: "app",
    });
  });

  it("accepts opening with the snapshot in the repository and the .gitignore choice", () => {
    expect(parseOpenRequest({ dir: "/repo", snapshotLocation: "repo", addToGitignore: true })).toEqual({
      dir: "/repo",
      snapshotLocation: "repo",
      addToGitignore: true,
    });
  });

  it("drops fields the request does not have", () => {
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
  ])("rejects a malformed request: %j", (value) => {
    expect(parseOpenRequest(value)).toBeNull();
  });
});
