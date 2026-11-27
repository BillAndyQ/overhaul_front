"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api, ApiError } from "@/app/lib/api";
import type { Empresa, OtEquiposDetalle, OtEquiposInput, OtEquiposUpdateInput } from "@/app/lib/ot";

export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; errors: string[] };

function aErrores(error: unknown): string[] {
  if (error instanceof ApiError) return error.messages;
  return ["No se pudo conectar con el servidor. Intente nuevamente."];
}

/** Registra una empresa nueva desde el formulario de la OT. */
export async function crearEmpresa(input: { razonSocial: string; ruc: string }): Promise<ActionResult<Empresa>> {
  try {
    const empresa = await api<Empresa>("/empresas", { method: "POST", body: input });
    return { ok: true, data: empresa };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}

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
