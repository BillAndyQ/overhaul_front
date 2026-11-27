"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { Empresa, ItemCatalogo, TipoCatalogo } from "@/app/lib/ot";

/** Registra una empresa nueva desde el formulario de una OT. */
export async function crearEmpresa(input: { razonSocial: string; ruc: string }): Promise<ActionResult<Empresa>> {
  try {
    const empresa = await api<Empresa>("/empresas", { method: "POST", body: input });
    revalidatePath("/empresas");
    return { ok: true, data: empresa };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}

/** RF-31: edita razón social, RUC o estado de una empresa. */
export async function actualizarEmpresa(
  id: number,
  input: { razonSocial?: string; ruc?: string; activa?: boolean },
): Promise<ActionResult<Empresa>> {
  try {
    const empresa = await api<Empresa>(`/empresas/${encodeURIComponent(String(id))}`, { method: "PATCH", body: input });
    revalidatePath("/empresas");
    return { ok: true, data: empresa };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}

const RUTAS: Record<TipoCatalogo, string> = {
  proyecto: "/proyectos",
  curso: "/cursos",
  instructor: "/instructores",
};

/** Alta rápida de un proyecto, curso o instructor desde el formulario de OT Personas. */
export async function crearItemCatalogo(tipo: TipoCatalogo, nombre: string): Promise<ActionResult<ItemCatalogo>> {
  const ruta = RUTAS[tipo];
  if (!ruta) return { ok: false, errors: ["Catálogo no válido"] };
  try {
    const item = await api<ItemCatalogo>(ruta, { method: "POST", body: { nombre } });
    return { ok: true, data: item };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}
