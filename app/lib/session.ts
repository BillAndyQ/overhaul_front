import "server-only";
import { cookies } from "next/headers";
import { getTokenExpiry, SESSION_COOKIE } from "./token";

export const API_URL = process.env.API_URL ?? "http://localhost:3000/api";

const FALLBACK_DURATION_MS = 8 * 60 * 60 * 1000;

/** Guarda el JWT en una cookie httpOnly: el JavaScript del navegador no puede leerla. */
export async function createSession(token: string) {
  const expiresAt = getTokenExpiry(token) ?? Date.now() + FALLBACK_DURATION_MS;
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function getSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function deleteSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
