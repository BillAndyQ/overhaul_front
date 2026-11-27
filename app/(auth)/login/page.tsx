import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import ThemeToggle from "@/app/components/theme-toggle";
import LoginForm from "./login-form";

export const metadata: Metadata = {
  title: "Iniciar sesión",
};

export default function LoginPage() {
  return (
    <div className="relative flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 font-sans transition-colors dark:bg-black">
      <ThemeToggle className="absolute right-4 top-4" />
      <main className="w-full max-w-sm rounded-2xl border border-black/[.08] bg-white p-8 shadow-sm dark:border-white/[.145] dark:bg-zinc-950">
        <div className="mb-8 text-center">
          {/* Logo sobre fondo blanco: el JPEG no tiene transparencia (en modo oscuro se ve como una placa) */}
          <div className="mx-auto w-56 rounded-xl bg-white px-3 py-2.5 dark:ring-1 dark:ring-white/[.1]">
            <Image
              src="/logo_app.jpeg"
              alt="OVERSITE by Overhaul Mining"
              width={1600}
              height={628}
              priority
              sizes="200px"
              className="h-auto w-full"
            />
          </div>
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-black dark:text-zinc-50">
            Iniciar sesión
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Ingrese sus credenciales para continuar
          </p>
        </div>

        {/* LoginForm lee los parámetros de la URL, por eso va dentro de Suspense */}
        <Suspense>
          <LoginForm />
        </Suspense>

        <p className="mt-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
          ¿Problemas para ingresar? Contacte al administrador del sistema.
        </p>
      </main>
    </div>
  );
}
