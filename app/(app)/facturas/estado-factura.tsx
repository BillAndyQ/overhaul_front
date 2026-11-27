import type { FacturaResumen } from "@/app/lib/facturas";

const base = "inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";
const si = "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20";
const no = "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-white/[.06] dark:text-zinc-300 dark:ring-white/10";
const pendiente = "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-400/20";

/** RF-27: estado de la factura como etiquetas (el texto dice el estado; el color solo acompaña). */
export default function EstadoFactura({
  factura,
}: {
  factura: Pick<FacturaResumen, "facturado" | "pagado" | "aplicaDetraccion" | "detraccionPagada">;
}) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      <span className={`${base} ${factura.facturado ? si : no}`}>{factura.facturado ? "Facturado" : "Sin facturar"}</span>
      <span className={`${base} ${factura.pagado ? si : no}`}>{factura.pagado ? "Pagado" : "Sin pagar"}</span>
      {factura.aplicaDetraccion && (
        <span className={`${base} ${factura.detraccionPagada ? si : pendiente}`}>
          {factura.detraccionPagada ? "Detracción pagada" : "Detracción pendiente"}
        </span>
      )}
    </span>
  );
}
