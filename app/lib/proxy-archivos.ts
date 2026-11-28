import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getSessionToken } from "./session";

/**
 * Reenvío de archivos entre el navegador y el backend (RF-11, RF-18). La cookie de sesión
 * es httpOnly: el navegador no puede leer el token, así que estos route handlers lo agregan.
 */

const sesionExpirada = () => NextResponse.json({ message: "Sesión expirada" }, { status: 401 });

/**
 * Ver o descargar un archivo: el contenido pasa en streaming; sirve también como src de <img>.
 * `sinCache`: para archivos que se generan en el momento (reportes), que nunca se reutilizan.
 */
export async function reenviarDescarga(path: string, { sinCache = false }: { sinCache?: boolean } = {}) {
  const token = await getSessionToken();
  if (!token) return sesionExpirada();
  const res = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok || !res.body) {
    return NextResponse.json({ message: "No se pudo obtener el archivo" }, { status: res.status });
  }

  const headers = new Headers({
    "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
    // Solo el navegador del usuario puede guardarlo en caché, nunca un proxy intermedio
    "Cache-Control": sinCache ? "no-store" : "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
  });
  for (const h of ["content-length", "content-disposition"]) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(res.body, { status: 200, headers });
}

export async function reenviarEliminacion(path: string) {
  const token = await getSessionToken();
  if (!token) return sesionExpirada();
  const res = await fetch(`${API_URL}${path}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 204) return new Response(null, { status: 204 });
  const data: unknown = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}

/** Reenvía el formulario multipart de una subida. */
export async function reenviarSubida(request: NextRequest, path: string) {
  const token = await getSessionToken();
  if (!token) return sesionExpirada();
  const form = await request.formData();
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: form,
    cache: "no-store",
  });
  if (res.status === 413) {
    return NextResponse.json({ message: "El archivo supera el tamaño máximo permitido" }, { status: 413 });
  }
  const data: unknown = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}

/**
 * Descarga del Excel de un reporte (RF-37 a RF-44): reenvía solo `desde` y `hasta` válidos
 * (AAAA-MM-DD) y los parámetros `permitidos` a `GET {ruta}/excel` del backend, sin caché.
 */
export function reenviarExcelReporte(
  request: NextRequest,
  ruta: string,
  /** Otros parámetros permitidos y sus valores válidos (p. ej. `{ corte: ["mes", "anio"] }`). */
  permitidos: Record<string, readonly string[]> = {},
  /** Parámetros de texto libre (p. ej. la búsqueda `q`), hasta 50 caracteres. */
  textos: readonly string[] = [],
) {
  const entrada = request.nextUrl.searchParams;
  const query = new URLSearchParams();
  for (const clave of ["desde", "hasta"]) {
    const valor = entrada.get(clave);
    if (valor && /^\d{4}-\d{2}-\d{2}$/.test(valor)) query.set(clave, valor);
  }
  for (const [clave, valores] of Object.entries(permitidos)) {
    const valor = entrada.get(clave);
    if (valor && valores.includes(valor)) query.set(clave, valor);
  }
  for (const clave of textos) {
    const valor = entrada.get(clave)?.trim().slice(0, 50);
    if (valor) query.set(clave, valor);
  }
  return reenviarDescarga(`${ruta}/excel?${query}`, { sinCache: true });
}
