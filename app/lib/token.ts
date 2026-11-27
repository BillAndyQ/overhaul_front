// Utilidades del token sin dependencias de servidor, para poder usarlas en proxy.ts.

export const SESSION_COOKIE = "oversite_session";

/**
 * Lee la fecha de expiración (exp) del JWT sin verificar la firma.
 * Solo sirve para chequeos optimistas: quien valida el token es el backend.
 */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split(".")[1];
    const json = atob(payload.replace(/-/g, "+").replace(/_/g, "/"));
    const { exp } = JSON.parse(json) as { exp?: unknown };
    return typeof exp === "number" ? exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string): boolean {
  const expiry = getTokenExpiry(token);
  return expiry === null || expiry <= Date.now();
}
