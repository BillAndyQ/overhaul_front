import { cardClass } from "@/app/components/ui";

const numero = new Intl.NumberFormat("es-PE");
const porcentaje = new Intl.NumberFormat("es-PE", { style: "percent", maximumFractionDigits: 1 });

/**
 * Colores de la paleta categórica validada (guía dataviz), en orden fijo: azul, naranja, verde agua.
 * Validados juntos sobre la tarjeta clara (#ffffff) y oscura (zinc-950). El verde agua claro queda
 * bajo 3:1 de contraste: por eso cada parte lleva siempre su nombre y cifras en la lista.
 */
export const COLORES_PARTES = [
  "bg-[#2a78d6] dark:bg-[#3987e5]",
  "bg-[#eb6834] dark:bg-[#d95926]",
  "bg-[#1baf7a] dark:bg-[#199e70]",
] as const;

export type Parte = {
  clave: string;
  nombre: string;
  valor: number;
  /** Texto breve bajo el nombre (p. ej. "2 facturas"). */
  detalle?: string;
};

/**
 * Tarjeta con un total dividido en partes (≤ 3): barra segmentada delgada (sin texto) y, debajo,
 * una fila por parte con su color, nombre, cantidad y porcentaje del total.
 */
export default function PartesTile({
  label,
  partes,
  nota,
  formato = (valor) => numero.format(valor),
  resumen,
  className = "",
}: {
  label: string;
  partes: Parte[];
  nota?: string;
  /** Cómo mostrar cada valor (por defecto, un número; p. ej. un monto en soles). */
  formato?: (valor: number) => string;
  /** Cifra destacada bajo el título (p. ej. el total). */
  resumen?: string;
  /** Clases extra (p. ej. el ancho en la grilla). */
  className?: string;
}) {
  const total = partes.reduce((suma, p) => suma + p.valor, 0);
  const pct = (valor: number) => porcentaje.format(total ? valor / total : 0);

  return (
    <section aria-label={label} className={`${cardClass} flex flex-col gap-3 p-5 ${className}`}>
      <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</h2>
      {resumen && <p className="-mt-2 text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">{resumen}</p>}

      {/* Barra: la información está en la lista, así que el lector de pantalla la omite */}
      <div aria-hidden="true" className="flex h-2 gap-[2px] overflow-hidden rounded-full">
        {total === 0 ? (
          <div className="flex-1 bg-zinc-100 dark:bg-white/[.08]" />
        ) : (
          partes.map((p, i) =>
            // Una parte en cero no dibuja nada
            p.valor > 0 ? (
              <div
                key={p.clave}
                title={`${p.nombre}: ${formato(p.valor)} (${pct(p.valor)})`}
                className={COLORES_PARTES[i % COLORES_PARTES.length]}
                style={{ flexGrow: p.valor, flexBasis: 0 }}
              />
            ) : null,
          )
        )}
      </div>

      <dl className="flex flex-col gap-2">
        {partes.map((p, i) => (
          <div key={p.clave} className="flex items-center gap-2 text-sm">
            <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-sm ${COLORES_PARTES[i % COLORES_PARTES.length]}`} />
            <dt className="flex-1 text-zinc-700 dark:text-zinc-300">
              {p.nombre}
              {p.detalle && <span className="block text-xs text-zinc-500 dark:text-zinc-400">{p.detalle}</span>}
            </dt>
            <dd className="font-semibold tabular-nums text-black dark:text-zinc-50">{formato(p.valor)}</dd>
            <dd className="w-14 text-right tabular-nums text-zinc-500 dark:text-zinc-400">{pct(p.valor)}</dd>
          </div>
        ))}
      </dl>

      {nota && <p className="text-xs text-zinc-500 dark:text-zinc-400">{nota}</p>}
    </section>
  );
}
