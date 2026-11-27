import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-40: descarga el Excel de ingresos por mes (?desde&hasta). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/ingresos-por-mes");
}
