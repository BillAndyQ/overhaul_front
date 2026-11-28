import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-41: descarga el Excel de ingresos por tipo de servicio (?desde&hasta&corte=mes|anio). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/ingresos-por-servicio", { corte: ["mes", "anio"] });
}
