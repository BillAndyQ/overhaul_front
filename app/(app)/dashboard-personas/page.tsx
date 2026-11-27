import type { Metadata } from "next";
import { Suspense } from "react";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import GraficoLineas from "@/app/components/grafico-lineas";
import PartesTile from "@/app/components/partes-tile";
import { ResumenOtPersonas } from "@/app/components/resumen-ot";
import StatTile from "@/app/components/stat-tile";
import { cardClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import { formatFechaHora } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Dashboard OT Personas",
};

/** GET /dashboard-personas/resumen?desde&hasta (por fecha del curso) */
type ResumenDashboardPersonas = {
  periodo: { desde: string | null; hasta: string | null };
  /** RF-DP-01 */
  totalOrdenes: number;
  /** RF-DP-01: cada registro de una persona en una OT (la misma persona en dos cursos cuenta dos veces). */
  totalParticipantes: number;
  /** RF-DP-02: estado de avance (pendiente = sin certificados; en proceso = algún participante con certificado). */
  porEstado: { pendientes: number; enProceso: number; cerradas: number };
  /** RF-DP-04: participantes por día del curso, un punto por día del periodo. */
  porDia: Array<{ fecha: string; cantidad: number }>;
  generadoEn: string;
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string }>;

/** Dashboard de OT Personas (sección 3.4.1 del requerimiento). Hoy: RF-DP-01 a RF-DP-04. */
export default function DashboardPersonasPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="dashboard_persona"
      title="Dashboard OT Personas"
      description="Indicadores de las órdenes de capacitación y certificación de personas."
    >
      <Indicadores searchParams={searchParams} />
    </ModulePage>
  );
}

async function Indicadores({ searchParams }: { searchParams: SearchParams }) {
  const hoy = fechaLima();
  const periodo = leerPeriodo(await searchParams, hoy);

  const query = new URLSearchParams();
  if (periodo.desde) query.set("desde", periodo.desde);
  if (periodo.hasta) query.set("hasta", periodo.hasta);
  const [resumen, permisos] = await Promise.all([
    api<ResumenDashboardPersonas>(`/dashboard-personas/resumen?${query}`),
    getPermissions(),
  ]);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const { pendientes, enProceso, cerradas } = resumen.porEstado;
  // El gráfico completa los extremos abiertos (primer/último curso, hoy): se muestra el rango real de la serie
  const rangoGrafico = resumen.porDia.length
    ? textoPeriodo(resumen.porDia[0].fecha, resumen.porDia[resumen.porDia.length - 1].fecha)
    : rango;
  const pico = resumen.porDia.reduce<{ fecha: string; cantidad: number } | null>(
    (max, p) => (p.cantidad > (max?.cantidad ?? 0) ? p : max),
    null,
  );
  const maximo = pico ? `${pico.cantidad} el ${textoPeriodo(pico.fecha, pico.fecha)}` : null;

  return (
    <div className="flex flex-col gap-4">
      {/* El periodo se aplica a todos los indicadores de abajo; los cursos pueden estar programados a futuro */}
      <FiltroPeriodo ruta="/dashboard-personas" periodo={periodo} hoy={hoy} permitirFuturo />
      {periodo.aviso && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {periodo.aviso}
        </p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Cursos dictados: <span className="font-medium text-zinc-900 dark:text-zinc-100">{rango}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* RF-DP-01 */}
        <StatTile
          label="Órdenes"
          value={resumen.totalOrdenes}
          nota={`OT de Personas por fecha del curso · ${rango}`}
          enlace={{ href: "/ot-personas", texto: "Ver órdenes →" }}
        />
        <StatTile
          label="Participantes"
          value={resumen.totalParticipantes}
          nota="Personas inscritas en esas OT (cada curso cuenta por separado)"
          enlace={{ href: "/ot-personas/certificados", texto: "Ver certificados →" }}
        />
        {/* RF-DP-02: misma regla y colores que en el dashboard de OT Equipos */}
        <PartesTile
          label="Órdenes por estado"
          partes={[
            { clave: "pendientes", nombre: "Pendientes", valor: pendientes },
            { clave: "enProceso", nombre: "En proceso", valor: enProceso },
            { clave: "cerradas", nombre: "Cerradas", valor: cerradas },
          ]}
          nota="Pendiente: ningún certificado cargado · En proceso: algún participante ya tiene certificado"
        />
        {/* RF-DP-04: ocupa todo el ancho */}
        <section aria-labelledby="titulo-por-dia" className={`${cardClass} flex flex-col gap-3 p-5 sm:col-span-2 xl:col-span-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="titulo-por-dia" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Participantes por día
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Por fecha del curso · {rangoGrafico}</p>
            </div>
            {maximo && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Día con más participantes: <span className="font-medium text-zinc-900 dark:text-zinc-100">{maximo}</span>
              </p>
            )}
          </div>
          <GraficoLineas
            puntos={resumen.porDia}
            unidad="participantes"
            descripcion={`Participantes por fecha del curso, ${rangoGrafico}`}
          />
        </section>
      </div>
      {/* RF-06: la tabla resumen de este tipo de OT, con el periodo elegido (solo si el rol ve el listado) */}
      {can(permisos, "ot_persona", "ver") && (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
          <ResumenOtPersonas periodo={periodo} subtitulo={`Por fecha del curso · ${rango}`} />
        </Suspense>
      )}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Actualizado: {formatFechaHora(resumen.generadoEn)}</p>
    </div>
  );
}
