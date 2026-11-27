import { NextResponse, type NextRequest } from "next/server";
import { API_URL, getSessionToken } from "@/app/lib/session";

/**
 * RF-11: sube un archivo de un equipo. Reenvía el formulario al backend con el
 * token de la sesión (la cookie es httpOnly: el navegador no puede leerla).
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; equipoId: string }> },
) {
  const token = await getSessionToken();
  if (!token) return NextResponse.json({ message: "Sesión expirada" }, { status: 401 });

  const { id, equipoId } = await params;
  const form = await request.formData();

  const res = await fetch(
    `${API_URL}/ot-equipos/${encodeURIComponent(id)}/equipos/${encodeURIComponent(equipoId)}/archivos`,
    { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: form, cache: "no-store" },
  );

  if (res.status === 413) {
    return NextResponse.json({ message: "El archivo supera el tamaño máximo permitido" }, { status: 413 });
  }
  const data: unknown = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}
