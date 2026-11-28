import { formatFecha } from "@/app/lib/ot";
import { type EstadoReclamacion, type Plazo, textoPlazo } from "@/app/lib/reclamaciones";

const badge = "inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset";

/** Estado de atención y, si está pendiente, el plazo de 15 días (en rojo si venció, en ámbar si quedan 3 días o menos). */
export default function EstadoAtencion({
  reclamacion,
  conPlazo = true,
}: {
  reclamacion: Plazo & { estado: EstadoReclamacion };
  conPlazo?: boolean;
}) {
  const r = reclamacion;
  if (r.estado === "Respondido") {
    return (
      <span
        className={`${badge} bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20`}
      >
        Respondido
      </span>
    );
  }

  const urgente = !r.vencido && (r.diasRestantes ?? 99) <= 3;
  const estiloPlazo = r.vencido
    ? "text-red-700 dark:text-red-300"
    : urgente
      ? "text-amber-700 dark:text-amber-300"
      : "text-zinc-500 dark:text-zinc-400";
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1">
      <span
        className={`${badge} ${
          r.vencido
            ? "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-950/50 dark:text-red-300 dark:ring-red-400/20"
            : "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-200 dark:ring-amber-400/20"
        }`}
      >
        {r.vencido ? "Vencido" : "Pendiente"}
      </span>
      {conPlazo && (
        <span className={`text-xs ${estiloPlazo}`} title={`Plazo de respuesta: hasta el ${formatFecha(r.venceEl)}`}>
          {textoPlazo(r)}
        </span>
      )}
    </span>
  );
}
