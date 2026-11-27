import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import type { Permisos, User } from "./definitions";
import { API_URL, getSessionToken } from "./session";

/**
 * GET autenticado al backend. Si no hay sesión o el token ya no es válido,
 * redirige al login.
 */
async function authedGet<T>(path: string): Promise<T> {
  const token = await getSessionToken();
  if (!token) redirect("/login");

  const res = await fetch(`${API_URL}${path}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (res.status === 401) redirect("/login?expired=1");
  if (!res.ok) throw new Error(`Error al consultar ${path} (${res.status})`);

  return (await res.json()) as T;
}

/**
 * Data Access Layer: usuario autenticado, validado por el backend.
 * `cache` evita repetir la consulta dentro de una misma petición.
 */
export const getCurrentUser = cache(() => authedGet<User>("/auth/me"));

/** RF-02: módulos, acciones y campos permitidos para el rol del usuario. */
export const getPermissions = cache(() => authedGet<Permisos>("/auth/permisos"));
