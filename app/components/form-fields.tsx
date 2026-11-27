"use client";

import { useState, useTransition } from "react";
import { crearEmpresa, crearItemCatalogo } from "@/app/actions/catalogos";
import { inputClass, labelClass } from "@/app/components/ui";
import type { Empresa, ItemCatalogo, TipoCatalogo } from "@/app/lib/ot";

/** Campo de formulario con etiqueta y marca de "(opcional)". */
export function Field({
  label,
  htmlFor,
  optional,
  error,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  optional?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
        {optional && <span className="ml-1 font-normal text-zinc-400">(opcional)</span>}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

/** Recuadro de alta rápida que se abre debajo de un selector. */
function AltaRapida({
  titulo,
  errors,
  pending,
  textoGuardar,
  onGuardar,
  onCancelar,
  children,
}: {
  titulo: string;
  errors: string[];
  pending: boolean;
  textoGuardar: string;
  onGuardar: () => void;
  onCancelar: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="mt-2 rounded-xl border border-black/[.08] bg-zinc-50 p-3 dark:border-white/[.12] dark:bg-white/[.03]">
      <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{titulo}</p>
      <div className="mt-2">{children}</div>
      {errors.length > 0 && (
        <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
          {errors.join(". ")}
        </p>
      )}
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancelar}
          className="h-8 rounded-full px-3 text-xs font-medium text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onGuardar}
          disabled={pending}
          className="h-8 rounded-full bg-[#0b2a5b] px-3 text-xs font-medium text-white hover:bg-[#123a7a] disabled:opacity-60 dark:bg-[#1e4fa3]"
        >
          {pending ? "Guardando…" : textoGuardar}
        </button>
      </div>
    </div>
  );
}

function EtiquetaConAlta({
  htmlFor,
  label,
  textoNuevo,
  mostrarNuevo,
  onNuevo,
}: {
  htmlFor: string;
  label: string;
  textoNuevo: string;
  mostrarNuevo: boolean;
  onNuevo: () => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <label htmlFor={htmlFor} className={labelClass}>
        {label}
      </label>
      {mostrarNuevo && (
        <button
          type="button"
          onClick={onNuevo}
          className="text-xs font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
        >
          {textoNuevo}
        </button>
      )}
    </div>
  );
}

/** Selector de empresa con alta rápida (razón social + RUC). */
export function EmpresaField({
  empresas,
  value,
  onChange,
  onCreated,
}: {
  empresas: Empresa[];
  value: number | null;
  onChange: (id: number | null) => void;
  onCreated: (empresa: Empresa) => void;
}) {
  const [creando, setCreando] = useState(false);
  const [razonSocial, setRazonSocial] = useState("");
  const [ruc, setRuc] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();
  const seleccionada = empresas.find((e) => e.id === value);

  function guardar() {
    setErrors([]);
    startTransition(async () => {
      const result = await crearEmpresa({ razonSocial, ruc });
      if (result.ok) {
        onCreated(result.data);
        setCreando(false);
        setRazonSocial("");
        setRuc("");
      } else {
        setErrors(result.errors);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <EtiquetaConAlta
        htmlFor="empresa"
        label="Empresa"
        textoNuevo="+ Nueva empresa"
        mostrarNuevo={!creando}
        onNuevo={() => setCreando(true)}
      />
      <select
        id="empresa"
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        className={inputClass}
      >
        <option value="">Seleccione…</option>
        {empresas.map((empresa) => (
          <option key={empresa.id} value={empresa.id}>
            {empresa.razonSocial} — {empresa.ruc}
            {empresa.activa === false && " (desactivada)"}
          </option>
        ))}
      </select>
      {seleccionada && <p className="text-xs text-zinc-500 dark:text-zinc-400">RUC: {seleccionada.ruc}</p>}

      {creando && (
        <AltaRapida
          titulo="Registrar empresa"
          errors={errors}
          pending={pending}
          textoGuardar="Guardar empresa"
          onGuardar={guardar}
          onCancelar={() => {
            setCreando(false);
            setErrors([]);
          }}
        >
          <div className="grid gap-2 sm:grid-cols-[1fr_9rem]">
            <input
              aria-label="Razón social"
              value={razonSocial}
              onChange={(e) => setRazonSocial(e.target.value)}
              maxLength={200}
              placeholder="Razón social"
              className={inputClass}
            />
            <input
              aria-label="RUC"
              value={ruc}
              onChange={(e) => setRuc(e.target.value.replace(/\D/g, ""))}
              inputMode="numeric"
              maxLength={11}
              placeholder="RUC (11 dígitos)"
              className={inputClass}
            />
          </div>
        </AltaRapida>
      )}
    </div>
  );
}

const TEXTOS_CATALOGO: Record<TipoCatalogo, { label: string; nuevo: string; registrar: string; placeholder: string }> = {
  proyecto: {
    label: "Proyecto",
    nuevo: "+ Nuevo proyecto",
    registrar: "Registrar proyecto",
    placeholder: "Ej.: Minera Yanacocha",
  },
  curso: { label: "Curso", nuevo: "+ Nuevo curso", registrar: "Registrar curso", placeholder: "Ej.: Rigger nivel I" },
  instructor: {
    label: "Instructor",
    nuevo: "+ Nuevo instructor",
    registrar: "Registrar instructor",
    placeholder: "Nombres y apellidos",
  },
};

/** Selector de proyecto, curso o instructor con alta rápida por nombre. */
export function CatalogoField({
  tipo,
  items,
  value,
  error,
  onChange,
  onCreated,
}: {
  tipo: TipoCatalogo;
  items: ItemCatalogo[];
  value: number | null;
  error?: string;
  onChange: (id: number | null) => void;
  onCreated: (item: ItemCatalogo) => void;
}) {
  const textos = TEXTOS_CATALOGO[tipo];
  const id = `catalogo-${tipo}`;
  const [creando, setCreando] = useState(false);
  const [nombre, setNombre] = useState("");
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function guardar() {
    setErrors([]);
    startTransition(async () => {
      const result = await crearItemCatalogo(tipo, nombre);
      if (result.ok) {
        onCreated(result.data);
        setCreando(false);
        setNombre("");
      } else {
        setErrors(result.errors);
      }
    });
  }

  return (
    <div className="flex flex-col gap-1.5">
      <EtiquetaConAlta
        htmlFor={id}
        label={textos.label}
        textoNuevo={textos.nuevo}
        mostrarNuevo={!creando}
        onNuevo={() => setCreando(true)}
      />
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
      >
        <option value="">Seleccione…</option>
        {items.map((item) => (
          <option key={item.id} value={item.id}>
            {item.nombre}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      {creando && (
        <AltaRapida
          titulo={textos.registrar}
          errors={errors}
          pending={pending}
          textoGuardar="Guardar"
          onGuardar={guardar}
          onCancelar={() => {
            setCreando(false);
            setErrors([]);
          }}
        >
          <input
            aria-label={`Nombre del ${textos.label.toLowerCase()}`}
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            onKeyDown={(e) => {
              // Enter guarda el ítem en vez de enviar el formulario de la OT
              if (e.key === "Enter") {
                e.preventDefault();
                guardar();
              }
            }}
            maxLength={200}
            placeholder={textos.placeholder}
            className={inputClass}
          />
        </AltaRapida>
      )}
    </div>
  );
}

/**
 * Campo de texto con sugerencias (inspector, instructor): se escribe un nombre o se elige uno de la
 * lista. Usa <datalist> nativo: el navegador filtra las sugerencias mientras se escribe.
 */
export function NombreConSugerencias({
  id,
  label,
  value,
  onChange,
  sugerencias,
  maxLength,
  error,
  placeholder = "Escriba o elija de la lista",
  className = "",
}: {
  id: string;
  label: string;
  value: string;
  onChange: (valor: string) => void;
  sugerencias: string[];
  maxLength: number;
  error?: string;
  placeholder?: string;
  className?: string;
}) {
  // Sin repetidos (sin distinguir mayúsculas), en orden alfabético
  const vistas = new Set<string>();
  const unicas = sugerencias
    .filter((s) => {
      const clave = s.trim().toLocaleLowerCase("es");
      if (!clave || vistas.has(clave)) return false;
      vistas.add(clave);
      return true;
    })
    .sort((a, b) => a.localeCompare(b, "es"));
  return (
    <Field label={label} htmlFor={id} error={error} className={className}>
      <input
        id={id}
        list={`${id}-sugerencias`}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={maxLength}
        autoComplete="off"
        placeholder={placeholder}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={inputClass}
      />
      <datalist id={`${id}-sugerencias`}>
        {unicas.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </Field>
  );
}
