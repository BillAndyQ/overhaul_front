import type { Empresa, EstadoOt } from "./ot";

/** Facturación (RF-24 a RF-29). Tipos de la API /facturas. */

export type Moneda = "PEN" | "USD";
export type TipoOt = "equipos" | "personas";

export const TIPO_OT_LABELS: Record<TipoOt, string> = { equipos: "Equipos", personas: "Personas" };

/** GET /facturas/parametros: lo que usa el servidor para calcular (se muestra igual en pantalla). */
export type ParametrosFacturacion = {
  igvPorcentaje: number;
  umbralDetraccionSoles: number;
  detraccionPorcentaje: number;
};

export type OtDeFactura = {
  id: string;
  codigo: string;
  tipo: TipoOt;
  estado: EstadoOt;
  empresa?: Pick<Empresa, "id" | "razonSocial" | "ruc">;
  curso: { id: number; nombre: string } | null;
};

/** Equipo o persona de una OT, como lo describe la API. */
export type ItemOt =
  | { tipo: "equipos"; id: string; codigo: string; placa: string; tipoServicio: string; certificadora: string }
  | { tipo: "personas"; id: string; codigo: string; dni: string; nombre: string; aprobo: boolean };

/** GET /facturas/items-ot?ot=...: la OT y sus ítems, con la factura en la que ya están (si alguna). */
export type ItemsDeOt = {
  ot: OtDeFactura;
  items: Array<ItemOt & { factura: { id: number; numero: string } | null }>;
};

type Cabecera = {
  id: number;
  numero: string;
  fecha: string;
  /** Solo si el rol puede verlos (permiso de campo). */
  numeroServicio?: string | null;
  numeroCotizacion?: string | null;
  moneda: Moneda;
  tipoCambio: number | null;
  subtotal: number;
  igv: number;
  total: number;
  aplicaDetraccion: boolean;
  porcentajeDetraccion: number | null;
  montoDetraccion: number | null;
  facturado: boolean;
  pagado: boolean;
  detraccionPagada: boolean;
};

export type FacturaResumen = Cabecera & { ot: OtDeFactura; cantidadItems: number };

export type FacturaDetalle = Cabecera & {
  version: number;
  ot: OtDeFactura;
  items: Array<ItemOt & { monto: number }>;
  creadoPor: { id: string; username: string };
  actualizadoPor: { id: string; username: string } | null;
  createdAt: string;
  updatedAt: string;
};

export type FacturaInput = {
  numero: string;
  fecha: string;
  moneda: Moneda;
  tipoCambio: number | null;
  numeroServicio?: string;
  numeroCotizacion?: string;
  facturado: boolean;
  pagado: boolean;
  detraccionPagada: boolean;
  items: Array<{ otEquipoId?: string; otPersonaId?: string; monto: number }>;
};

const formatos: Record<Moneda, Intl.NumberFormat> = {
  PEN: new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }),
  USD: new Intl.NumberFormat("es-PE", { style: "currency", currency: "USD" }),
};

/** "S/ 1,180.00" o "US$ 236.00". */
export const formatMonto = (monto: number, moneda: Moneda) => formatos[moneda].format(monto);

/**
 * El mismo cálculo que el servidor (`calcularTotales`), en céntimos: subtotal = suma del detalle,
 * IGV, total y detracción si el total en soles supera el umbral. Solo para mostrar; el servidor manda.
 */
export function calcularTotales(montos: number[], moneda: Moneda, tipoCambio: number | null, p: ParametrosFacturacion) {
  const subtotal = montos.reduce((suma, m) => suma + Math.round((Number.isFinite(m) ? m : 0) * 100), 0);
  const igv = Math.round((subtotal * p.igvPorcentaje) / 100);
  const total = subtotal + igv;
  const totalSoles = moneda === "USD" ? (tipoCambio && tipoCambio > 0 ? Math.round(total * tipoCambio) : null) : total;
  const aplicaDetraccion = totalSoles !== null && totalSoles > p.umbralDetraccionSoles * 100;
  return {
    subtotal: subtotal / 100,
    igv: igv / 100,
    total: total / 100,
    totalSoles: totalSoles === null ? null : totalSoles / 100,
    aplicaDetraccion,
    montoDetraccion: aplicaDetraccion ? Math.round(((totalSoles as number) * p.detraccionPorcentaje) / 100) / 100 : null,
  };
}

/** Texto corto de un ítem: placa y servicio, o nombre y DNI. */
export function textoItem(item: ItemOt) {
  return item.tipo === "equipos" ? `${item.placa} · ${item.tipoServicio}` : `${item.nombre} · DNI ${item.dni}`;
}
