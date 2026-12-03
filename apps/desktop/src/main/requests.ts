/*
 * Validation of requests arriving from the renderer over IPC. The renderer shows content derived
 * from unknown repositories, so the main process treats whatever it sends as `unknown`.
 */
import type { OpenRequest } from "../shared/api";

/**
 * Validates the directory in a renderer request.
 *
 * @param value - Argument received over IPC.
 * @returns The directory, or `null` if it is not a string.
 */
export function parseDir(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/**
 * Validates an open request from the renderer.
 *
 * @param value - Argument received over IPC.
 * @returns An {@link OpenRequest} with only the known fields, or `null` if the request is malformed.
 */
export function parseOpenRequest(value: unknown): OpenRequest | null {
  if (typeof value !== "object" || value === null) return null;
  if (!("dir" in value) || typeof value.dir !== "string") return null;
  if (!("snapshotLocation" in value)) return null;
  const { dir, snapshotLocation } = value;
  if (snapshotLocation === "app") return { dir, snapshotLocation };
  if (snapshotLocation === "repo" && "addToGitignore" in value && typeof value.addToGitignore === "boolean") {
    return { dir, snapshotLocation, addToGitignore: value.addToGitignore };
  }
  return null;
}
