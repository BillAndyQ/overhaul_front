import type { NextRequest } from "next/server";
import { reenviarExcelReporte } from "@/app/lib/proxy-archivos";

/** RF-38: descarga el Excel de personas facturadas (?desde&hasta). */
export function GET(request: NextRequest) {
  return reenviarExcelReporte(request, "/reportes/personas-facturadas");
}
