import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { API_URL, getSessionToken } from "./session";

/** Error devuelto por el backend, con sus mensajes listos para mostrar. */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly messages: string[],
  ) {
    super(messages.join(". "));
  }
}

// "equipos.0.Ingrese la placa" -> "Equipo 1: Ingrese la placa"
function formatearMensaje(mensaje: string) {
  return mensaje.replace(/^equipos\.(\d+)\./, (_, i: string) => `Equipo ${Number(i) + 1}: `);
}

/**
 * Llamada autenticada al backend (solo en el servidor).
 * Sin sesión o con el token vencido redirige al login; otros errores lanzan ApiError.
 */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = await getSessionToken();
  if (!token) redirect("/login");
  // Los datos del backend son siempre de la petición: sin esto, el prefetch parcial de Next
  // prerenderiza lo que depende de la cookie y el fetch de Node (que lee el reloj al terminar
  // la respuesta) dispara "unstable value `Date.now()` while prerendering".
  await connection();

  const res = await fetch(`${API_URL}${path}`, {
    method: init.method ?? "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    cache: "no-store",
  });

  if (res.status === 401) redirect("/login?expired=1");

  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const raw = (data as { message?: string | string[] } | null)?.message;
    const messages = (Array.isArray(raw) ? raw : [raw ?? `Error del servidor (${res.status})`]).map(formatearMensaje);
    // Un campo puede fallar varias reglas con el mismo mensaje: se muestra una sola vez
    throw new ApiError(res.status, [...new Set(messages)]);
  }
  return data as T;
}
