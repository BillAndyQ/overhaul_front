"use client";

import { useRef, useState, useTransition } from "react";
import { consultarHistorial } from "@/app/actions/ot-personas";
import { inputClass, labelClass, primaryButtonClass, secondaryButtonClass, textareaClass } from "@/app/components/ui";
import { NUMERO_VECES_LABELS, type PersonaInput } from "@/app/lib/ot";

type Campo = keyof PersonaInput;
type Errores = Partial<Record<Campo, string>>;

/** Sugerencia mostrada bajo el N° de veces. */
type Sugerencia = { texto: string } | null;

function validar(persona: PersonaInput, dnisOcupados: string[]): Errores {
  const errores: Errores = {};
  if (!/^\d{8}$/.test(persona.dni)) errores.dni = "El DNI debe tener 8 dígitos";
  else if (dnisOcupados.includes(persona.dni)) errores.dni = "Este DNI ya está en la OT";
  if (!persona.nombres.trim()) errores.nombres = "Ingrese los nombres";
  if (!persona.apellidos.trim()) errores.apellidos = "Ingrese los apellidos";
  if (!persona.numeroVeces) errores.numeroVeces = "Seleccione el N° de veces";
  if (persona.aprobo === null) errores.aprobo = "Indique si aprobó";
  return errores;
}

/**
 * Modal para registrar o editar un participante de la OT de Personas.
 * Al completar el DNI, consulta el historial: sugiere el N° de veces (mismo DNI y curso)
 * y completa nombres y apellidos si están vacíos. El usuario puede corregir ambos.
 */
