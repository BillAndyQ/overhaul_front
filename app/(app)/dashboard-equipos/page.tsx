import type { Metadata } from "next";
import { Suspense } from "react";
import ClientesTile, { type ClienteDashboard } from "@/app/components/clientes-tile";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import GraficoLineas from "@/app/components/grafico-lineas";
import PartesTile from "@/app/components/partes-tile";
import { ResumenOtEquipos } from "@/app/components/resumen-ot";
import StatTile from "@/app/components/stat-tile";
import { cardClass } from "@/app/components/ui";
import { api } from "@/app/lib/api";
import { getPermissions } from "@/app/lib/dal";
import { can } from "@/app/lib/definitions";
import { formatFechaHora } from "@/app/lib/ot";
import { fechaLima, leerPeriodo, textoPeriodo } from "@/app/lib/periodo";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Dashboard OT Equipos",
};

/** GET /dashboard-equipos/resumen?desde&hasta */
type ResumenDashboard = {
  periodo: { desde: string | null; hasta: string | null };
  totalOrdenes: number;
  /** RF-DE-02: estado de avance (pendiente = sin archivos; en proceso = algún equipo con archivos). */
  porEstado: { pendientes: number; enProceso: number; cerradas: number };
  /** RF-DE-04: un punto por día del periodo (fecha de registro, hora de Lima). */
  porDia: Array<{ fecha: string; cantidad: number }>;
  /** RF-DE-05: empresas con OT en el periodo (= clientes activos), de más a menos órdenes. */
  clientes: { activos: number; lista: ClienteDashboard[] };
  generadoEn: string;
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string }>;

/** Dashboard de OT Equipos (sección 3.3.1 del requerimiento). Hoy: RF-DE-01 a RF-DE-05. */
export default function DashboardEquiposPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <ModulePage
      modulo="dashboard_equipo"
      title="Dashboard OT Equipos"
      description="Indicadores de las órdenes de trabajo de equipos."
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
    api<ResumenDashboard>(`/dashboard-equipos/resumen?${query}`),
    getPermissions(),
  ]);
  const { pendientes, enProceso, cerradas } = resumen.porEstado;
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  // El gráfico completa los extremos abiertos (primera OT / hoy): se muestra el rango real de la serie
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
      {/* RF-DE-03: el periodo se aplica a todos los indicadores de abajo (RF-DE-11) */}
      <FiltroPeriodo ruta="/dashboard-equipos" periodo={periodo} hoy={hoy} />
      {periodo.aviso && (
        <p
          role="status"
          className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          {periodo.aviso}
        </p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        OT registradas: <span className="font-medium text-zinc-900 dark:text-zinc-100">{rango}</span>
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* RF-DE-01 */}
        <StatTile
          label="Órdenes registradas"
          value={resumen.totalOrdenes}
          nota={`OT de Equipos · ${rango}`}
          enlace={{ href: "/ot-equipos", texto: "Ver órdenes →" }}
        />
        {/* RF-DE-02 */}
        <PartesTile
          label="Órdenes por estado"
          partes={[
            { clave: "pendientes", nombre: "Pendientes", valor: pendientes },
            { clave: "enProceso", nombre: "En proceso", valor: enProceso },
            { clave: "cerradas", nombre: "Cerradas", valor: cerradas },
          ]}
          nota="Pendiente: sin archivos cargados · En proceso: algún equipo ya tiene archivos"
        />
        {/* RF-DE-05: media fila en pantallas grandes */}
        <ClientesTile activos={resumen.clientes.activos} lista={resumen.clientes.lista} rango={rango} />
        {/* RF-DE-04: ocupa todo el ancho */}
        <section aria-labelledby="titulo-por-dia" className={`${cardClass} flex flex-col gap-3 p-5 sm:col-span-2 xl:col-span-4`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 id="titulo-por-dia" className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                Órdenes por día
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Por fecha de registro · {rangoGrafico}</p>
            </div>
            {maximo && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Día con más órdenes: <span className="font-medium text-zinc-900 dark:text-zinc-100">{maximo}</span>
              </p>
            )}
          </div>
          <GraficoLineas
            puntos={resumen.porDia}
            descripcion={`Órdenes de trabajo de equipos registradas por día, ${rangoGrafico}`}
          />
        </section>
      </div>
      {/* RF-06: la tabla resumen de este tipo de OT, con el periodo elegido (solo si el rol ve el listado) */}
      {can(permisos, "ot_equipo", "ver") && (
        <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
          <ResumenOtEquipos periodo={periodo} subtitulo={`Registradas · ${rango}`} />
        </Suspense>
      )}
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Actualizado: {formatFechaHora(resumen.generadoEn)}</p>
    </div>
  );
}
