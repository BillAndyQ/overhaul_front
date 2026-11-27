import { NextResponse, type NextRequest } from "next/server";
import { isTokenExpired, SESSION_COOKIE } from "@/app/lib/token";

// Rutas accesibles sin sesión
const PUBLIC_PATHS = ["/login"];

/**
 * Chequeo optimista: si no hay cookie de sesión (o el token expiró), manda al login.
 * La validación real del token la hace el backend (ver app/lib/dal.ts).
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC_PATHS.includes(pathname)) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (token && !isTokenExpired(token)) return NextResponse.next();

  const loginUrl = new URL("/login", req.url);
  if (pathname !== "/") loginUrl.searchParams.set("from", pathname + search);
  if (token) loginUrl.searchParams.set("expired", "1");

  const res = NextResponse.redirect(loginUrl);
  if (token) res.cookies.delete(SESSION_COOKIE);
  return res;
}

export const config = {
  // Excluye todo /_next (estáticos, imágenes y la recarga en caliente) y los archivos públicos
  matcher: ["/((?!_next/|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
