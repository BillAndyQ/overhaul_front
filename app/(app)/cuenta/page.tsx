import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/app/lib/dal";
import { ROLE_LABELS } from "@/app/lib/definitions";
import CambiarPasswordForm from "./cambiar-password-form";

export const metadata: Metadata = {
  title: "Mi cuenta",
};

/** RF-36: datos de la cuenta y cambio de la propia contraseña (cualquier usuario con sesión). */
export default function CuentaPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">Mi cuenta</h1>
        {/* La sesión se lee de la cookie: va dentro de Suspense (cacheComponents) */}
        <Suspense fallback={<div className="mt-1 h-5 w-48 animate-pulse rounded bg-black/[.06] dark:bg-white/[.08]" />}>
          <DatosCuenta />
        </Suspense>
      </div>
      <CambiarPasswordForm />
    </div>
  );
}

async function DatosCuenta() {
  const user = await getCurrentUser();
  return (
    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
      {user.username} · {ROLE_LABELS[user.role]}
    </p>
  );
}
