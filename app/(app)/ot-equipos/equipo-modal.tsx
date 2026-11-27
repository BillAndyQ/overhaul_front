"use client";

import { useState } from "react";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass, textareaClass } from "@/app/components/ui";
import { type EquipoInput, type OpcionesOtEquipos, TIPO_SERVICIO_LABELS } from "@/app/lib/ot";

type Errores = Partial<Record<keyof EquipoInput, string>>;

const REQUERIDOS: Array<[keyof EquipoInput, string]> = [
  ["placa", "Ingrese la placa"],
  ["tipoServicio", "Seleccione el tipo de servicio"],
  ["tipoUnidad", "Ingrese el tipo de unidad"],
  ["fechaServicio", "Ingrese la fecha de servicio"],
  ["inspector", "Escriba o elija el inspector"],
  ["certificadora", "Seleccione la certificadora"],
];

function validar(equipo: EquipoInput): Errores {
  const errores: Errores = {};
  for (const [campo, mensaje] of REQUERIDOS) {
    if (!equipo[campo].trim()) errores[campo] = mensaje;
  }
  return errores;
}

/**
 * Modal para registrar o editar un equipo de la OT.
 * Usa <dialog> nativo: atrapa el foco, se cierra con Esc y bloquea el fondo.
 */
export default function EquipoModal({
  titulo,
  inicial,
  opciones,
  permitirOtro,
  onGuardar,
  onCerrar,
}: {
  titulo: string;
  inicial: EquipoInput;
  opciones: OpcionesOtEquipos;
  /** Muestra "Guardar y agregar otro" (solo al agregar). */
  permitirOtro: boolean;
  onGuardar: (equipo: EquipoInput, agregarOtro: boolean) => void;
  onCerrar: () => void;
}) {
  const [equipo, setEquipo] = useState(inicial);
  const [errores, setErrores] = useState<Errores>({});

  const set = (campo: keyof EquipoInput, valor: string) => {
    setEquipo((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  };

  const bind = (campo: keyof EquipoInput) => ({
    id: `equipo-${campo}`,
    value: equipo[campo],
    "aria-invalid": errores[campo] ? true : undefined,
    "aria-describedby": errores[campo] ? `equipo-${campo}-error` : undefined,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      set(campo, e.target.value),
  });

  function guardar(agregarOtro: boolean) {
    const encontrados = validar(equipo);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      document.getElementById(`equipo-${primero}`)?.focus();
      return;
    }
    onGuardar(equipo, agregarOtro);
    if (agregarOtro) {
      // Deja los datos comunes para el siguiente equipo; la placa es propia de cada uno
      setEquipo((prev) => ({ ...prev, placa: "", observacion: "", comentarios: "" }));
      document.getElementById("equipo-placa")?.focus();
    }
  }

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) {
          el.showModal();
          // showModal enfoca el primer elemento (la ✕); llevamos el foco a la placa
          el.querySelector<HTMLInputElement>("#equipo-placa")?.focus();
        }
      }}
      onCancel={(e) => {
        e.preventDefault(); // Esc: cerramos nosotros para mantener el estado en React
        onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar(); // clic fuera del contenido
      }}
      aria-labelledby="equipo-modal-titulo"
      className="m-auto w-[min(100%-2rem,44rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-black/[.08] bg-white p-0 text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
    >
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          guardar(false);
        }}
        className="flex max-h-[calc(100dvh-2rem)] flex-col"
      >
        <div className="flex items-center justify-between border-b border-black/[.06] px-5 py-4 dark:border-white/[.08]">
          <h2 id="equipo-modal-titulo" className="text-base font-semibold">
            {titulo}
          </h2>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 hover:bg-black/[.05] dark:hover:bg-white/[.08]"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-4 overflow-y-auto px-5 py-4 sm:grid-cols-2">
          <Campo campo="placa" label="Placa" error={errores.placa}>
            <input
              {...bind("placa")}
              maxLength={30}
              placeholder="Ej.: ABC-123"
              className={`${inputClass} uppercase placeholder:normal-case`}
            />
          </Campo>
          <Campo campo="tipoServicio" label="Tipo de servicio" error={errores.tipoServicio}>
            <select {...bind("tipoServicio")} className={inputClass}>
              <option value="">Seleccione…</option>
              {opciones.tiposServicio.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {TIPO_SERVICIO_LABELS[tipo]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo campo="tipoUnidad" label="Tipo de unidad" error={errores.tipoUnidad}>
            <input {...bind("tipoUnidad")} maxLength={100} placeholder="Ej.: Grúa telescópica" className={inputClass} />
          </Campo>
          <Campo campo="fechaServicio" label="Fecha de servicio" error={errores.fechaServicio}>
            <input type="date" {...bind("fechaServicio")} className={inputClass} />
          </Campo>
          {/* Inspector: un usuario inspector o un nombre escrito (se sugieren también los ya usados) */}
          <Campo campo="inspector" label="Inspector" error={errores.inspector}>
            <input
              {...bind("inspector")}
              list="equipo-inspector-sugerencias"
              maxLength={120}
              autoComplete="off"
              placeholder="Escriba o elija de la lista"
              className={inputClass}
            />
            <datalist id="equipo-inspector-sugerencias">
              {[...opciones.inspectores.map((i) => i.username), ...opciones.inspectoresEscritos].map((nombre) => (
                <option key={nombre} value={nombre} />
              ))}
            </datalist>
          </Campo>
          <Campo campo="certificadora" label="Certificadora" error={errores.certificadora}>
            <select {...bind("certificadora")} className={inputClass}>
              <option value="">Seleccione…</option>
              {opciones.certificadoras.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Campo>
          <Campo campo="observacion" label="Observación" opcional className="sm:col-span-2">
            <textarea {...bind("observacion")} maxLength={5000} rows={2} className={textareaClass} />
          </Campo>
          <Campo campo="comentarios" label="Comentarios" opcional className="sm:col-span-2">
            <textarea {...bind("comentarios")} maxLength={5000} rows={2} className={textareaClass} />
          </Campo>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-black/[.06] px-5 py-3 dark:border-white/[.08]">
          <button type="button" onClick={onCerrar} className={secondaryButtonClass}>
            Cancelar
          </button>
          {permitirOtro && (
            <button type="button" onClick={() => guardar(true)} className={secondaryButtonClass}>
              Guardar y agregar otro
            </button>
          )}
          <button type="submit" className={primaryButtonClass}>
            Guardar equipo
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Campo({
  campo,
  label,
  error,
  opcional,
  className = "",
  children,
}: {
  campo: keyof EquipoInput;
  label: string;
  error?: string;
  opcional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={`equipo-${campo}`} className={labelClass}>
        {label}
        {opcional && <span className="ml-1 font-normal text-zinc-400">(opcional)</span>}
      </label>
      {children}
      {error && (
        <p id={`equipo-${campo}-error`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
