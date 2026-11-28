import type { Metadata } from "next";
import Link from "next/link";
import { cardClass } from "@/app/components/ui";
import ModulePage from "../module-page";

export const metadata: Metadata = {
  title: "Reportes",
};

/** Reportes de la sección 3.10. `href` solo en los que ya existen. */
const REPORTES: Array<{ rf: string; titulo: string; descripcion: string; href?: string }> = [
  {
    rf: "RF-37",
    titulo: "Equipos facturados",
    descripcion: "Cada equipo incluido en una factura del periodo, con su monto, IGV y total en soles.",
    href: "/reportes/equipos-facturados",
  },
  {
    rf: "RF-38",
    titulo: "Personas facturadas",
    descripcion: "Cada participante incluido en una factura del periodo, con su curso, monto, IGV y total en soles.",
    href: "/reportes/personas-facturadas",
  },
  {
    rf: "RF-39",
    titulo: "Ingresos por empresa",
    descripcion: "Ingreso sin IGV de cada cliente, por mes o por año, con lo cobrado y lo por cobrar.",
    href: "/reportes/ingresos-por-empresa",
  },
  {
    rf: "RF-40",
    titulo: "Ingresos por mes",
    descripcion: "Ingreso sin IGV de cada mes, separado en OT de Equipos y de Personas, con lo cobrado.",
    href: "/reportes/ingresos-por-mes",
  },
  {
    rf: "RF-41",
    titulo: "Ingresos por tipo de servicio",
    descripcion: "Ingreso sin IGV de NDT, Izaje, Mantenimiento industrial y demás, más Capacitación (OT Personas).",
    href: "/reportes/ingresos-por-servicio",
  },
  {
    rf: "RF-42",
    titulo: "Ingresos por certificadora",
    descripcion: "Ingreso sin IGV de OVERHAUL y PREXA, por mes o por año, con lo cobrado.",
    href: "/reportes/ingresos-por-certificadora",
  },
  { rf: "RF-43", titulo: "Reporte por factura", descripcion: "Detalle de cada factura del periodo." },
  { rf: "RF-44", titulo: "Reporte por área", descripcion: "Por definir con el cliente." },
];

/** Reportes (RF-37 a RF-44): todos se filtran por fechas y se exportan a Excel. */
export default function ReportesPage() {
  return (
    <ModulePage modulo="reporte" description="Reportes por rango de fechas, exportables a Excel.">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {REPORTES.map((r) => (
          <li key={r.rf}>
            {r.href ? (
              <Link
                href={r.href}
                className={`${cardClass} flex h-full flex-col gap-1 p-4 transition-colors hover:border-black/[.2] dark:hover:border-white/[.3]`}
              >
                <span className="text-sm font-medium text-black dark:text-zinc-50">{r.titulo}</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">{r.descripcion}</span>
                <span className="mt-2 text-sm font-medium text-[#0b2a5b] dark:text-blue-300">Abrir reporte →</span>
              </Link>
            ) : (
              <div className={`${cardClass} flex h-full flex-col gap-1 border-dashed p-4 opacity-70`}>
                <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{r.titulo}</span>
                <span className="text-xs text-zinc-500 dark:text-zinc-400">{r.descripcion}</span>
                <span className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">Próximamente ({r.rf})</span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </ModulePage>
  );
}
