"use server";

import { redirect } from "next/navigation";
import { API_URL, createSession, deleteSession } from "@/app/lib/session";

export type LoginState = { error: string; username: string } | undefined;

/** Solo permite volver a rutas internas, para evitar redirecciones a otros sitios. */
function safeRedirectPath(from: string) {
  return from.startsWith("/") && !from.startsWith("//") && !from.startsWith("/\\") ? from : "/";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const from = String(formData.get("from") ?? "");

  if (!username || !password) {
    return { error: "Ingrese su usuario y contraseña", username };
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      cache: "no-store",
    });
  } catch {
    return { error: "No se pudo conectar con el servidor. Intente nuevamente.", username };
  }

  if (res.status === 401 || res.status === 400) {
    return { error: "Usuario o contraseña incorrectos", username };
  }
  if (!res.ok) {
    return { error: "Ocurrió un error en el servidor. Intente nuevamente.", username };
  }

  const { accessToken } = (await res.json()) as { accessToken: string };
  await createSession(accessToken);
  redirect(safeRedirectPath(from));
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
