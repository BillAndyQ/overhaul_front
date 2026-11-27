"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { RolAsignable, UsuarioGestion } from "@/app/lib/definitions";

async function llamar<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    const data = await fn();
    revalidatePath("/usuarios");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}

/** RF-36: crea un usuario con su contraseña inicial. */
export async function crearUsuario(input: { username: string; password: string; role: RolAsignable }) {
  return llamar(() => api<UsuarioGestion>("/usuarios", { method: "POST", body: input }));
}

/** RF-36: cambia nombre, rol o estado (solo lo enviado). */
export async function actualizarUsuario(
  id: string,
  input: { username?: string; role?: RolAsignable; activo?: boolean },
) {
  return llamar(() => api<UsuarioGestion>(`/usuarios/${encodeURIComponent(id)}`, { method: "PATCH", body: input }));
}

/** RF-36: restablece la contraseña; las sesiones abiertas del usuario se cierran. */
export async function restablecerPassword(id: string, password: string) {
  return llamar(() => api<null>(`/usuarios/${encodeURIComponent(id)}/password`, { method: "PUT", body: { password } }));
}
