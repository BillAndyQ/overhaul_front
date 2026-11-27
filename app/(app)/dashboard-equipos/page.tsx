import type { Metadata } from "next";
import PartesTile from "@/app/components/partes-tile";
import StatTile from "@/app/components/stat-tile";
import { api } from "@/app/lib/api";
import { formatFechaHora } from "@/app/lib/ot";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Dashboard OT Equipos",
};

/** GET /dashboard-equipos/resumen */
type ResumenDashboard = {
  totalOrdenes: number;
  /** RF-DE-02: estado de avance (pendiente = sin archivos; en proceso = algún equipo con archivos). */
  porEstado: { pendientes: number; enProceso: number; cerradas: number };
  generadoEn: string;
};

/** Dashboard de OT Equipos (sección 3.3.1 del requerimiento). Hoy: RF-DE-01 y RF-DE-02. */
export default function DashboardEquiposPage() {
  return (
    <ModulePage
      modulo="dashboard_equipo"
      title="Dashboard OT Equipos"
      description="Indicadores de las órdenes de trabajo de equipos."
    >
      <Indicadores />
    </ModulePage>
  );
}

async function Indicadores() {
  const resumen = await api<ResumenDashboard>("/dashboard-equipos/resumen");
  const { pendientes, enProceso, cerradas } = resumen.porEstado;

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* RF-DE-01 */}
        <StatTile
          label="Órdenes registradas"
          value={resumen.totalOrdenes}
          nota="OT de Equipos · todas las fechas"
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
      </div>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">Actualizado: {formatFechaHora(resumen.generadoEn)}</p>
    </div>
  );
}
