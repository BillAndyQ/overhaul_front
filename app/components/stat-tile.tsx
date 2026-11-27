import Link from "next/link";
import { cardClass } from "@/app/components/ui";

const numero = new Intl.NumberFormat("es-PE");

/**
 * Tarjeta de indicador (dashboard): etiqueta, valor y una nota opcional.
 * El valor va en el color de texto, nunca en un color de serie.
 */
export default function StatTile({
  label,
  value,
  nota,
  enlace,
}: {
  label: string;
  /** Un número se formatea (es-PE); un texto (p. ej. un monto ya formateado) se muestra tal cual. */
  value: number | string;
  /** Aclaración breve debajo del valor (p. ej. el periodo). */
  nota?: string;
  enlace?: { href: string; texto: string };
}) {
  return (
    <section aria-label={label} className={`${cardClass} flex flex-col gap-1 p-5`}>
      <h2 className="text-sm font-medium text-zinc-600 dark:text-zinc-400">{label}</h2>
      {/* Cifras proporcionales: en un número grande suelto, tabular-nums lo hace ver desparejo */}
      <p className="text-3xl font-semibold tracking-tight text-black dark:text-zinc-50">
        {typeof value === "number" ? numero.format(value) : value}
      </p>
      {nota && <p className="text-xs text-zinc-500 dark:text-zinc-400">{nota}</p>}
      {enlace && (
        <Link
          href={enlace.href}
          className="mt-2 self-start text-sm font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
        >
          {enlace.texto}
        </Link>
      )}
    </section>
  );
}
