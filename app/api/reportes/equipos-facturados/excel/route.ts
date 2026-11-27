import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-37: descarga el Excel de equipos facturados (?desde&hasta). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/equipos-facturados");
}
