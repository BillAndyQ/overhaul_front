"use client";

import { useEffect, useId, useRef, useState } from "react";

export type PuntoMes = { mes: string; facturado: number; cobrado: number };

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const soles = new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" });
const compacto = new Intl.NumberFormat("es-PE", { notation: "compact", maximumFractionDigits: 1 });

/** "2026-11" -> "nov 26" */
const mesCorto = (mes: string) => `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(2, 4)}`;
/** "2026-11" -> "noviembre 2026" */
const mesLargo = (mes: string) => `${MESES_LARGOS[Number(mes.slice(5, 7)) - 1]} ${mes.slice(0, 4)}`;
/** Eje Y: completo bajo 10 000 (S/ 2,000), compacto desde ahí (S/ 20 mil). */
const etiquetaY = (v: number, tope: number) =>
  tope >= 10_000 ? `S/ ${compacto.format(v)}` : `S/ ${new Intl.NumberFormat("es-PE").format(v)}`;

/** Marcas "redondas" del eje Y (1, 2, 5 × 10^k), de 0 al tope. */
function marcasY(maximo: number) {
  const objetivo = Math.max(1, maximo) / 4;
  const potencia = 10 ** Math.floor(Math.log10(objetivo));
  const paso = [1, 2, 5, 10].map((f) => f * potencia).find((p) => p >= objetivo) ?? potencia * 10;
  const tope = Math.max(paso, Math.ceil(maximo / paso) * paso);
  const marcas: number[] = [];
  for (let v = 0; v <= tope + paso / 2; v += paso) marcas.push(v);
  return { marcas, tope };
}

/**
 * Índices de los meses rotulados en el eje X: todos si caben (~48px cada uno); si no, uno de cada
 * `paso`, contados desde el último para que el mes más reciente siempre tenga rótulo.
 */
function marcasX(n: number, banda: number) {
  const paso = Math.max(1, Math.ceil(48 / Math.max(1, banda)));
  return Array.from({ length: n }, (_, i) => i).filter((i) => (n - 1 - i) % paso === 0);
}

/** Rectángulo con solo las esquinas de arriba redondeadas (la base queda recta). */
function columna(x: number, y: number, ancho: number, alto: number, radio: number) {
  if (alto <= 0) return "";
  const r = Math.min(radio, ancho / 2, alto);
  return `M${x},${y + alto}V${y + r}Q${x},${y} ${x + r},${y}H${x + ancho - r}Q${x + ancho},${y} ${x + ancho},${y + r}V${y + alto}Z`;
}

// Colores de la paleta categórica validada (los mismos de la tarjeta "Cobranza")
const COBRADO = { fill: "fill-[#2a78d6] dark:fill-[#3987e5]", bg: "bg-[#2a78d6] dark:bg-[#3987e5]" };
const POR_COBRAR = { fill: "fill-[#eb6834] dark:fill-[#d95926]", bg: "bg-[#eb6834] dark:bg-[#d95926]" };

const ALTO_GRAFICO = 200;
const BANDA_EJE_X = 28;
const MARGEN = { arriba: 20, izquierda: 64, derecha: 8 };
const ANCHO_MAX_COLUMNA = 24;
const SEPARACION = 2;
const RADIO = 4;

/**
 * RF-DF-05: columnas apiladas por mes (guía dataviz). Abajo lo cobrado y encima lo por cobrar, así la
 * altura total es lo facturado. Columnas de hasta 24px, 2px de separación entre partes, esquinas de
 * arriba redondeadas. Leyenda, detalle al pasar el puntero o con las flechas, y vista de tabla.
 */
