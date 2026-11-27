"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { api } from "@/app/lib/api";
import { type ActionResult, aErrores } from "@/app/lib/action-result";
import type { FacturaDetalle, FacturaInput, ItemsDeOt } from "@/app/lib/facturas";

/** Busca la OT (N° completo o correlativo) y sus equipos o personas para facturar. */
export async function buscarItemsOt(ot: string): Promise<ActionResult<ItemsDeOt>> {
  try {
    const data = await api<ItemsDeOt>(`/facturas/items-ot?${new URLSearchParams({ ot })}`);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
}

/** RF-24: registra la factura. Si todo sale bien, abre su detalle. */
export async function crearFactura(otId: string, input: FacturaInput): Promise<ActionResult> {
  let factura: FacturaDetalle;
  try {
    factura = await api<FacturaDetalle>("/facturas", { method: "POST", body: { ...input, otId } });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
  revalidatePath("/facturas");
  redirect(`/facturas/${factura.id}?creada=1`);
}

/** Guarda los cambios de una factura (control de versión). Si todo sale bien, vuelve al detalle. */
export async function actualizarFactura(id: number, version: number, input: FacturaInput): Promise<ActionResult> {
  try {
    await api<FacturaDetalle>(`/facturas/${id}`, { method: "PATCH", body: { ...input, version } });
  } catch (error) {
    return { ok: false, errors: aErrores(error) };
  }
  revalidatePath("/facturas");
  revalidatePath(`/facturas/${id}`);
  redirect(`/facturas/${id}?actualizada=1`);
}
