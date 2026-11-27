"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { actualizarFactura, buscarItemsOt, crearFactura } from "@/app/actions/facturas";
import { Field } from "@/app/components/form-fields";
import {
  cardClass,
  inputClass,
  primaryButtonClass,
  secondaryButtonClass,
  tdClass,
  thClass,
} from "@/app/components/ui";
import {
  calcularTotales,
  type FacturaDetalle,
  formatMonto,
  type ItemsDeOt,
  type Moneda,
  type ParametrosFacturacion,
  TIPO_OT_LABELS,
} from "@/app/lib/facturas";
import { TIPO_SERVICIO_LABELS, type TipoServicio } from "@/app/lib/ot";
import EstadoBadge from "../ot-equipos/estado-badge";

/** Selección del detalle: ítem → monto escrito (texto, para no perder lo que el usuario teclea). */
type Seleccion = Record<string, string>;

const montoValido = (texto: string) => /^\d{1,9}(\.\d{1,2})?$/.test(texto.trim()) && Number(texto) > 0;

/**
 * Formulario de factura (RF-24 a RF-27).
 * Sin `factura`: registra una nueva (primero se busca la OT). Con `factura`: la edita (la OT no cambia).
 */
export default function FacturaForm({
  parametros,
  hoy,
  camposEditables,
  inicial,
  factura,
}: {
  parametros: ParametrosFacturacion;
  hoy: string;
  /** Permisos de campo del rol: si no puede editarlos, no se muestran ni se envían. */
  camposEditables: { numeroServicio: boolean; numeroCotizacion: boolean };
  /** OT ya cargada (edición, o ?ot= al registrar). */
  inicial?: ItemsDeOt;
  factura?: FacturaDetalle;
}) {
  const [busqueda, setBusqueda] = useState(inicial?.ot.codigo ?? "");
  const [datosOt, setDatosOt] = useState<ItemsDeOt | null>(inicial ?? null);
  const [seleccion, setSeleccion] = useState<Seleccion>(() =>
    Object.fromEntries(factura?.items.map((i) => [i.id, String(i.monto)]) ?? []),
  );
  const [numero, setNumero] = useState(factura?.numero ?? "");
  const [fecha, setFecha] = useState(factura?.fecha ?? hoy);
  const [moneda, setMoneda] = useState<Moneda>(factura?.moneda ?? "PEN");
  const [tipoCambio, setTipoCambio] = useState(factura?.tipoCambio ? String(factura.tipoCambio) : "");
  const [numeroServicio, setNumeroServicio] = useState(factura?.numeroServicio ?? "");
  const [numeroCotizacion, setNumeroCotizacion] = useState(factura?.numeroCotizacion ?? "");
  const [facturado, setFacturado] = useState(factura?.facturado ?? false);
  const [pagado, setPagado] = useState(factura?.pagado ?? false);
  const [detraccionPagada, setDetraccionPagada] = useState(factura?.detraccionPagada ?? false);
  const [errors, setErrors] = useState<string[]>([]);
  const [buscando, startBuscar] = useTransition();
  const [pending, startTransition] = useTransition();

  const esEquipos = datosOt?.ot.tipo === "equipos";
  const seleccionados = Object.entries(seleccion);
  const tc = moneda === "USD" && /^\d+(\.\d{1,4})?$/.test(tipoCambio) ? Number(tipoCambio) : null;
  const totales = calcularTotales(
    seleccionados.map(([, m]) => (montoValido(m) ? Number(m) : 0)),
    moneda,
    tc,
    parametros,
  );

  /** Un ítem está libre si no tiene factura o si es de esta misma factura (edición). */
  const libre = (item: ItemsDeOt["items"][number]) => !item.factura || item.factura.id === factura?.id;

  function buscar() {
    if (!busqueda.trim()) return;
    setErrors([]);
    startBuscar(async () => {
      const r = await buscarItemsOt(busqueda.trim());
      if (!r.ok) {
        setDatosOt(null);
        setErrors(r.errors);
        return;
      }
      setDatosOt(r.data);
      setBusqueda(r.data.ot.codigo);
      setSeleccion({});
    });
  }

  function alternar(id: string, marcado: boolean) {
    setSeleccion((prev) => {
      const nueva = { ...prev };
      if (marcado) nueva[id] = prev[id] ?? "";
      else delete nueva[id];
      return nueva;
    });
  }

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!datosOt) {
      setErrors(["Busque y seleccione la OT que se factura"]);
      return;
    }
    // Validaciones rápidas en pantalla; el servidor valida todo de nuevo
    const problemas: string[] = [];
    if (!numero.trim()) problemas.push("Ingrese el N° de factura");
    if (seleccionados.length === 0) problemas.push("Seleccione al menos un ítem a facturar");
    if (seleccionados.some(([, m]) => !montoValido(m))) {
      problemas.push("Cada ítem seleccionado necesita un monto mayor que cero, con hasta 2 decimales");
    }
    if (moneda === "USD" && !tc) problemas.push("Ingrese el tipo de cambio (hasta 4 decimales)");
    if (problemas.length) {
      setErrors(problemas);
      return;
    }
    setErrors([]);

    const input = {
      numero,
      fecha,
      moneda,
      tipoCambio: moneda === "USD" ? tc : null,
      ...(camposEditables.numeroServicio && { numeroServicio }),
      ...(camposEditables.numeroCotizacion && { numeroCotizacion }),
      facturado,
      pagado,
      detraccionPagada: totales.aplicaDetraccion && detraccionPagada,
      items: seleccionados.map(([id, m]) => ({
        ...(esEquipos ? { otEquipoId: id } : { otPersonaId: id }),
        monto: Number(m),
      })),
    };
    startTransition(async () => {
      const result = factura
        ? await actualizarFactura(factura.id, factura.version, input)
        : await crearFactura(datosOt.ot.id, input);
      // Si salió bien, la acción redirige al detalle de la factura
      if (result && !result.ok) setErrors(result.errors);
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6" noValidate>
      {errors.length > 0 && (
        <div
          role="alert"
          ref={(el) => el?.scrollIntoView({ behavior: "smooth", block: "center" })}
          className="scroll-mt-24 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200"
        >
          <p className="font-medium">{factura ? "No se pudieron guardar los cambios:" : "No se pudo registrar la factura:"}</p>
          <ul className="mt-1 list-disc pl-5">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* 1. OT que se factura */}
      <section className={`${cardClass} p-5`}>
        <h2 className="text-base font-semibold text-black dark:text-zinc-50">Orden de trabajo</h2>
        {factura ? (
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">La OT de una factura no se cambia.</p>
        ) : (
          <div className="mt-3 flex flex-wrap items-end gap-2">
            <Field label="N° OT" htmlFor="ot" className="w-full max-w-xs">
              <input
                id="ot"
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    buscar();
                  }
                }}
                placeholder="OM-11-2026-000001 o 000001"
                className={`${inputClass} font-mono`}
              />
            </Field>
            <button type="button" onClick={buscar} disabled={buscando} className={secondaryButtonClass}>
              {buscando ? "Buscando…" : "Buscar OT"}
            </button>
          </div>
        )}
        {datosOt && (
          <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <Dato termino="N° OT">
              <span className="font-mono">{datosOt.ot.codigo}</span>
            </Dato>
            <Dato termino="Tipo">{TIPO_OT_LABELS[datosOt.ot.tipo]}</Dato>
            <Dato termino="Empresa">
              {datosOt.ot.empresa?.razonSocial} <span className="text-zinc-500">· {datosOt.ot.empresa?.ruc}</span>
            </Dato>
            <Dato termino="Estado">
              <EstadoBadge estado={datosOt.ot.estado} />
            </Dato>
          </dl>
        )}
      </section>

      {datosOt && (
        <>
          {/* 2. Detalle: RN-04 / RN-05 */}
          <section className={cardClass}>
            <div className="p-5 pb-4">
              <h2 className="text-base font-semibold text-black dark:text-zinc-50">
                {esEquipos ? "Equipos" : "Participantes"} a facturar{" "}
                <span className="text-sm font-normal text-zinc-500">({seleccionados.length})</span>
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                Marque cada ítem e ingrese su monto sin IGV, en {moneda === "PEN" ? "soles" : "dólares"}. Un ítem que
                ya está en otra factura no se puede volver a facturar.
              </p>
            </div>
            <div className="relative overflow-x-auto border-t border-black/[.06] dark:border-white/[.08]">
              <table className="min-w-full divide-y divide-black/[.06] dark:divide-white/[.08]">
                <thead className="bg-zinc-50/80 dark:bg-white/[.03]">
                  <tr>
                    <th scope="col" className={`${thClass} w-10`}>
                      <span className="sr-only">Facturar</span>
                    </th>
                    <th scope="col" className={thClass}>Código</th>
                    <th scope="col" className={thClass}>{esEquipos ? "Placa" : "Participante"}</th>
                    <th scope="col" className={thClass}>{esEquipos ? "Servicio" : "DNI"}</th>
                    <th scope="col" className={`${thClass} text-right`}>Monto sin IGV</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[.06] dark:divide-white/[.08]">
                  {datosOt.items.length === 0 && (
                    <tr>
                      <td colSpan={5} className={`${tdClass} text-center text-zinc-500`}>
                        La OT no tiene {esEquipos ? "equipos" : "participantes"}.
                      </td>
                    </tr>
                  )}
                  {datosOt.items.map((item) => {
                    const disponible = libre(item);
                    const marcado = item.id in seleccion;
                    const idMonto = `monto-${item.id}`;
                    return (
                      <tr key={item.id} className={disponible ? "" : "bg-zinc-50/60 text-zinc-500 dark:bg-white/[.02]"}>
                        <td className={tdClass}>
                          <input
                            type="checkbox"
                            checked={marcado}
                            disabled={!disponible}
                            onChange={(e) => alternar(item.id, e.target.checked)}
                            aria-label={`Facturar ${item.codigo}`}
                            className="h-4 w-4 accent-[#0b2a5b]"
                          />
                        </td>
                        <td className={`${tdClass} font-mono text-xs`}>{item.codigo}</td>
                        <td className={tdClass}>{item.tipo === "equipos" ? item.placa : item.nombre}</td>
                        <td className={tdClass}>
                          {item.tipo === "equipos" ? TIPO_SERVICIO_LABELS[item.tipoServicio as TipoServicio] : item.dni}
                          {item.tipo === "personas" && !item.aprobo && (
                            <span className="ml-2 text-xs text-amber-700 dark:text-amber-300">(no aprobó)</span>
                          )}
                        </td>
                        <td className={`${tdClass} text-right`}>
                          {disponible ? (
                            <>
                              <label htmlFor={idMonto} className="sr-only">
                                Monto de {item.codigo}
                              </label>
                              <input
                                id={idMonto}
                                inputMode="decimal"
                                value={seleccion[item.id] ?? ""}
                                disabled={!marcado}
                                aria-invalid={marcado && seleccion[item.id] !== "" && !montoValido(seleccion[item.id])}
                                onChange={(e) => setSeleccion((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                placeholder="0.00"
                                className={`${inputClass.replace("w-full", "w-32")} text-right tabular-nums`}
                              />
                            </>
                          ) : (
                            <span className="text-xs">En la factura {item.factura?.numero}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* 3. Cabecera: RF-24, RF-27 */}
          <section className={`${cardClass} p-5`}>
            <h2 className="text-base font-semibold text-black dark:text-zinc-50">Datos de la factura</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Field label="N° de factura" htmlFor="numero">
                <input
                  id="numero"
                  value={numero}
                  onChange={(e) => setNumero(e.target.value.toUpperCase())}
                  maxLength={30}
                  required
                  placeholder="F001-00000123"
                  className={`${inputClass} font-mono`}
                />
              </Field>
              <Field label="Fecha de factura" htmlFor="fecha">
                <input id="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} required className={inputClass} />
              </Field>
              <Field label="Moneda" htmlFor="moneda">
                <select id="moneda" value={moneda} onChange={(e) => setMoneda(e.target.value as Moneda)} className={inputClass}>
                  <option value="PEN">Soles (PEN)</option>
                  <option value="USD">Dólares (USD)</option>
                </select>
              </Field>
              {moneda === "USD" && (
                <Field label="Tipo de cambio (S/ por US$)" htmlFor="tipoCambio">
                  <input
                    id="tipoCambio"
                    inputMode="decimal"
                    value={tipoCambio}
                    onChange={(e) => setTipoCambio(e.target.value)}
                    placeholder="3.7500"
                    className={`${inputClass} tabular-nums`}
                  />
                </Field>
              )}
              {camposEditables.numeroServicio && (
                <Field label="N° de servicio" htmlFor="numeroServicio" optional>
                  <input
                    id="numeroServicio"
                    value={numeroServicio}
                    onChange={(e) => setNumeroServicio(e.target.value)}
                    maxLength={50}
                    className={inputClass}
                  />
                </Field>
              )}
              {camposEditables.numeroCotizacion && (
                <Field label="N° de cotización" htmlFor="numeroCotizacion" optional>
                  <input
                    id="numeroCotizacion"
                    value={numeroCotizacion}
                    onChange={(e) => setNumeroCotizacion(e.target.value)}
                    maxLength={50}
                    className={inputClass}
                  />
                </Field>
              )}
            </div>

            <fieldset className="mt-5">
              <legend className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Estado</legend>
              <div className="mt-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-zinc-700 dark:text-zinc-300">
                <Casilla etiqueta="Facturado" valor={facturado} onChange={setFacturado} />
                <Casilla etiqueta="Pagado" valor={pagado} onChange={setPagado} />
                <Casilla
                  etiqueta="Detracción pagada"
                  valor={totales.aplicaDetraccion && detraccionPagada}
                  onChange={setDetraccionPagada}
                  deshabilitado={!totales.aplicaDetraccion}
                  ayuda={totales.aplicaDetraccion ? undefined : "(no aplica)"}
                />
              </div>
            </fieldset>
          </section>

          {/* 4. Totales: RF-25, RF-26 */}
          <section aria-labelledby="titulo-totales" className={`${cardClass} p-5`}>
            <h2 id="titulo-totales" className="text-base font-semibold text-black dark:text-zinc-50">
              Totales
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Se calculan automáticamente: IGV {parametros.igvPorcentaje}% y detracción de {parametros.detraccionPorcentaje}%
              si el total supera {formatMonto(parametros.umbralDetraccionSoles, "PEN")}.
            </p>
            <dl className="mt-4 grid max-w-md gap-2 text-sm">
              <Fila termino="Subtotal" valor={formatMonto(totales.subtotal, moneda)} />
              <Fila termino={`IGV (${parametros.igvPorcentaje}%)`} valor={formatMonto(totales.igv, moneda)} />
              <Fila termino="Total" valor={formatMonto(totales.total, moneda)} fuerte />
              {moneda === "USD" && (
                <Fila
                  termino="Total en soles"
                  valor={totales.totalSoles === null ? "Ingrese el tipo de cambio" : formatMonto(totales.totalSoles, "PEN")}
                />
              )}
              <Fila
                termino="Detracción"
                valor={
                  totales.aplicaDetraccion && totales.montoDetraccion !== null
                    ? `${formatMonto(totales.montoDetraccion, "PEN")} (${parametros.detraccionPorcentaje}%)`
                    : "No aplica"
                }
              />
            </dl>
          </section>
        </>
      )}

      <div className="sticky bottom-0 -mx-4 flex justify-end gap-3 border-t border-black/[.08] bg-zinc-50/95 px-4 py-3 backdrop-blur dark:border-white/[.145] dark:bg-black/90 sm:-mx-6 sm:px-6">
        <Link href={factura ? `/facturas/${factura.id}` : "/facturas"} className={secondaryButtonClass}>
          Cancelar
        </Link>
        <button type="submit" disabled={pending || !datosOt} className={primaryButtonClass}>
          {factura ? (pending ? "Guardando…" : "Guardar cambios") : pending ? "Registrando…" : "Registrar factura"}
        </button>
      </div>
    </form>
  );
}

function Dato({ termino, children }: { termino: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500 dark:text-zinc-400">{termino}</dt>
      <dd className="mt-0.5 text-zinc-900 dark:text-zinc-100">{children}</dd>
    </div>
  );
}

function Fila({ termino, valor, fuerte }: { termino: string; valor: string; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${fuerte ? "border-t border-black/[.08] pt-2 dark:border-white/[.12]" : ""}`}>
      <dt className={fuerte ? "font-semibold text-zinc-900 dark:text-zinc-50" : "text-zinc-600 dark:text-zinc-400"}>{termino}</dt>
      <dd className={`tabular-nums ${fuerte ? "font-semibold text-black dark:text-zinc-50" : "text-zinc-900 dark:text-zinc-100"}`}>
        {valor}
      </dd>
    </div>
  );
}

function Casilla({
  etiqueta,
  valor,
  onChange,
  deshabilitado,
  ayuda,
}: {
  etiqueta: string;
  valor: boolean;
  onChange: (v: boolean) => void;
  deshabilitado?: boolean;
  ayuda?: string;
}) {
  return (
    <label className={`inline-flex items-center gap-2 ${deshabilitado ? "opacity-60" : ""}`}>
      <input
        type="checkbox"
        checked={valor}
        disabled={deshabilitado}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-[#0b2a5b]"
      />
      {etiqueta}
      {ayuda && <span className="text-xs text-zinc-500">{ayuda}</span>}
    </label>
  );
}
