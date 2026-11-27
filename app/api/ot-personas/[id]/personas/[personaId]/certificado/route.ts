import type { NextRequest } from "next/server";
import { reenviarSubida } from "@/app/lib/proxy-archivos";

/** RF-18: sube (o reemplaza) el certificado de una persona. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; personaId: string }> },
) {
  const { id, personaId } = await params;
  return reenviarSubida(
    request,
    `/ot-personas/${encodeURIComponent(id)}/personas/${encodeURIComponent(personaId)}/certificado`,
  );
}
