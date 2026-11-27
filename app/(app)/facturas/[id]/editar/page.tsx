import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { canField } from "@/app/lib/definitions";
import type { FacturaDetalle, ItemsDeOt, ParametrosFacturacion } from "@/app/lib/facturas";
import { fechaLima } from "@/app/lib/periodo";
import ModulePage from "../../../module-page";
import FacturaForm from "../../factura-form";

export const metadata: Metadata = {
  title: "Editar factura",
};

type Props = { params: Promise<{ id: string }> };

export default function EditarFacturaPage({ params }: Props) {
  return (
    <ModulePage
      modulo="factura"
      accion="editar"
      title="Editar factura"
      description="Modifique los datos, el detalle o el estado de la factura."
    >
      <EditLoader params={params} />
    </ModulePage>
  );
}

async function EditLoader({ params }: Props) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();

  let factura: FacturaDetalle;
  try {
    factura = await api<FacturaDetalle>(`/facturas/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }
  const [parametros, itemsOt, permisos] = await Promise.all([
    api<ParametrosFacturacion>("/facturas/parametros"),
    api<ItemsDeOt>(`/facturas/items-ot?${new URLSearchParams({ ot: factura.ot.codigo })}`),
    getPermissions(),
  ]);

  return (
    <FacturaForm
      parametros={parametros}
      hoy={fechaLima()}
      inicial={itemsOt}
      factura={factura}
      camposEditables={{
        numeroServicio: canField(permisos, "factura", "numeroServicio", "editar"),
        numeroCotizacion: canField(permisos, "factura", "numeroCotizacion", "editar"),
      }}
    />
  );
}
