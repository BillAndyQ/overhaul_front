import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import AccesoSeguimiento from "@/app/components/acceso-seguimiento";
import { ResumenOtEquipos, ResumenOtPersonas } from "@/app/components/resumen-ot";
import Icon from "@/app/components/svg-icon";
import { getCurrentUser, getPermissions } from "@/app/lib/dal";
import { can, ROLE_LABELS } from "@/app/lib/definitions";
import { NAV_ITEMS } from "@/app/lib/navigation";

export const metadata: Metadata = {
  title: "Panel",
};

export default function PanelPage() {
  return (
    <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
      <Panel />
    </Suspense>
  );
}

async function Panel() {
  const [user, permisos] = await Promise.all([getCurrentUser(), getPermissions()]);
  const modules = NAV_ITEMS.filter((item) => item.modulo !== "panel" && can(permisos, item.modulo, "ver"));
  const verEquipos = can(permisos, "ot_equipo", "ver");
  const verPersonas = can(permisos, "ot_persona", "ver");
  const verSeguimiento = can(permisos, "seguimiento_factura", "ver");

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
          Bienvenido, {user.username}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Ingresó como <span className="font-medium">{ROLE_LABELS[user.role]}</span>.
        </p>
      </section>

      {/* Acceso directo a la vista que más usa el dueño (solo con permiso) */}
      {verSeguimiento && (
        <Suspense fallback={<div className="h-24 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />}>
          <AccesoSeguimiento />
        </Suspense>
      )}

      {/* RF-06: tablas resumen de las OT, solo de los tipos que el rol puede ver */}
      {(verEquipos || verPersonas) && (
        <div className="grid gap-4 2xl:grid-cols-2">
          {verEquipos && (
            <Suspense fallback={<CargandoTabla />}>
              <ResumenOtEquipos subtitulo="Las más recientes" />
            </Suspense>
          )}
          {verPersonas && (
            <Suspense fallback={<CargandoTabla />}>
              <ResumenOtPersonas subtitulo="Las más recientes" />
            </Suspense>
          )}
        </div>
      )}

      <section aria-labelledby="modulos">
        <h2 id="modulos" className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-200">
          Sus módulos
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modules.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                className="flex h-full items-start gap-3 rounded-2xl border border-black/[.08] bg-white p-4 transition-colors hover:border-black/[.2] dark:border-white/[.145] dark:bg-zinc-950 dark:hover:border-white/[.3]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0b2a5b]/[.08] text-[#0b2a5b] dark:bg-[#1e4fa3]/[.25] dark:text-blue-200">
                  <Icon name={item.icon} />
                </span>
                <span>
                  <span className="block text-sm font-medium text-black dark:text-zinc-50">{item.label}</span>
                  <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">{item.description}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function CargandoTabla() {
  return <div className="h-64 animate-pulse rounded-2xl bg-black/[.04] dark:bg-white/[.06]" />;
}
