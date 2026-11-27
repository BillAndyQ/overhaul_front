import { ApiError } from "./api";

/** Resultado de una Server Action que no redirige. */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; errors: string[] };

/** Convierte un error del backend en mensajes para el usuario. */
export function aErrores(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return ["No se pudo conectar con el servidor. Intente nuevamente."];
}
