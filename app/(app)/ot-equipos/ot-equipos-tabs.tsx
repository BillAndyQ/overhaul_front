import Link from "next/link";

const TABS = [
  { id: "ordenes", href: "/ot-equipos", label: "Órdenes" },
  { id: "equipos", href: "/ot-equipos/equipos", label: "Equipos" },
] as const;

/** Pestañas del módulo OT Equipos: lista de órdenes o búsqueda de equipos (RF-13). */
export default function OtEquiposTabs({ activo }: { activo: (typeof TABS)[number]["id"] }) {
  return (
    <nav aria-label="Vistas de OT Equipos" className="flex gap-1 border-b border-black/[.08] dark:border-white/[.12]">
      {TABS.map((tab) => {
        const actual = tab.id === activo;
        return (
          <Link
            key={tab.id}
            href={tab.href}
            aria-current={actual ? "page" : undefined}
            className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
              actual
                ? "border-[#0b2a5b] text-[#0b2a5b] dark:border-blue-300 dark:text-blue-200"
                : "border-transparent text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
