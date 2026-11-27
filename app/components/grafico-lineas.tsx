"use client";

import { useEffect, useId, useRef, useState } from "react";

export type PuntoSerie = { fecha: string; cantidad: number };

const numero = new Intl.NumberFormat("es-PE");
const DIAS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** "2026-11-27" -> "27/11" (o "27/11/26" si la serie cruza años). */
function fechaCorta(fecha: string, conAnio: boolean) {
  const [a, m, d] = fecha.split("-");
  return conAnio ? `${d}/${m}/${a.slice(2)}` : `${d}/${m}`;
}

/** "2026-11-27" -> "vie 27/11/2026" (sin pasar por la zona horaria del navegador). */
function fechaLarga(fecha: string) {
  const [a, m, d] = fecha.split("-");
  const dia = new Date(Date.UTC(Number(a), Number(m) - 1, Number(d))).getUTCDay();
  return `${DIAS[dia]} ${d}/${m}/${a}`;
}

/** Marcas del eje Y en enteros "redondos" (1, 2, 5, 10, 20, 50…), de 0 al tope. */
function marcasY(maximo: number) {
  const objetivo = Math.max(1, maximo) / 4;
  const potencia = 10 ** Math.floor(Math.log10(objetivo));
  const paso = Math.max(1, [1, 2, 5, 10].map((f) => f * potencia).find((p) => p >= objetivo) ?? potencia * 10);
  const tope = Math.max(paso, Math.ceil(maximo / paso) * paso);
  const marcas: number[] = [];
  for (let v = 0; v <= tope; v += paso) marcas.push(v);
  return { marcas, tope };
}

/** Índices de las fechas del eje X: unas pocas, repartidas, siempre la primera y la última. */
function marcasX(n: number, ancho: number) {
  const cuantas = Math.max(2, Math.min(n, Math.floor(ancho / 72)));
  if (n <= cuantas) return Array.from({ length: n }, (_, i) => i);
  return Array.from({ length: cuantas }, (_, k) => Math.round((k * (n - 1)) / (cuantas - 1)));
}

const ALTO_GRAFICO = 180;
const BANDA_EJE_X = 28;
const MARGEN = { arriba: 12, izquierda: 36, derecha: 28 };

/**
 * Gráfico de líneas de una sola serie (guía dataviz): línea de 2px con un relleno suave,
 * cuadrícula en líneas finas, el último valor etiquetado y una línea vertical que sigue
 * al puntero o al teclado y muestra el día y la cantidad. Una sola serie: sin leyenda.
 * Debajo, una tabla con todos los valores (los datos nunca dependen del puntero).
 */
