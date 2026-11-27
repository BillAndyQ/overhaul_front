/** Aprobó: Sí (verde) / No (ámbar). */
export default function AproboBadge({ aprobo }: { aprobo: boolean | null }) {
  if (aprobo === null) return <span className="text-zinc-400">—</span>;
  const styles = aprobo
    ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-400/20"
    : "bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-400/20";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles}`}>
      {aprobo ? "Sí" : "No"}
    </span>
  );
}
