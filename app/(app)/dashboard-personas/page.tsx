import type { Metadata } from "next";
import FiltroPeriodo from "@/app/components/filtro-periodo";
import PartesTile from "@/app/components/partes-tile";
import StatTile from "@/app/components/stat-tile";
import { api } from "@/app/lib/api";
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
  generadoEn: string;
};

type SearchParams = Promise<{ desde?: string; hasta?: string; periodo?: string }>;

/** Dashboard de OT Personas (sección 3.4.1 del requerimiento). Hoy: RF-DP-01 a RF-DP-03. */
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
  const resumen = await api<ResumenDashboardPersonas>(`/dashboard-personas/resumen?${query}`);
  const rango = textoPeriodo(periodo.desde, periodo.hasta);
  const { pendientes, enProceso, cerradas } = resumen.porEstado;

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
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Actualizado: {formatFechaHora(resumen.generadoEn)}</p>
    </div>
  );
}
