"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { HistorialPersona, OtPersonasDetalle, OtPersonasInput, OtPersonasUpdateInput } from "@/app/lib/ot";

/** Solo los campos que acepta el backend (evita enviar datos de más). */
function cuerpo(input: OtPersonasInput) {
  return {
    empresaId: input.empresaId,
    proyectoId: input.proyectoId,
    modalidad: input.modalidad,
    cursoId: input.cursoId,
    fechaCurso: input.fechaCurso,
    // El servidor lo vincula con el catálogo de instructores si el nombre coincide
    instructorNombre: input.instructor.trim(),
    certificadora: input.certificadora,
  };
}

/** RF-15: registra la OT de Personas. Si todo sale bien, abre su detalle. */
export async function crearOtPersonas(input: OtPersonasInput): Promise<ActionResult> {
  let ot: OtPersonasDetalle;
  try {
    ot = await api<OtPersonasDetalle>("/ot-personas", {
      method: "POST",
      body: { ...cuerpo(input), personas: input.personas },
    });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }

  revalidatePath("/ot-personas");
  redirect(`/ot-personas/${ot.id}?creada=1`);
}

/** Guarda los cambios de una OT de Personas abierta. Si todo sale bien, vuelve al detalle. */
export async function actualizarOtPersonas(id: string, input: OtPersonasUpdateInput): Promise<ActionResult> {
  try {
    await api<OtPersonasDetalle>(`/ot-personas/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: { ...cuerpo(input), version: input.version, personas: input.personas },
    });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }

  revalidatePath("/ot-personas");
  revalidatePath(`/ot-personas/${id}`);
  redirect(`/ot-personas/${id}?actualizada=1`);
}

/** Sugerencia del N° de veces y nombres registrados antes para un DNI. */
export async function consultarHistorial(
  dni: string,
  cursoId: number | null,
  excluirOtId?: string,
): Promise<ActionResult<HistorialPersona>> {
  if (!/^\d{8}$/.test(dni)) return { ok: false, errors: ["El DNI debe tener 8 dígitos"] };
  const params = new URLSearchParams({ dni });
  if (cursoId) params.set("cursoId", String(cursoId));
  if (excluirOtId) params.set("excluirOtId", excluirOtId);
  try {
    return { ok: true, data: await api<HistorialPersona>(`/ot-personas/historial?${params}`) };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}
