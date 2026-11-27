import Link from "next/link";
import type { ReactNode } from "react";
import EstadoBadge from "@/app/(app)/ot-equipos/estado-badge";
import { cardClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatFecha, formatFechaHora, type OtPersonasResumen, type OtResumen, type Paginado } from "@/app/lib/ot";

/** Filas de cada tabla resumen (RF-06). */
export const FILAS_RESUMEN = 10;

type Periodo = { desde?: string | null; hasta?: string | null };

const enlaceClass = "font-medium text-[#0b2a5b] hover:underline dark:text-blue-300";

/** GET /ot-xxx?page=1&limit=10[&desde&hasta]: las OT más recientes (por N° OT), con periodo opcional. */
function ruta(base: string, { desde, hasta }: Periodo) {
  const q = new URLSearchParams({ page: "1", limit: String(FILAS_RESUMEN) });
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  return `${base}?${q}`;
}

/** Tarjeta con título, total, tabla y "Ver todas". */
function TarjetaResumen({
  id,
  titulo,
  subtitulo,
  total,
  mostradas,
  verTodas,
  vacio,
  children,
}: {
  id: string;
  titulo: string;
  subtitulo: string;
  total: number;
  mostradas: number;
  verTodas: string;
  vacio: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`${cardClass} flex flex-col`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 pb-3">
        <div>
          <h2 id={id} className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">
            {titulo}
          </h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {total === 0
              ? subtitulo
              : `${subtitulo} · ${mostradas < total ? `${mostradas} de ${total}` : total} ${total === 1 ? "orden" : "órdenes"}`}
          </p>
        </div>
        <Link href={verTodas} className={`text-sm ${enlaceClass}`}>
          Ver todas →
        </Link>
      </div>
      {total === 0 ? (
        <p className="px-5 pb-5 text-sm text-zinc-500 dark:text-zinc-400">{vacio}</p>
      ) : (
        <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">{children}</div>
      )}
    </section>
  );
}

/** RF-06: últimas OT de Equipos (por fecha de registro si se da un periodo). */
export async function ResumenOtEquipos({ periodo = {}, subtitulo }: { periodo?: Periodo; subtitulo: string }) {
  const { data, total } = await api<Paginado<OtResumen>>(ruta("/ot-equipos", periodo));
  return (
    <TarjetaResumen
      id="resumen-ot-equipos"
      titulo="Últimas OT de Equipos"
      subtitulo={subtitulo}
      total={total}
      mostradas={data.length}
      verTodas="/ot-equipos"
      vacio="No hay órdenes de equipos registradas en este periodo."
    >
      <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
        <caption className="sr-only">Últimas órdenes de trabajo de equipos</caption>
        <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
          <tr>
            <th scope="col" className={thClass}>N° OT</th>
            <th scope="col" className={thClass}>Empresa</th>
            <th scope="col" className={`${thClass} text-right`}>Equipos</th>
            <th scope="col" className={thClass}>Estado</th>
            <th scope="col" className={thClass}>Registrada</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
          {data.map((ot) => (
            <tr key={ot.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
              <td className={tdClass}>
                <Link href={`/ot-equipos/${ot.id}`} className={`font-mono ${enlaceClass}`}>
                  {ot.codigo}
                </Link>
              </td>
              <td className={`${tdClass} max-w-[16rem] truncate`} title={`${ot.empresa.razonSocial} — ${ot.empresa.ruc}`}>
                {ot.empresa.razonSocial}
              </td>
              <td className={`${tdClass} text-right tabular-nums`}>{ot.cantidadEquipos}</td>
              <td className={tdClass}>
                <EstadoBadge estado={ot.estado} />
              </td>
              <td className={`${tdClass} text-zinc-500 dark:text-zinc-400`}>{formatFechaHora(ot.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </TarjetaResumen>
  );
}

/** RF-06: últimas OT de Personas (por fecha del curso si se da un periodo). */
export async function ResumenOtPersonas({ periodo = {}, subtitulo }: { periodo?: Periodo; subtitulo: string }) {
  const { data, total } = await api<Paginado<OtPersonasResumen>>(ruta("/ot-personas", periodo));
  return (
    <TarjetaResumen
      id="resumen-ot-personas"
      titulo="Últimas OT de Personas"
      subtitulo={subtitulo}
      total={total}
      mostradas={data.length}
      verTodas="/ot-personas"
      vacio="No hay órdenes de personas con cursos en este periodo."
    >
      <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
        <caption className="sr-only">Últimas órdenes de trabajo de personas</caption>
        <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
          <tr>
            <th scope="col" className={thClass}>N° OT</th>
            <th scope="col" className={thClass}>Curso</th>
            <th scope="col" className={thClass}>Fecha del curso</th>
            <th scope="col" className={thClass}>Empresa</th>
            <th scope="col" className={`${thClass} text-right`}>Participantes</th>
            <th scope="col" className={thClass}>Estado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
          {data.map((ot) => (
            <tr key={ot.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
              <td className={tdClass}>
                <Link href={`/ot-personas/${ot.id}`} className={`font-mono ${enlaceClass}`}>
                  {ot.codigo}
                </Link>
              </td>
              <td className={`${tdClass} max-w-[14rem] truncate`} title={ot.curso.nombre}>
                {ot.curso.nombre}
              </td>
              <td className={`${tdClass} tabular-nums`}>{formatFecha(ot.fechaCurso)}</td>
              <td className={`${tdClass} max-w-[14rem] truncate`} title={`${ot.empresa.razonSocial} — ${ot.empresa.ruc}`}>
                {ot.empresa.razonSocial}
              </td>
              <td className={`${tdClass} text-right tabular-nums`}>{ot.cantidadPersonas}</td>
              <td className={tdClass}>
                <EstadoBadge estado={ot.estado} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </TarjetaResumen>
  );
}
