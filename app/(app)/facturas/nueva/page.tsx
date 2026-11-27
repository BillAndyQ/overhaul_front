import type { Metadata } from "next";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { canField } from "@/app/lib/definitions";
import type { ItemsDeOt, ParametrosFacturacion } from "@/app/lib/facturas";
import { fechaLima } from "@/app/lib/periodo";
import ModulePage from "../../module-page";
import FacturaForm from "../factura-form";

export const metadata: Metadata = {
  title: "Nueva factura",
};

type SearchParams = Promise<{ ot?: string }>;

export default function NuevaFacturaPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="factura"
      accion="crear"
      title="Nueva factura"
      description="Busque la OT, elija sus equipos o participantes y el monto de cada uno."
    >
      <FormLoader searchParams={searchParams} />
    </ModulePage>
  );
}

async function FormLoader({ searchParams }: { searchParams: SearchParams }) {
  const { ot } = await searchParams;
  const [parametros, permisos] = await Promise.all([
    api<ParametrosFacturacion>("/facturas/parametros"),
    getPermissions(),
  ]);

  // ?ot=OM-...: abre el formulario con esa OT ya buscada (si no existe, se busca a mano)
  let inicial: ItemsDeOt | undefined;
  if (ot) {
    try {
      inicial = await api<ItemsDeOt>(`/facturas/items-ot?${new URLSearchParams({ ot })}`);
    } catch (error) {
      if (!(error instanceof ApiError)) throw error;
    }
  }

  return (
    <FacturaForm
      parametros={parametros}
      hoy={fechaLima()}
      inicial={inicial}
      camposEditables={{
        numeroServicio: canField(permisos, "factura", "numeroServicio", "editar"),
        numeroCotizacion: canField(permisos, "factura", "numeroCotizacion", "editar"),
      }}
    />
  );
}
