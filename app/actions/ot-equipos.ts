"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { OtEquiposDetalle, OtEquiposInput, OtEquiposUpdateInput } from "@/app/lib/ot";

/** RF-07: registra la OT de Equipos. Si todo sale bien, abre su detalle. */
export async function crearOtEquipos(input: OtEquiposInput): Promise<ActionResult> {
  let ot: OtEquiposDetalle;
  try {
    ot = await api<OtEquiposDetalle>("/ot-equipos", {
      method: "POST",
      body: {
        empresaId: input.empresaId,
        lugar: input.lugar,
        descripcionServicio: input.descripcionServicio,
        equipos: input.equipos,
      },
    });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }

  revalidatePath("/ot-equipos");
  redirect(`/ot-equipos/${ot.id}?creada=1`);
}

/** RF-10: guarda los cambios de una OT de Equipos abierta. Si todo sale bien, vuelve al detalle. */
export async function actualizarOtEquipos(id: string, input: OtEquiposUpdateInput): Promise<ActionResult> {
  try {
    await api<OtEquiposDetalle>(`/ot-equipos/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: {
        version: input.version,
        empresaId: input.empresaId,
        lugar: input.lugar,
        descripcionServicio: input.descripcionServicio,
        equipos: input.equipos,
      },
    });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }

  revalidatePath("/ot-equipos");
  revalidatePath(`/ot-equipos/${id}`);
  redirect(`/ot-equipos/${id}?actualizada=1`);
}
