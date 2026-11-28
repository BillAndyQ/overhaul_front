import Link from "next/link";
import Icon from "@/app/components/svg-icon";
import { cardClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatMonto } from "@/app/lib/facturas";

type Totales = {
  equipos: number;
  sinFacturar: number;
  porCobrar: number;
  detraccionPendiente: number;
  facturasDetraccionPendiente: number;
};

/**
 * Acceso directo a "Seguimiento facturación" en el panel de inicio (la vista que más usa el dueño):
 * equipos sin facturar, lo por cobrar y la detracción pendiente de todas las fechas, y un enlace a
 * los pendientes.
 * Solo se muestra si el rol tiene el permiso `seguimiento_factura` (lo decide el panel).
 */
export default async function AccesoSeguimiento() {
  const { totales } = await api<{ totales: Totales }>("/seguimiento-facturacion?estado=todas&page=1&limit=1");
  const soles = (monto: number) => formatMonto(monto, "PEN");
  const hayPendientes = totales.sinFacturar > 0 || totales.porCobrar > 0 || totales.detraccionPendiente > 0;

  return (
    <section
      aria-labelledby="acceso-seguimiento"
      className={`${cardClass} flex flex-wrap items-center justify-between gap-4 border-[#0b2a5b]/25 p-5 dark:border-blue-300/30`}
    >
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0b2a5b] text-white dark:bg-[#1e4fa3]">
          <Icon name="seguimiento" className="h-6 w-6" />
        </span>
        <div>
          <h2 id="acceso-seguimiento" className="text-base font-semibold text-black dark:text-zinc-50">
            Seguimiento facturación
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {hayPendientes ? "Pendiente en todas las fechas:" : `${totales.equipos} equipos atendidos, sin pendientes.`}
          </p>
        </div>
      </div>

      {hayPendientes && (
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Sin facturar</dt>
            <dd className="text-xl font-semibold tabular-nums text-black dark:text-zinc-50">
              {totales.sinFacturar} {totales.sinFacturar === 1 ? "equipo" : "equipos"}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">Por cobrar</dt>
            <dd className="text-xl font-semibold tabular-nums text-black dark:text-zinc-50">{soles(totales.porCobrar)}</dd>
          </div>
          <div>
            <dt className="text-xs text-zinc-500 dark:text-zinc-400">
              Detracción pendiente ({totales.facturasDetraccionPendiente}{" "}
              {totales.facturasDetraccionPendiente === 1 ? "factura" : "facturas"})
            </dt>
            <dd className="text-xl font-semibold tabular-nums text-black dark:text-zinc-50">
              {soles(totales.detraccionPendiente)}
            </dd>
          </div>
        </dl>
      )}

      <Link
        href={`/seguimiento-facturacion?periodo=todo&estado=${hayPendientes ? "pendientes" : "todas"}`}
        className="inline-flex h-10 items-center gap-2 rounded-full bg-[#0b2a5b] px-5 text-sm font-medium text-white transition-colors hover:bg-[#123a7a] dark:bg-[#1e4fa3] dark:hover:bg-[#2a5fbd]"
      >
        {hayPendientes ? "Ver pendientes" : "Abrir"}
        <span aria-hidden="true">→</span>
      </Link>
    </section>
  );
}
