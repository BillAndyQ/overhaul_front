import type { NextRequest } from "next/server";
import { reenviarSubida } from "@/app/lib/proxy-archivos";

/** RF-11: sube un archivo de un equipo. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; equipoId: string }> },
) {
  const { id, equipoId } = await params;
  return reenviarSubida(
    request,
    `/ot-equipos/${encodeURIComponent(id)}/equipos/${encodeURIComponent(equipoId)}/archivos`,
  );
}
