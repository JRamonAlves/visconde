/*
 * Validação dos pedidos que chegam do renderer pelo IPC. O renderer mostra conteúdo derivado de
 * repositórios desconhecidos, então o main process trata o que chega dele como `unknown`.
 */
import type { OpenRequest } from "../shared/api";

/**
 * Valida o diretório de um pedido do renderer.
 *
 * @param value - Argumento recebido pelo IPC.
 * @returns O diretório, ou `null` se não for texto.
 */
export function parseDir(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/**
 * Valida um pedido de abertura vindo do renderer.
 *
 * @param value - Argumento recebido pelo IPC.
 * @returns Um {@link OpenRequest} só com os campos conhecidos, ou `null` se o pedido estiver malformado.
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
