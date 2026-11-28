"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { ReclamacionDetalle } from "@/app/lib/reclamaciones";

/**
 * RF-REC-016 a 019: registra o corrige la respuesta del proveedor (control de versión: 409 si otra
 * persona guardó antes). Si todo sale bien, vuelve al detalle.
 */
export async function responderReclamacion(
  id: string,
  version: number,
  observacionesProveedor: string,
): Promise<ActionResult> {
  try {
    await api<ReclamacionDetalle>(`/reclamaciones/${encodeURIComponent(id)}/respuesta`, {
      method: "PATCH",
      body: { observacionesProveedor, version },
    });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
  revalidatePath("/reclamaciones");
  revalidatePath(`/reclamaciones/${id}`);
  redirect(`/reclamaciones/${id}?respondida=1`);
}
