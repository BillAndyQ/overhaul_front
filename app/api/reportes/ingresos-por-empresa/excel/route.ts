import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-39: descarga el Excel de ingresos por empresa (?desde&hasta&corte=mes|anio). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/ingresos-por-empresa", { corte: ["mes", "anio"] });
}
