import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cardClass, primaryButtonClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api, ApiError } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can, canField } from "@/app/lib/definitions";
import {
  CAMPO_POR_TIPO_ARCHIVO,
  formatFecha,
  formatFechaHora,
  type OtEquiposDetalle,
  TIPO_SERVICIO_LABELS,
  type TipoArchivo,
} from "@/app/lib/ot";
import ModulePage from "../../module-page";
import EstadoBadge from "../estado-badge";
import ArchivosEquipo from "./archivos-equipo";

export const metadata: Metadata = {
  title: "Detalle de OT",
};

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ creada?: string; actualizada?: string }>;
};

export default function OtEquiposDetallePage({ params, searchParams }: Props) {
  return (
    <ModulePage modulo="ot_equipo" title="Orden de trabajo de equipos" description="Datos de la orden y sus equipos.">
      <Detalle params={params} searchParams={searchParams} />
    </ModulePage>
  );
}

async function Detalle({ params, searchParams }: Props) {
  const [{ id }, { creada, actualizada }, permisos] = await Promise.all([params, searchParams, getPermissions()]);

  let ot: OtEquiposDetalle;
  try {
    ot = await api<OtEquiposDetalle>(`/ot-equipos/${encodeURIComponent(id)}`);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) notFound();
    throw error;
  }

  // RF-10: solo se edita con permiso y mientras la OT esté abierta
  const abierta = ot.estado === "abierta";
  const puedeEditar = can(permisos, "ot_equipo", "editar") && abierta;

  // RF-11: qué tipos de archivo puede subir/eliminar el rol (permiso por campo + OT abierta)
  const puedeArchivos = Object.fromEntries(
    (Object.keys(CAMPO_POR_TIPO_ARCHIVO) as TipoArchivo[]).map((tipo) => [
      tipo,
      abierta && canField(permisos, "ot_equipo", CAMPO_POR_TIPO_ARCHIVO[tipo], "editar"),
    ]),
  ) as Record<TipoArchivo, boolean>;

  return (
    <div className="flex flex-col gap-6">
      {creada && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          OT <span className="font-mono font-semibold">{ot.codigo}</span> registrada con {ot.equipos.length}{" "}
          {ot.equipos.length === 1 ? "equipo" : "equipos"}.
        </div>
      )}
      {actualizada && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200"
        >
          Cambios guardados.
        </div>
      )}

      <section className={`${cardClass} p-5`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <h2 className="font-mono text-xl font-semibold text-black dark:text-zinc-50">{ot.codigo}</h2>
            <EstadoBadge estado={ot.estado} />
          </div>
          <div className="flex items-center gap-4">
            <Link href="/ot-equipos" className="text-sm font-medium text-[#0b2a5b] hover:underline dark:text-blue-300">
              ← Volver a la lista
            </Link>
            {/* RF-24: facturar esta OT (abierta o cerrada, pregunta 15) */}
            {can(permisos, "factura", "crear") && (
              <Link
                href={`/facturas/nueva?${new URLSearchParams({ ot: ot.codigo })}`}
                className={secondaryButtonClass}
              >
                Facturar
              </Link>
            )}
            {puedeEditar && (
              <Link href={`/ot-equipos/${ot.id}/editar`} className={primaryButtonClass}>
                Editar
              </Link>
            )}
          </div>
        </div>

        <dl className="mt-5 grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          <Dato label="Empresa">{ot.empresa.razonSocial}</Dato>
          <Dato label="RUC">
            <span className="font-mono">{ot.empresa.ruc}</span>
          </Dato>
          <Dato label="Lugar">{ot.lugar}</Dato>
          <Dato label="Registrada">
            {formatFechaHora(ot.createdAt)} por {ot.creadoPor.username}
          </Dato>
          {ot.descripcionServicio && (
            <Dato label="Descripción del servicio" className="sm:col-span-2 lg:col-span-4">
              <span className="whitespace-pre-line">{ot.descripcionServicio}</span>
            </Dato>
          )}
        </dl>
      </section>

      <section>
        <h2 className="mb-3 text-base font-semibold text-black dark:text-zinc-50">
          Equipos <span className="text-sm font-normal text-zinc-500">({ot.equipos.length})</span>
        </h2>
        {/* relative: contiene los textos sr-only de la tabla */}
        <div className={`${cardClass} relative overflow-x-auto`}>
          <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
            <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
              <tr>
                <th className={thClass}>Código</th>
                <th className={thClass}>Placa</th>
                <th className={thClass}>Archivos</th>
                <th className={thClass}>Tipo de servicio</th>
                <th className={thClass}>Tipo de unidad</th>
                <th className={thClass}>Certificadora</th>
                <th className={thClass}>Inspector</th>
                <th className={thClass}>Fecha servicio</th>
                <th className={thClass}>Observación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
              {ot.equipos.map((equipo) => (
                <tr key={equipo.id}>
                  <td className={`${tdClass} font-mono`}>{equipo.codigo}</td>
                  <td className={`${tdClass} font-mono font-medium`}>{equipo.placa}</td>
                  <td className={tdClass}>
                    <ArchivosEquipo otId={ot.id} equipo={equipo} puede={puedeArchivos} />
                  </td>
                  <td className={tdClass}>{TIPO_SERVICIO_LABELS[equipo.tipoServicio]}</td>
                  <td className={tdClass}>{equipo.tipoUnidad}</td>
                  <td className={tdClass}>{equipo.certificadora}</td>
                  <td className={tdClass}>{equipo.inspector.username}</td>
                  <td className={`${tdClass} tabular-nums`}>{formatFecha(equipo.fechaServicio)}</td>
                  <td className={`${tdClass} max-w-[18rem] truncate text-zinc-500`} title={equipo.observacion ?? ""}>
                    {equipo.observacion ?? "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Dato({ label, className = "", children }: { label: string; className?: string; children: React.ReactNode }) {
  return (
    <div className={className}>
      <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">{label}</dt>
      <dd className="mt-1 text-sm text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}