export default function GraficoColumnasMes({ puntos, descripcion }: { puntos: PuntoMes[]; descripcion: string }) {
  const contenedor = useRef<HTMLDivElement>(null);
  const [ancho, setAncho] = useState(0);
  const [activo, setActivo] = useState<number | null>(null);
  const idTabla = useId();

  useEffect(() => {
    const el = contenedor.current;
    if (!el) return;
    const observador = new ResizeObserver(([entrada]) => setAncho(Math.floor(entrada.contentRect.width)));
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  const n = puntos.length;
  const { marcas, tope } = marcasY(Math.max(0, ...puntos.map((p) => p.facturado)));
  const anchoPlot = Math.max(0, ancho - MARGEN.izquierda - MARGEN.derecha);
  const banda = n ? anchoPlot / n : 0;
  const anchoColumna = Math.max(2, Math.min(ANCHO_MAX_COLUMNA, banda * 0.6));
  const centro = (i: number) => MARGEN.izquierda + banda * i + banda / 2;
  const alto = (v: number) => (v / tope) * ALTO_GRAFICO;
  const base = MARGEN.arriba + ALTO_GRAFICO;

  function onKeyDown(e: React.KeyboardEvent) {
    if (n === 0) return;
    const actual = activo ?? n - 1;
    const siguiente: Record<string, number> = {
      ArrowLeft: Math.max(0, actual - 1),
      ArrowRight: Math.min(n - 1, actual + 1),
      Home: 0,
      End: n - 1,
    };
    if (e.key in siguiente) {
      e.preventDefault();
      setActivo(siguiente[e.key]);
    } else if (e.key === "Escape") {
      setActivo(null);
    }
  }

  const punto = activo !== null ? puntos[activo] : null;
  const detalleIzquierda = activo !== null && centro(activo) > ancho - 190;
  const ultimo = n ? puntos[n - 1] : null;

  return (
    <div className="flex flex-col gap-2">
      {/* Leyenda: dos series, siempre visible (el color nunca es la única pista) */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400">
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${COBRADO.bg}`} />
          Cobrado
        </li>
        <li className="flex items-center gap-1.5">
          <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-sm ${POR_COBRAR.bg}`} />
          Por cobrar
        </li>
        <li className="text-zinc-500 dark:text-zinc-500">Altura total = facturado</li>
      </ul>

      <div ref={contenedor} className="relative w-full" style={{ height: MARGEN.arriba + ALTO_GRAFICO + BANDA_EJE_X }}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={MARGEN.arriba + ALTO_GRAFICO + BANDA_EJE_X}
            role="img"
            aria-label={`${descripcion}. Use las flechas izquierda y derecha para recorrer los meses.`}
            aria-describedby={idTabla}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onFocus={() => setActivo((a) => a ?? n - 1)}
            onBlur={() => setActivo(null)}
            onPointerLeave={() => setActivo(null)}
            className="block touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#0b2a5b]/40 dark:focus-visible:ring-blue-300/40"
          >
            {/* Cuadrícula y eje Y: líneas finas, sólidas, recesivas */}
            {marcas.map((v) => (
              <g key={v}>
                <line
                  x1={MARGEN.izquierda}
                  x2={ancho - MARGEN.derecha}
                  y1={base - alto(v)}
                  y2={base - alto(v)}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text
                  x={MARGEN.izquierda - 8}
                  y={base - alto(v)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                >
                  {etiquetaY(v, tope)}
                </text>
              </g>
            ))}

            {/* Eje X: meses repartidos */}
            {marcasX(n, banda).map((i) => (
              <text
                key={puntos[i].mes}
                x={centro(i)}
                y={base + 18}
                textAnchor="middle"
                className="fill-zinc-500 text-[11px] dark:fill-zinc-400"
              >
                {mesCorto(puntos[i].mes)}
              </text>
            ))}

            {puntos.map((p, i) => {
              const x = centro(i) - anchoColumna / 2;
              const hCobrado = alto(p.cobrado);
              const hTotal = alto(p.facturado);
              const hayPorCobrar = p.facturado - p.cobrado > 0;
              // Lo por cobrar va encima, separado 2px de lo cobrado; la parte de arriba lleva el redondeo
              const yPorCobrar = base - hTotal;
              const altoPorCobrar = hTotal - hCobrado - (hCobrado > 0 ? SEPARACION : 0);
              return (
                <g key={p.mes} opacity={activo === null || activo === i ? 1 : 0.45}>
                  {hCobrado > 0 &&
                    (hayPorCobrar ? (
                      <rect x={x} y={base - hCobrado} width={anchoColumna} height={hCobrado} className={COBRADO.fill} />
                    ) : (
                      <path d={columna(x, base - hCobrado, anchoColumna, hCobrado, RADIO)} className={COBRADO.fill} />
                    ))}
                  {hayPorCobrar && altoPorCobrar > 0 && (
                    <path d={columna(x, yPorCobrar, anchoColumna, altoPorCobrar, RADIO)} className={POR_COBRAR.fill} />
                  )}
                  {/* Zona sensible: toda la banda del mes, más grande que la columna */}
                  <rect
                    x={MARGEN.izquierda + banda * i}
                    y={MARGEN.arriba}
                    width={banda}
                    height={ALTO_GRAFICO}
                    fill="transparent"
                    onPointerEnter={() => setActivo(i)}
                    onPointerMove={() => setActivo(i)}
                  />
                </g>
              );
            })}

            {/* Solo el último mes lleva su cifra, sobre la columna */}
            {ultimo && ultimo.facturado > 0 && activo === null && (
              <text
                x={centro(n - 1)}
                y={base - alto(ultimo.facturado) - 6}
                textAnchor={n > 1 && centro(n - 1) > ancho - 40 ? "end" : "middle"}
                className="fill-zinc-900 text-[11px] font-semibold tabular-nums dark:fill-zinc-100"
              >
                {soles.format(ultimo.facturado)}
              </text>
            )}
          </svg>
        )}

        {/* Detalle del mes */}
        {punto && activo !== null && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-0 min-w-44 rounded-lg border border-black/[.08] bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-white/[.12] dark:bg-zinc-900"
            style={detalleIzquierda ? { right: ancho - centro(activo) + 16 } : { left: centro(activo) + 16 }}
          >
            <p className="font-medium capitalize text-zinc-900 dark:text-zinc-50">{mesLargo(punto.mes)}</p>
            <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 tabular-nums">
              <dt className="text-zinc-500 dark:text-zinc-400">Facturado</dt>
              <dd className="text-right font-semibold text-zinc-900 dark:text-zinc-50">{soles.format(punto.facturado)}</dd>
              <dt className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span aria-hidden="true" className={`h-2 w-2 rounded-sm ${COBRADO.bg}`} />
                Cobrado
              </dt>
              <dd className="text-right text-zinc-900 dark:text-zinc-100">{soles.format(punto.cobrado)}</dd>
              <dt className="flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                <span aria-hidden="true" className={`h-2 w-2 rounded-sm ${POR_COBRAR.bg}`} />
                Por cobrar
              </dt>
              <dd className="text-right text-zinc-900 dark:text-zinc-100">{soles.format(punto.facturado - punto.cobrado)}</dd>
            </dl>
          </div>
        )}
      </div>

      {/* Vista de tabla: todos los valores sin depender del puntero */}
      <details className="text-sm">
        <summary className="cursor-pointer select-none text-xs font-medium text-[#0b2a5b] hover:underline dark:text-blue-300">
          Ver tabla
        </summary>
        <div className="relative mt-2 max-h-56 overflow-y-auto rounded-lg border border-black/[.06] dark:border-white/[.08]">
          <table id={idTabla} className="min-w-full text-xs">
            <caption className="sr-only">{descripcion}</caption>
            <thead className="sticky top-0 bg-zinc-50 dark:bg-zinc-900">
              <tr>
                {["Mes", "Facturado", "Cobrado", "Por cobrar"].map((t, i) => (
                  <th
                    key={t}
                    scope="col"
                    className={`px-3 py-1.5 font-medium text-zinc-600 dark:text-zinc-400 ${i ? "text-right" : "text-left"}`}
                  >
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.04] dark:divide-white/[.06]">
              {puntos.map((p) => (
                <tr key={p.mes}>
                  <td className="px-3 py-1 capitalize text-zinc-700 dark:text-zinc-300">{mesLargo(p.mes)}</td>
                  <td className="px-3 py-1 text-right tabular-nums text-zinc-900 dark:text-zinc-100">{soles.format(p.facturado)}</td>
                  <td className="px-3 py-1 text-right tabular-nums text-zinc-900 dark:text-zinc-100">{soles.format(p.cobrado)}</td>
                  <td className="px-3 py-1 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                    {soles.format(p.facturado - p.cobrado)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
