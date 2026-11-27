import { ESTADO_LABELS, type EstadoOt } from "@/app/lib/ot";

export default function EstadoBadge({ estado }: { estado: EstadoOt }) {
  const styles =
    estado === "abierta"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
      : "bg-zinc-100 text-zinc-600 ring-zinc-500/20 dark:bg-white/[.06] dark:text-zinc-300 dark:ring-white/10";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles}`}>
      {ESTADO_LABELS[estado]}
    </span>
  );
}
