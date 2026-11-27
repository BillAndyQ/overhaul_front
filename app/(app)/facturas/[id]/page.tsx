import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can, canField } from "@/app/lib/definitions";
import { type FacturaDetalle, formatMonto, TIPO_OT_LABELS } from "@/app/lib/facturas";
import { formatFecha, formatFechaHora, TIPO_SERVICIO_LABELS, type TipoServicio } from "@/app/lib/ot";
import ModulePage from "../../module-page";
import EstadoBadge from "../../ot-equipos/estado-badge";
import EstadoFactura from "../estado-factura";

export const metadata: Metadata = {
  title: "Detalle de factura",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string; actualizada?: string }>;
};

export default function FacturaDetallePage({ params, searchParams }: Props) {
  return (
    <ModulePage modulo="factura" title="Factura" description="Datos de la factura, su detalle y su estado.">
      <Detalle params={params} searchParams={searchParams} />
    </ModulePage>
  );
}

async function Detalle({ params, searchParams }: Props) {
  const [{ id }, { creada, actualizada }, permisos] = await Promise.all([params, searchParams, getPermissions()]);
  if (!/^\d{1,9}$/.test(id)) notFound();

  let f: FacturaDetalle;
  try {
    f = await api<FacturaDetalle>(`/facturas/${id}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  const esEquipos = f.ot.tipo === "equipos";
  const hrefOt = `/ot-${esEquipos ? "equipos" : "personas"}/${f.ot.id}`;
  const puedeVerOt = can(permisos, esEquipos ? "ot_equipo" : "ot_persona", "ver");

  return (
    <div className="flex flex-col gap-6">
      {(creada || actualizada) && (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          {creada ? `Factura ${f.numero} registrada.` : "Cambios guardados."}
        </p>
      )}

      <section className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-mono text-lg font-semibold text-black dark:text-zinc-50">{f.numero}</h2>
            <div className="mt-1">
              <EstadoFactura factura={f} />
            </div>
          </div>
          <div className="flex gap-2">
            <Link href="/facturas" className={secondaryButtonClass}>
              Volver
            </Link>
            {can(permisos, "factura", "editar") && (
              <Link href={`/facturas/${f.id}/editar`} className={primaryButtonClass}>
                Editar
              </Link>
            )}
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <Dato termino="Fecha de factura">{formatFecha(f.fecha)}</Dato>
          <Dato termino="N° OT">
            {puedeVerOt ? (
              <Link href={hrefOt} className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300">
                {f.ot.codigo}
              </Link>
            ) : (
              <span className="font-mono">{f.ot.codigo}</span>
            )}{" "}
            <EstadoBadge estado={f.ot.estado} />
          </Dato>
          <Dato termino="Tipo de OT">{TIPO_OT_LABELS[f.ot.tipo]}</Dato>
          <Dato termino="Empresa">
            {f.ot.empresa?.razonSocial} <span className="text-zinc-500">· {f.ot.empresa?.ruc}</span>
          </Dato>
          <Dato termino="Moneda">
            {f.moneda === "PEN" ? "Soles (PEN)" : `Dólares (USD) · TC ${f.tipoCambio?.toFixed(4)}`}
          </Dato>
          {/* Campos con permiso propio: el servidor no los envía si el rol no puede verlos */}
          {canField(permisos, "factura", "numeroServicio") && (
            <Dato termino="N° de servicio">{f.numeroServicio || "—"}</Dato>
          )}
          {canField(permisos, "factura", "numeroCotizacion") && (
            <Dato termino="N° de cotización">{f.numeroCotizacion || "—"}</Dato>
          )}
        </dl>
      </section>

      <section className={cardClass}>
        <h2 className="p-5 pb-4 text-base font-semibold text-black dark:text-zinc-50">
          Detalle <span className="text-sm font-normal text-zinc-500">({f.items.length})</span>
        </h2>
        <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
          <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
            <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
              <tr>
                <th scope="col" className={thClass}>Código</th>
                <th scope="col" className={thClass}>{esEquipos ? "Placa" : "Participante"}</th>
                <th scope="col" className={thClass}>{esEquipos ? "Servicio" : "DNI"}</th>
                <th scope="col" className={thClass}>{esEquipos ? "Certificadora" : "Aprobó"}</th>
                <th scope="col" className={`${thClass} text-right`}>Monto sin IGV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
              {f.items.map((i) => (
                <tr key={i.id}>
                  <td className={`${tdClass} font-mono text-xs`}>{i.codigo}</td>
                  <td className={tdClass}>{i.tipo === "equipos" ? i.placa : i.nombre}</td>
                  <td className={tdClass}>
                    {i.tipo === "equipos" ? TIPO_SERVICIO_LABELS[i.tipoServicio as TipoServicio] : i.dni}
                  </td>
                  <td className={tdClass}>{i.tipo === "equipos" ? i.certificadora : i.aprobo ? "Sí" : "No"}</td>
                  <td className={`${tdClass} text-right tabular-nums`}>{formatMonto(i.monto, f.moneda)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <dl className="ml-auto grid max-w-sm gap-2 p-5 text-sm">
          <Fila termino="Subtotal" valor={formatMonto(f.subtotal, f.moneda)} />
          <Fila termino="IGV" valor={formatMonto(f.igv, f.moneda)} />
          <Fila termino="Total" valor={formatMonto(f.total, f.moneda)} fuerte />
          <Fila
            termino="Detracción"
            valor={
              f.aplicaDetraccion && f.montoDetraccion !== null
                ? `${formatMonto(f.montoDetraccion, "PEN")} (${f.porcentajeDetraccion}%)`
                : "No aplica"
            }
          />
        </dl>
      </section>

      {/* RNF-05: auditoría */}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Registrada por {f.creadoPor.username} el {formatFechaHora(f.createdAt)}
        {f.actualizadoPor && ` · Última edición: ${f.actualizadoPor.username} el ${formatFechaHora(f.updatedAt)}`}
      </p>
    </div>
  );
}

function Dato({ termino, children }: { termino: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{termino}</dt>
      <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}

function Fila({ termino, valor, fuerte }: { termino: string; valor: string; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${fuerte ? "border-t border-black/[.08] pt-2 dark:border-white/[.12]" : ""}`}>
      <dt className={fuerte ? "font-semibold text-zinc-900 dark:text-zinc-50" : "text-zinc-600 dark:text-zinc-400"}>{termino}</dt>
      <dd className={`tabular-nums ${fuerte ? "font-semibold text-black dark:text-zinc-50" : "text-zinc-900 dark:text-zinc-100"}`}>
        {valor}
      </dd>
    </div>
  );
}
