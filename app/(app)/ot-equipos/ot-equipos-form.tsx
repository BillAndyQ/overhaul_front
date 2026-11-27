"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { actualizarOtEquipos, crearEmpresa, crearOtEquipos } from "@/app/actions/ot-equipos";
import {
  cardClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  secondaryButtonClass,
  tdClass,
  textareaClass,
  thClass,
} from "@/app/components/ui";
import {
  type Empresa,
  type EquipoInput,
  formatFecha,
  type OpcionesOtEquipos,
  type OtEquiposDetalle,
  TIPO_SERVICIO_LABELS,
  type TipoServicio,
} from "@/app/lib/ot";
import EquipoModal from "./equipo-modal";

/** Fila de la tabla. Los equipos ya guardados (edición) traen su `id` y su código. */
type EquipoRow = EquipoInput & { key: number; id?: string; codigo?: string };

/** Qué muestra el modal: agregar uno nuevo (con datos iniciales) o editar una fila. */
type ModalState = { modo: "agregar"; inicial: EquipoInput; id: number } | { modo: "editar"; key: number } | null;

/** Fecha de hoy en Perú, en formato AAAA-MM-DD. */
const hoyEnLima = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date());

const equipoVacio = (): EquipoInput => ({
  fechaServicio: hoyEnLima(),
  inspectorId: "",
  certificadora: "",
  tipoUnidad: "",
  tipoServicio: "",
  placa: "",
  observacion: "",
  comentarios: "",
});

let nextKey = 1;
// Identifica cada apertura del modal de "agregar" (no cambia mientras está abierto)
let nextModalId = 1;
const abrirAgregar = (inicial: EquipoInput): ModalState => ({ modo: "agregar", inicial, id: nextModalId++ });

/**
 * Formulario de OT de Equipos.
 * Sin `ot`: registra una OT nueva (RF-07). Con `ot`: edita esa OT (RF-10).
 */
