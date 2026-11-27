"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { actualizarUsuario, crearUsuario, restablecerPassword } from "@/app/actions/usuarios";
import { Field } from "@/app/components/form-fields";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/app/components/ui";
import { ROLE_LABELS, ROLES_ASIGNABLES, type RolAsignable, type UsuarioGestion } from "@/app/lib/definitions";

type Modo = "nuevo" | "editar" | "password";

const botonFila =
  "rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#0b2a5b] hover:bg-black/[.05] dark:text-blue-300 dark:hover:bg-white/[.08]";

/** RF-36: botón "Nuevo usuario". */
export function NuevoUsuario() {
  const [abierto, setAbierto] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className={primaryButtonClass}>
        <span aria-hidden="true" className="text-base leading-none">
          +
        </span>
        Nuevo usuario
      </button>
      {abierto && <UsuarioModal modo="nuevo" onCerrar={() => setAbierto(false)} />}
    </>
  );
}

/** RF-36: acciones de una fila: editar y restablecer contraseña. */
export function AccionesUsuario({ usuario }: { usuario: UsuarioGestion }) {
  const [modo, setModo] = useState<Modo | null>(null);
  return (
    <div className="flex justify-end gap-1">
      <button type="button" onClick={() => setModo("editar")} className={botonFila}>
        Editar<span className="sr-only"> {usuario.username}</span>
      </button>
      <button type="button" onClick={() => setModo("password")} className={botonFila}>
        Restablecer contraseña<span className="sr-only"> de {usuario.username}</span>
      </button>
      {modo && <UsuarioModal modo={modo} usuario={usuario} onCerrar={() => setModo(null)} />}
    </div>
  );
}

const TITULOS: Record<Modo, string> = {
  nuevo: "Nuevo usuario",
  editar: "Editar usuario",
  password: "Restablecer contraseña",
};

function UsuarioModal({ modo, usuario, onCerrar }: { modo: Modo; usuario?: UsuarioGestion; onCerrar: () => void }) {
  const router = useRouter();
  const [username, setUsername] = useState(usuario?.username ?? "");
  const [role, setRole] = useState<RolAsignable | "">(usuario?.role ?? "");
  const [activo, setActivo] = useState(usuario?.activo ?? true);
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errores, setErrores] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const pidePassword = modo !== "editar";

  function validar() {
    const encontrados: string[] = [];
    if (modo !== "password") {
      if (username.trim().length < 3) encontrados.push("El usuario debe tener al menos 3 caracteres");
      if (!role) encontrados.push("Seleccione el rol");
    }
    if (pidePassword) {
      if (password.length < 8) encontrados.push("La contraseña debe tener al menos 8 caracteres");
      else if (password !== confirmacion) encontrados.push("Las contraseñas no coinciden");
    }
    return encontrados;
  }

  function guardar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const encontrados = validar();
    setErrores(encontrados);
    if (encontrados.length || (modo !== "password" && !role)) return;

    startTransition(async () => {
      let result;
      if (modo === "nuevo") {
        result = await crearUsuario({ username, password, role: role as RolAsignable });
      } else if (modo === "password" && usuario) {
        result = await restablecerPassword(usuario.id, password);
      } else if (usuario) {
        const cambios = {
          ...(username.trim() !== usuario.username ? { username } : {}),
          ...(role !== usuario.role ? { role: role as RolAsignable } : {}),
          ...(activo !== usuario.activo ? { activo } : {}),
        };
        if (!Object.keys(cambios).length) {
          onCerrar();
          return;
        }
        result = await actualizarUsuario(usuario.id, cambios);
      }
      if (result && !result.ok) {
        setErrores(result.errors);
        return;
      }
      onCerrar();
      router.refresh();
    });
  }

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) {
          el.showModal();
          el.querySelector<HTMLInputElement>("input")?.focus();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!pending) onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !pending) onCerrar();
      }}
      aria-labelledby="usuario-modal-titulo"
      className="m-auto whitespace-normal w-[min(100%-2rem,30rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-black/[.08] bg-white p-0 text-left text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
    >
      <form noValidate onSubmit={guardar} className="flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex items-start justify-between border-b border-black/[.06] px-5 py-4 dark:border-white/[.08]">
          <div>
            <h2 id="usuario-modal-titulo" className="text-base font-semibold">
              {TITULOS[modo]}
            </h2>
            {usuario && <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{usuario.username}</p>}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            disabled={pending}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-black/[.05] disabled:opacity-40 dark:hover:bg-white/[.08]"
          >
            ✕
          </button>
        </div>

        <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
          {errores.length > 0 && (
            <ul
              role="alert"
              className="list-disc rounded-lg border border-red-200 bg-red-50 py-2 pl-8 pr-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
            >
              {errores.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}

          {modo !== "password" && (
            <>
              <Field label="Usuario" htmlFor="usuario-username">
                <input
                  id="usuario-username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={50}
                  autoComplete="off"
                  className={inputClass}
                />
              </Field>
              <Field label="Rol" htmlFor="usuario-role">
                <select
                  id="usuario-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as RolAsignable | "")}
                  className={inputClass}
                >
                  <option value="">Seleccione…</option>
                  {ROLES_ASIGNABLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </Field>
            </>
          )}

          {modo === "editar" && (
            <label className="flex items-start gap-3 rounded-xl border border-black/[.08] p-3 text-sm dark:border-white/[.12]">
              <input
                type="checkbox"
                checked={activo}
                onChange={(e) => setActivo(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#0b2a5b]"
              />
              <span>
                <span className="font-medium">Usuario activo</span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  Si se desactiva, no podrá iniciar sesión y sus sesiones abiertas se cierran de inmediato. Sus OT y
                  registros no cambian.
                </span>
              </span>
            </label>
          )}

          {pidePassword && (
            <>
              <Field label={modo === "nuevo" ? "Contraseña inicial" : "Contraseña nueva"} htmlFor="usuario-password">
                <input
                  id="usuario-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  maxLength={72}
                  className={inputClass}
                />
              </Field>
              <Field label="Repita la contraseña" htmlFor="usuario-confirmacion">
                <input
                  id="usuario-confirmacion"
                  type="password"
                  value={confirmacion}
                  onChange={(e) => setConfirmacion(e.target.value)}
                  autoComplete="new-password"
                  maxLength={72}
                  className={inputClass}
                />
              </Field>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Mínimo 8 caracteres.
                {modo === "password" && " Las sesiones abiertas de este usuario se cerrarán."} Comuníquele la
                contraseña por un medio seguro; podrá cambiarla desde su menú.
              </p>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-black/[.06] px-5 py-3 dark:border-white/[.08]">
          <button type="button" onClick={onCerrar} disabled={pending} className={secondaryButtonClass}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {pending
              ? "Guardando…"
              : modo === "nuevo"
                ? "Crear usuario"
                : modo === "password"
                  ? "Restablecer"
                  : "Guardar cambios"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
