import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-42: descarga el Excel de ingresos por certificadora (?desde&hasta&corte=mes|anio). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/ingresos-por-certificadora", { corte: ["mes", "anio"] });
}