export default function OtEquiposForm({
  empresas: empresasIniciales,
  opciones,
  ot,
}: {
  empresas: Empresa[];
  opciones: OpcionesOtEquipos;
  ot?: OtEquiposDetalle;
}) {
  const [empresas, setEmpresas] = useState(empresasIniciales);
  const [empresaId, setEmpresaId] = useState<number | null>(ot?.empresa.id ?? null);
  const [lugar, setLugar] = useState(ot?.lugar ?? "");
  const [descripcion, setDescripcion] = useState(ot?.descripcionServicio ?? "");
  const [equipos, setEquipos] = useState<EquipoRow[]>(
    () =>
      ot?.equipos.map((e) => ({
        key: nextKey++,
        id: e.id,
        codigo: e.codigo,
        fechaServicio: e.fechaServicio,
        inspectorId: e.inspector.id,
        certificadora: e.certificadora,
        tipoUnidad: e.tipoUnidad,
        tipoServicio: e.tipoServicio,
        placa: e.placa,
        observacion: e.observacion ?? "",
        comentarios: e.comentarios ?? "",
      })) ?? [],
  );
  const [modal, setModal] = useState<ModalState>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  const inspectorNombre = (id: string) => opciones.inspectores.find((i) => i.id === id)?.username ?? "—";
  const equipoEditando = modal?.modo === "editar" ? equipos.find((e) => e.key === modal.key) : undefined;

  function guardarEquipo(equipo: EquipoInput, agregarOtro: boolean) {
    if (modal?.modo === "editar") {
      // Conserva id y código: el equipo sigue siendo el mismo
      setEquipos((prev) =>
        prev.map((e) => (e.key === modal.key ? { ...equipo, key: e.key, id: e.id, codigo: e.codigo } : e)),
      );
      setModal(null);
      return;
    }
    setEquipos((prev) => [...prev, { ...equipo, key: nextKey++ }]);
    if (!agregarOtro) setModal(null);
  }

  function duplicar(row: EquipoRow) {
    // Abre el modal con los datos copiados; la placa es propia de cada equipo
    setModal(
      abrirAgregar({
        fechaServicio: row.fechaServicio,
        inspectorId: row.inspectorId,
        certificadora: row.certificadora,
        tipoUnidad: row.tipoUnidad,
        tipoServicio: row.tipoServicio,
        placa: "",
        observacion: row.observacion,
        comentarios: row.comentarios,
      }),
    );
  }

  function quitar(row: EquipoRow) {
    // Un equipo ya guardado tiene código asignado: se pide confirmación
    if (row.codigo && !window.confirm(`El equipo ${row.codigo} se eliminará al guardar los cambios. ¿Continuar?`)) {
      return;
    }
    setEquipos((prev) => prev.filter((e) => e.key !== row.key));
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors([]);
    const datos = {
      empresaId,
      lugar,
      descripcionServicio: descripcion,
      equipos: equipos.map((e) => ({
        ...(e.id ? { id: e.id } : {}),
        fechaServicio: e.fechaServicio,
        inspectorId: e.inspectorId,
        certificadora: e.certificadora,
        tipoUnidad: e.tipoUnidad,
        tipoServicio: e.tipoServicio,
        placa: e.placa,
        observacion: e.observacion,
        comentarios: e.comentarios,
      })),
    };
    startTransition(async () => {
      const result = ot
        ? await actualizarOtEquipos(ot.id, { ...datos, version: ot.version })
        : await crearOtEquipos(datos);
      // Si salió bien, la acción redirige al detalle de la OT
      if (result && !result.ok) setErrors(result.errors);
    });
  }

  return (
    <>
      <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
        {errors.length > 0 && (
          <div
            role="alert"
            // Al aparecer, se desplaza para que el usuario vea los errores
            ref={(el) => el?.scrollIntoView({ behavior: "smooth", block: "center" })}
            className="scroll-mt-24 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
          >
            <p className="font-medium">{ot ? "No se pudieron guardar los cambios:" : "No se pudo registrar la OT:"}</p>
            <ul className="mt-1 list-disc pl-5">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          </div>
        )}

        <section className={`${cardClass} p-5`}>
          <h2 className="text-base font-semibold text-black dark:text-zinc-50">Datos de la orden</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {ot ? (
              <>
                N° OT <span className="font-mono font-medium">{ot.codigo}</span> (no se modifica).
              </>
            ) : (
              "El N° OT se genera automáticamente al registrar."
            )}
          </p>

          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <EmpresaField
              empresas={empresas}
              value={empresaId}
              onChange={setEmpresaId}
              onCreated={(empresa) => {
                setEmpresas((prev) =>
                  [...prev, empresa].sort((a, b) => a.razonSocial.localeCompare(b.razonSocial)),
                );
                setEmpresaId(empresa.id);
              }}
            />
            <Field label="Lugar" htmlFor="lugar">
              <input
                id="lugar"
                value={lugar}
                onChange={(e) => setLugar(e.target.value)}
                maxLength={200}
                required
                placeholder="Ej.: Mina Yanacocha, Cajamarca"
                className={inputClass}
              />
            </Field>
            <Field label="Descripción del servicio" htmlFor="descripcion" optional className="md:col-span-2">
              <textarea
                id="descripcion"
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
                maxLength={5000}
                rows={2}
                className={textareaClass}
              />
            </Field>
          </div>
        </section>

        <section className={cardClass}>
          <div className="flex flex-wrap items-center justify-between gap-3 p-5 pb-4">
            <div>
              <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                Equipos <span className="text-sm font-normal text-zinc-500">({equipos.length})</span>
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                {ot
                  ? "Los equipos nuevos recibirán su código al guardar."
                  : "Cada equipo recibirá su código al registrar la OT."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setModal(abrirAgregar(equipoVacio()))}
              className={primaryButtonClass}
            >
              <span aria-hidden="true" className="text-base leading-none">+</span>
              Agregar equipo
            </button>
          </div>

          {equipos.length === 0 ? (
            <div className="border-t border-black/[.06] px-5 py-10 text-center dark:border-white/[.08]">
              <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Aún no hay equipos</p>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Use &quot;Agregar equipo&quot; para registrar al menos uno.
              </p>
            </div>
          ) : (
            // relative: contiene los textos sr-only (position:absolute) para que no ensanchen la página
            <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
              <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
                <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                  <tr>
                    <th className={`${thClass} w-10`}>#</th>
                    {ot && <th className={thClass}>Código</th>}
                    <th className={thClass}>Placa</th>
                    <th className={thClass}>Tipo de servicio</th>
                    <th className={thClass}>Tipo de unidad</th>
                    <th className={thClass}>Fecha servicio</th>
                    <th className={thClass}>Inspector</th>
                    <th className={thClass}>Certificadora</th>
                    <th className={thClass}>Observación</th>
                    <th className={`${thClass} text-right`}>
                      <span className="sr-only">Acciones</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                  {equipos.map((equipo, index) => (
                    <tr key={equipo.key} className="hover:bg-zinc-50 dark:hover:bg-white/[.03]">
                      <td className={`${tdClass} tabular-nums text-zinc-500`}>{index + 1}</td>
                      {ot && (
                        <td className={`${tdClass} font-mono text-xs`}>
                          {equipo.codigo ?? (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 font-sans font-medium text-blue-700 ring-1 ring-inset ring-blue-600/20 dark:bg-blue-950/50 dark:text-blue-300">
                              Nuevo
                            </span>
                          )}
                        </td>
                      )}
                      <td className={`${tdClass} font-mono font-medium uppercase`}>{equipo.placa}</td>
                      <td className={tdClass}>{TIPO_SERVICIO_LABELS[equipo.tipoServicio as TipoServicio]}</td>
                      <td className={tdClass}>{equipo.tipoUnidad}</td>
                      <td className={`${tdClass} tabular-nums`}>{formatFecha(equipo.fechaServicio)}</td>
                      <td className={tdClass}>{inspectorNombre(equipo.inspectorId)}</td>
                      <td className={tdClass}>{equipo.certificadora}</td>
                      <td className={`${tdClass} max-w-[14rem] truncate text-zinc-500`} title={equipo.observacion}>
                        {equipo.observacion || "—"}
                      </td>
                      <td className={`${tdClass} text-right`}>
                        <div className="flex justify-end gap-1">
                          <RowButton onClick={() => setModal({ modo: "editar", key: equipo.key })}>
                            Editar<span className="sr-only"> equipo {index + 1}</span>
                          </RowButton>
                          <RowButton onClick={() => duplicar(equipo)}>
                            Duplicar<span className="sr-only"> equipo {index + 1}</span>
                          </RowButton>
                          <RowButton danger onClick={() => quitar(equipo)}>
                            Quitar<span className="sr-only"> equipo {index + 1}</span>
                          </RowButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-black/[.08] bg-zinc-50/95 px-4 py-3 backdrop-blur dark:border-white/[.145] dark:bg-black/90 sm:-mx-6 sm:px-6">
          <Link href={ot ? `/ot-equipos/${ot.id}` : "/ot-equipos"} className={secondaryButtonClass}>
            Cancelar
          </Link>
          <button type="submit" disabled={pending} className={primaryButtonClass}>
            {ot ? (pending ? "Guardando…" : "Guardar cambios") : pending ? "Registrando…" : "Registrar OT"}
          </button>
        </div>
      </form>

      {/* El modal va fuera del <form> principal: los formularios no pueden anidarse */}
      {modal && (
        <EquipoModal
          // key: cada apertura empieza con su propio estado
          key={modal.modo === "editar" ? `editar-${modal.key}` : `agregar-${modal.id}`}
          titulo={
            modal.modo === "editar"
              ? `Editar equipo ${equipos.findIndex((e) => e.key === modal.key) + 1}`
              : "Agregar equipo"
          }
          inicial={modal.modo === "editar" ? (equipoEditando ?? equipoVacio()) : modal.inicial}
          opciones={opciones}
          permitirOtro={modal.modo === "agregar"}
          onGuardar={guardarEquipo}
          onCerrar={() => setModal(null)}
        />
      )}
    </>
  );
}

function RowButton({
  danger,
  onClick,
  children,
}: {
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
        danger
          ? "text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
          : "text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
      }`}
    >
      {children}
    </button>
  );
}

function Field({
  label,
  htmlFor,
  optional,
  className = "",
  children,
}: {
  label: string;
  htmlFor: string;
  optional?: boolean;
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
    </div>
  );
}

function EmpresaField({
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
      <div className="flex items-center justify-between">
        <label htmlFor="empresa" className={labelClass}>
          Empresa
        </label>
        {!creando && (
          <button
            type="button"
            onClick={() => setCreando(true)}
            className="text-xs font-medium text-[#0b2a5b] hover:underline dark:text-blue-300"
          >
            + Nueva empresa
          </button>
        )}
      </div>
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
          </option>
        ))}
      </select>
      {seleccionada && <p className="text-xs text-zinc-500 dark:text-zinc-400">RUC: {seleccionada.ruc}</p>}

      {creando && (
        <div className="mt-2 rounded-xl border border-black/[.08] bg-zinc-50 p-3 dark:border-white/[.12] dark:bg-white/[.03]">
          <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Registrar empresa</p>
          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_9rem]">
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
          {errors.length > 0 && (
            <p role="alert" className="mt-2 text-xs text-red-600 dark:text-red-400">
              {errors.join(". ")}
            </p>
          )}
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setCreando(false);
                setErrors([]);
              }}
              className="h-8 rounded-full px-3 text-xs font-medium text-zinc-600 hover:bg-black/[.05] dark:text-zinc-300 dark:hover:bg-white/[.08]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={guardar}
              disabled={pending}
              className="h-8 rounded-full bg-[#0b2a5b] px-3 text-xs font-medium text-white hover:bg-[#123a7a] disabled:opacity-60 dark:bg-[#1e4fa3]"
            >
              {pending ? "Guardando…" : "Guardar empresa"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