export default function GraficoLineas({
  puntos,
  descripcion,
  unidad = "órdenes",
}: {
  puntos: PuntoSerie[];
  /** Resumen para lectores de pantalla. */
  descripcion: string;
  unidad?: string;
}) {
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
  const maximo = Math.max(0, ...puntos.map((p) => p.cantidad));
  const { marcas, tope } = marcasY(maximo);
  const conAnio = n > 0 && puntos[0].fecha.slice(0, 4) !== puntos[n - 1].fecha.slice(0, 4);

  const anchoPlot = Math.max(0, ancho - MARGEN.izquierda - MARGEN.derecha);
  const x = (i: number) => MARGEN.izquierda + (n <= 1 ? anchoPlot / 2 : (i * anchoPlot) / (n - 1));
  const y = (v: number) => MARGEN.arriba + ALTO_GRAFICO - (v / tope) * ALTO_GRAFICO;
  const base = y(0);

  const linea = puntos.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.cantidad).toFixed(1)}`).join("");
  const area = n > 1 ? `${linea}L${x(n - 1).toFixed(1)},${base}L${x(0).toFixed(1)},${base}Z` : "";

  function indiceCercano(clientX: number) {
    const svg = contenedor.current?.querySelector("svg");
    if (!svg || n === 0) return null;
    const relativo = clientX - svg.getBoundingClientRect().left - MARGEN.izquierda;
    return n <= 1 ? 0 : Math.min(n - 1, Math.max(0, Math.round((relativo / anchoPlot) * (n - 1))));
  }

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

  const ultimo = n > 0 ? puntos[n - 1] : null;
  const punto = activo !== null ? puntos[activo] : null;
  // El cuadro de detalle se pone a la izquierda de la línea si no cabe a la derecha
  const detalleIzquierda = activo !== null && x(activo) > ancho - 150;

  return (
    <div className="flex flex-col gap-2">
      <div ref={contenedor} className="relative w-full" style={{ height: MARGEN.arriba + ALTO_GRAFICO + BANDA_EJE_X }}>
        {ancho > 0 && (
          <svg
            width={ancho}
            height={MARGEN.arriba + ALTO_GRAFICO + BANDA_EJE_X}
            role="img"
            aria-label={`${descripcion}. Use las flechas izquierda y derecha para recorrer los días.`}
            aria-describedby={idTabla}
            tabIndex={0}
            onKeyDown={onKeyDown}
            onFocus={() => setActivo((a) => a ?? n - 1)}
            onBlur={() => setActivo(null)}
            onPointerMove={(e) => setActivo(indiceCercano(e.clientX))}
            onPointerLeave={() => setActivo(null)}
            className="block touch-none rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-[#0b2a5b]/40 dark:focus-visible:ring-blue-300/40"
          >
            {/* Cuadrícula y eje Y: líneas finas, sólidas, un tono sobre la superficie */}
            {marcas.map((v) => (
              <g key={v}>
                <line
                  x1={MARGEN.izquierda}
                  x2={ancho - MARGEN.derecha}
                  y1={y(v)}
                  y2={y(v)}
                  className="stroke-zinc-200 dark:stroke-zinc-800"
                  strokeWidth={1}
                  shapeRendering="crispEdges"
                />
                <text
                  x={MARGEN.izquierda - 8}
                  y={y(v)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
                >
                  {numero.format(v)}
                </text>
              </g>
            ))}

            {/* Eje X: algunas fechas repartidas */}
            {marcasX(n, anchoPlot).map((i) => (
              <text
                key={i}
                x={x(i)}
                y={base + 18}
                textAnchor={n > 1 && i === 0 ? "start" : n > 1 && i === n - 1 ? "end" : "middle"}
                className="fill-zinc-500 text-[11px] tabular-nums dark:fill-zinc-400"
              >
                {fechaCorta(puntos[i].fecha, conAnio)}
              </text>
            ))}

            {/* Serie: relleno suave + línea de 2px */}
            {area && <path d={area} className="fill-[#2a78d6]/10 dark:fill-[#3987e5]/15" />}
            {n > 1 && (
              <path
                d={linea}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className="stroke-[#2a78d6] dark:stroke-[#3987e5]"
              />
            )}

            {/* Último valor: punto con anillo del color de la superficie y su cifra */}
            {ultimo && (
              <g>
                <circle
                  cx={x(n - 1)}
                  cy={y(ultimo.cantidad)}
                  r={4}
                  strokeWidth={2}
                  className="fill-[#2a78d6] stroke-white dark:fill-[#3987e5] dark:stroke-zinc-950"
                />
                <text
                  x={x(n - 1) + 8}
                  y={y(ultimo.cantidad)}
                  dominantBaseline="middle"
                  className="fill-zinc-900 text-[11px] font-semibold dark:fill-zinc-100"
                >
                  {numero.format(ultimo.cantidad)}
                </text>
              </g>
            )}

            {/* Línea vertical que sigue al puntero / teclado */}
            {punto && activo !== null && (
              <g pointerEvents="none">
                <line
                  x1={x(activo)}
                  x2={x(activo)}
                  y1={MARGEN.arriba}
                  y2={base}
                  strokeWidth={1}
                  className="stroke-zinc-400 dark:stroke-zinc-500"
                  shapeRendering="crispEdges"
                />
                <circle
                  cx={x(activo)}
                  cy={y(punto.cantidad)}
                  r={4}
                  strokeWidth={2}
                  className="fill-[#2a78d6] stroke-white dark:fill-[#3987e5] dark:stroke-zinc-950"
                />
              </g>
            )}
          </svg>
        )}

        {/* Detalle del día: primero la cifra, luego la fecha */}
        {punto && activo !== null && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute top-1 rounded-lg border border-black/[.08] bg-white px-2.5 py-1.5 text-xs shadow-sm dark:border-white/[.12] dark:bg-zinc-900"
            style={
              detalleIzquierda
                ? { right: ancho - x(activo) + 8 }
                : { left: x(activo) + 8 }
            }
          >
            <p className="flex items-center gap-1.5">
              <span aria-hidden="true" className="inline-block h-0.5 w-3 rounded bg-[#2a78d6] dark:bg-[#3987e5]" />
              <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                {numero.format(punto.cantidad)} {unidad}
              </span>
            </p>
            <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">{fechaLarga(punto.fecha)}</p>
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
                <th scope="col" className="px-3 py-1.5 text-left font-medium text-zinc-600 dark:text-zinc-400">
                  Fecha
                </th>
                <th scope="col" className="px-3 py-1.5 text-right font-medium text-zinc-600 dark:text-zinc-400">
                  {unidad.charAt(0).toUpperCase() + unidad.slice(1)}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[.04] dark:divide-white/[.06]">
              {puntos.map((p) => (
                <tr key={p.fecha}>
                  <td className="px-3 py-1 text-zinc-700 dark:text-zinc-300">{fechaLarga(p.fecha)}</td>
                  <td className="px-3 py-1 text-right tabular-nums text-zinc-900 dark:text-zinc-100">
                    {numero.format(p.cantidad)}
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