export default function PersonaModal({
  titulo,
  inicial,
  cursoId,
  otId,
  dnisOcupados,
  permitirOtro,
  onGuardar,
  onCerrar,
}: {
  titulo: string;
  inicial: PersonaInput;
  /** Curso elegido en la cabecera (para sugerir el N° de veces). */
  cursoId: number | null;
  /** En la edición: no contar esta OT en el historial. */
  otId?: string;
  /** DNI de los demás participantes de la OT (no se pueden repetir). */
  dnisOcupados: string[];
  permitirOtro: boolean;
  onGuardar: (persona: PersonaInput, agregarOtro: boolean) => void;
  onCerrar: () => void;
}) {
  const [persona, setPersona] = useState(inicial);
  const [errores, setErrores] = useState<Errores>({});
  const [sugerencia, setSugerencia] = useState<Sugerencia>(null);
  const [consultando, startConsulta] = useTransition();
  // Si el usuario eligió el N° de veces a mano, la sugerencia ya no lo cambia
  const vecesManual = useRef(inicial.numeroVeces !== null);
  // Último DNI consultado, para no repetir la consulta
  const consultado = useRef(inicial.dni);
  const [ocupados, setOcupados] = useState(dnisOcupados);
  // Lo que se completó desde el historial: si el DNI cambia y no se editó, se borra
  const autocompletado = useRef<Pick<PersonaInput, "nombres" | "apellidos" | "numeroVeces"> | null>(null);

  function set<K extends Campo>(campo: K, valor: PersonaInput[K]) {
    setPersona((prev) => ({ ...prev, [campo]: valor }));
    if (errores[campo]) setErrores((prev) => ({ ...prev, [campo]: undefined }));
  }

  function cambiarDni(dni: string) {
    const previo = autocompletado.current;
    autocompletado.current = null;
    setPersona((prev) => ({
      ...prev,
      dni,
      // Datos traídos para el DNI anterior: ya no corresponden
      nombres: previo && prev.nombres === previo.nombres ? "" : prev.nombres,
      apellidos: previo && prev.apellidos === previo.apellidos ? "" : prev.apellidos,
      numeroVeces: previo && !vecesManual.current ? null : prev.numeroVeces,
    }));
    if (errores.dni) setErrores((prev) => ({ ...prev, dni: undefined }));
    if (dni.length === 8) buscarHistorial(dni);
    else {
      consultado.current = "";
      setSugerencia(null);
    }
  }

  function buscarHistorial(dni: string) {
    if (!/^\d{8}$/.test(dni) || dni === consultado.current) return;
    consultado.current = dni;
    startConsulta(async () => {
      const result = await consultarHistorial(dni, cursoId, otId);
      // El usuario pudo cambiar el DNI mientras se consultaba
      if (!result.ok || consultado.current !== dni) return;
      const h = result.data;
      setPersona((prev) => {
        const siguiente = {
          ...prev,
          nombres: prev.nombres.trim() ? prev.nombres : (h.nombres ?? ""),
          apellidos: prev.apellidos.trim() ? prev.apellidos : (h.apellidos ?? ""),
          numeroVeces: cursoId && !vecesManual.current ? h.numeroVecesSugerido : prev.numeroVeces,
        };
        autocompletado.current = {
          nombres: siguiente.nombres,
          apellidos: siguiente.apellidos,
          numeroVeces: siguiente.numeroVeces,
        };
        return siguiente;
      });
      setErrores((prev) => ({
        ...prev,
        ...(h.nombres ? { nombres: undefined, apellidos: undefined } : {}),
        ...(cursoId && !vecesManual.current ? { numeroVeces: undefined } : {}),
      }));
      if (!cursoId) {
        setSugerencia({ texto: "Elija el curso en la orden para sugerir el N° de veces." });
      } else if (h.participaciones === 0) {
        setSugerencia({ texto: "Sin participaciones previas en este curso: 1ra vez." });
      } else {
        setSugerencia({
          texto: `${h.participaciones} ${h.participaciones === 1 ? "participación previa" : "participaciones previas"} en este curso: se sugiere ${NUMERO_VECES_LABELS[h.numeroVecesSugerido]}.`,
        });
      }
    });
  }

  function guardar(agregarOtro: boolean) {
    const encontrados = validar(persona, ocupados);
    setErrores(encontrados);
    const primero = Object.keys(encontrados)[0];
    if (primero) {
      document.getElementById(`persona-${primero}`)?.focus();
      return;
    }
    onGuardar(persona, agregarOtro);
    if (agregarOtro) {
      // Siguiente participante desde cero; el DNI recién agregado ya no se puede repetir
      setOcupados((prev) => [...prev, persona.dni]);
      setPersona({ dni: "", nombres: "", apellidos: "", numeroVeces: null, aprobo: null, comentarios: "" });
      setSugerencia(null);
      vecesManual.current = false;
      consultado.current = "";
      autocompletado.current = null;
      document.getElementById("persona-dni")?.focus();
    }
  }

  const describe = (campo: Campo, extra?: string) =>
    [errores[campo] ? `persona-${campo}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) {
          el.showModal();
          el.querySelector<HTMLInputElement>("#persona-dni")?.focus();
        }
      }}
      onCancel={(e) => {
        e.preventDefault();
        onCerrar();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCerrar();
      }}
      aria-labelledby="persona-modal-titulo"
      className="m-auto w-[min(100%-2rem,40rem)] max-h-[calc(100dvh-2rem)] overflow-hidden rounded-2xl border border-black/[.08] bg-white p-0 text-black shadow-xl backdrop:bg-black/50 dark:border-white/[.145] dark:bg-zinc-950 dark:text-zinc-50"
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
          <h2 id="persona-modal-titulo" className="text-base font-semibold">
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
          <CampoModal campo="dni" label="DNI" error={errores.dni}>
            <input
              id="persona-dni"
              value={persona.dni}
              onChange={(e) => cambiarDni(e.target.value.replace(/\D/g, "").slice(0, 8))}
              inputMode="numeric"
              autoComplete="off"
              maxLength={8}
              placeholder="8 dígitos"
              aria-invalid={errores.dni ? true : undefined}
              aria-describedby={describe("dni")}
              className={`${inputClass} font-mono`}
            />
          </CampoModal>
          <div className="hidden sm:block" />
          <CampoModal campo="nombres" label="Nombres" error={errores.nombres}>
            <input
              id="persona-nombres"
              value={persona.nombres}
              onChange={(e) => set("nombres", e.target.value)}
              maxLength={120}
              aria-invalid={errores.nombres ? true : undefined}
              aria-describedby={describe("nombres")}
              className={inputClass}
            />
          </CampoModal>
          <CampoModal campo="apellidos" label="Apellidos" error={errores.apellidos}>
            <input
              id="persona-apellidos"
              value={persona.apellidos}
              onChange={(e) => set("apellidos", e.target.value)}
              maxLength={120}
              aria-invalid={errores.apellidos ? true : undefined}
              aria-describedby={describe("apellidos")}
              className={inputClass}
            />
          </CampoModal>
          <CampoModal campo="numeroVeces" label="N° de veces" error={errores.numeroVeces}>
            <select
              id="persona-numeroVeces"
              value={persona.numeroVeces ?? ""}
              onChange={(e) => {
                vecesManual.current = true;
                set("numeroVeces", e.target.value ? Number(e.target.value) : null);
              }}
              aria-invalid={errores.numeroVeces ? true : undefined}
              aria-describedby={describe("numeroVeces", sugerencia ? "persona-sugerencia" : undefined)}
              className={inputClass}
            >
              <option value="">Seleccione…</option>
              {[1, 2, 3].map((n) => (
                <option key={n} value={n}>
                  {NUMERO_VECES_LABELS[n]}
                </option>
              ))}
            </select>
            <p id="persona-sugerencia" aria-live="polite" className="text-xs text-zinc-500 dark:text-zinc-400">
              {consultando ? "Buscando historial…" : sugerencia?.texto}
            </p>
          </CampoModal>
          <fieldset className="flex flex-col gap-1.5">
            <legend className={labelClass}>Aprobó</legend>
            <div className="mt-1.5 flex h-10 items-center gap-5">
              {[
                { valor: true, texto: "Sí" },
                { valor: false, texto: "No" },
              ].map((opcion) => (
                <label key={opcion.texto} className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="persona-aprobo"
                    id={opcion.valor ? "persona-aprobo" : undefined}
                    checked={persona.aprobo === opcion.valor}
                    onChange={() => set("aprobo", opcion.valor)}
                    aria-describedby={describe("aprobo")}
                    className="h-4 w-4 accent-[#0b2a5b]"
                  />
                  {opcion.texto}
                </label>
              ))}
            </div>
            {errores.aprobo && (
              <p id="persona-aprobo-error" className="text-xs text-red-600 dark:text-red-400">
                {errores.aprobo}
              </p>
            )}
          </fieldset>
          <CampoModal campo="comentarios" label="Comentarios" opcional className="sm:col-span-2">
            <textarea
              id="persona-comentarios"
              value={persona.comentarios}
              onChange={(e) => set("comentarios", e.target.value)}
              maxLength={5000}
              rows={2}
              className={textareaClass}
            />
          </CampoModal>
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
            Guardar participante
          </button>
        </div>
      </form>
    </dialog>
  );
}

function CampoModal({
  campo,
  label,
  error,
  opcional,
  className = "",
  children,
}: {
  campo: Campo;
  label: string;
  error?: string;
  opcional?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={`persona-${campo}`} className={labelClass}>
        {label}
        {opcional && <span className="ml-1 font-normal text-zinc-400">(opcional)</span>}
      </label>
      {children}
      {error && (
        <p id={`persona-${campo}-error`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
