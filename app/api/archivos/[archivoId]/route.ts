import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getSessionToken } from "@/app/lib/session";

type Ctx = { params: Promise<{ archivoId: string }> };

async function backend(path: string, method: "GET" | "DELETE") {
  const token = await getSessionToken();
  if (!token) return null;
  return fetch(`${API_URL}${path}`, { method, headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
}

/**
 * RF-11: ver o descargar un archivo (PDF o foto). El contenido pasa en streaming
 * desde el backend, que verifica permisos; sirve también como src de <img>.
 */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  const res = await backend(`/ot-equipos/archivos/${encodeURIComponent(archivoId)}`, "GET");
  if (!res) return NextResponse.json({ message: "Sesión expirada" }, { status: 401 });
  if (!res.ok || !res.body) {
    return NextResponse.json({ message: "No se pudo obtener el archivo" }, { status: res.status });
  }

  const headers = new Headers({
    "Content-Type": res.headers.get("content-type") ?? "application/octet-stream",
    // Solo el navegador del usuario puede guardarlo en caché, nunca un proxy intermedio
    "Cache-Control": "private, max-age=300",
    "X-Content-Type-Options": "nosniff",
  });
  for (const h of ["content-length", "content-disposition"]) {
    const v = res.headers.get(h);
    if (v) headers.set(h, v);
  }
  return new Response(res.body, { status: 200, headers });
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  const res = await backend(`/ot-equipos/archivos/${encodeURIComponent(archivoId)}`, "DELETE");
  if (!res) return NextResponse.json({ message: "Sesión expirada" }, { status: 401 });
  if (res.status === 204) return new Response(null, { status: 204 });
  const data: unknown = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}
