import type { NextRequest } from "next/server";
import { reenviarDescarga, reenviarEliminacion } from "@/app/lib/proxy-archivos";

type Ctx = { params: Promise<{ archivoId: string }> };

/** RF-11: ver o descargar un archivo de un equipo (PDF o foto). */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  return reenviarDescarga(`/ot-equipos/archivos/${encodeURIComponent(archivoId)}`);
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  return reenviarEliminacion(`/ot-equipos/archivos/${encodeURIComponent(archivoId)}`);
}
