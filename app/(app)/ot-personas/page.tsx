import type { Metadata } from "next";
import Link from "next/link";
import { cardClass, secondaryButtonClass, tdClass, thClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { formatFecha, formatFechaHora, MODALIDAD_LABELS, type OtPersonasResumen, type Paginado } from "@/app/lib/ot";
import EstadoBadge from "../ot-equipos/estado-badge";
import ModulePage from "../module-page";
import OtPersonasTabs from "./ot-personas-tabs";

export const metadata: Metadata = {
  title: "OT Personas",
};

const POR_PAGINA = 20;

export default function OtPersonasPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  return (
    <ModulePage modulo="ot_persona" nuevo={{ href: "/ot-personas/nueva", label: "Nueva OT" }}>
      <div className="flex flex-col gap-4">
        <OtPersonasTabs activo="ordenes" />
        <OtPersonasTable searchParams={searchParams} />
      </div>
    </ModulePage>
  );
}

async function OtPersonasTable({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const { data, total } = await api<Paginado<OtPersonasResumen>>(`/ot-personas?page=${page}&limit=${POR_PAGINA}`);
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  if (total === 0) {
    return (
      <div className={`${cardClass} p-10 text-center`}>
        <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Aún no hay órdenes de trabajo de personas</p>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Las OT registradas aparecerán aquí.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={`${cardClass} overflow-x-auto`}>
        <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
          <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
            <tr>
              <th className={thClass}>N° OT</th>
              <th className={thClass}>Curso</th>
              <th className={thClass}>Fecha del curso</th>
              <th className={thClass}>Empresa</th>
              <th className={thClass}>Proyecto</th>
              <th className={thClass}>Modalidad</th>
              <th className={`${thClass} text-right`}>Participantes</th>
              <th className={`${thClass} text-right`}>Aprobados</th>
              <th className={`${thClass} text-right`}>Certificados</th>
              <th className={thClass}>Estado</th>
              <th className={thClass}>Registrada</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
            {data.map((ot) => (
              <tr key={ot.id} className="transition-colors hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                <td className={tdClass}>
                  <Link
                    href={`/ot-personas/${ot.id}`}
                    className="font-mono font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
                  >
                    {ot.codigo}
                  </Link>
                </td>
                <td className={`${tdClass} max-w-[16rem] truncate`} title={ot.curso.nombre}>
                  {ot.curso.nombre}
                </td>
                <td className={`${tdClass} tabular-nums`}>{formatFecha(ot.fechaCurso)}</td>
                <td className={`${tdClass} max-w-[16rem] truncate`} title={`${ot.empresa.razonSocial} — ${ot.empresa.ruc}`}>
                  {ot.empresa.razonSocial}
                </td>
                <td className={`${tdClass} max-w-[12rem] truncate`} title={ot.proyecto.nombre}>
                  {ot.proyecto.nombre}
                </td>
                <td className={tdClass}>{MODALIDAD_LABELS[ot.modalidad]}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{ot.cantidadPersonas}</td>
                <td className={`${tdClass} text-right tabular-nums`}>{ot.cantidadAprobados}</td>
                <td className={`${tdClass} text-right tabular-nums`}>
                  {ot.cantidadCertificados}/{ot.cantidadPersonas}
                </td>
                <td className={tdClass}>
                  <EstadoBadge estado={ot.estado} />
                </td>
                <td className={`${tdClass} text-zinc-500 dark:text-zinc-400`}>{formatFechaHora(ot.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <nav aria-label="Paginación" className="flex items-center justify-between text-sm text-zinc-600 dark:text-zinc-400">
        <span>
          {total} {total === 1 ? "orden" : "órdenes"} · página {page} de {totalPaginas}
        </span>
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={`/ot-personas?page=${page - 1}`} className={secondaryButtonClass}>
              Anterior
            </Link>
          )}
          {page < totalPaginas && (
            <Link href={`/ot-personas?page=${page + 1}`} className={secondaryButtonClass}>
              Siguiente
            </Link>
          )}
        </div>
      </nav>
    </div>
  );
}
