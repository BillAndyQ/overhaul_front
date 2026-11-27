import type { NextRequest } from "next/server";
import { reenviarDescarga, reenviarEliminacion } from "@/app/lib/proxy-archivos";

type Ctx = { params: Promise<{ archivoId: string }> };

/** RF-18: ver o descargar el certificado de una persona (PDF o imagen). */
export async function GET(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  return reenviarDescarga(`/ot-personas/archivos/${encodeURIComponent(archivoId)}`);
}

export async function DELETE(_request: NextRequest, { params }: Ctx) {
  const { archivoId } = await params;
  return reenviarEliminacion(`/ot-personas/archivos/${encodeURIComponent(archivoId)}`);
}
