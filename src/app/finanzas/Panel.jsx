"use client";
import { useEffect, useState } from "react";
import { leerPdf } from "./lib/pdf-navegador.js";
import { procesarExtracto } from "./lib/procesar.js";
import { fusionar } from "./lib/fusionar.js";
import { resumenPorMes } from "./lib/resumen.js";
import { formatoCOP } from "./lib/dinero.js";
import { mensajeErrorPdf } from "./lib/errores-pdf.js";
import { borrarTodo, guardarMovimientos, leerMovimientos } from "./lib/almacen-idb.js";

export default function Panel() {
  const [movs, setMovs] = useState(null);
  const [avisos, setAvisos] = useState([]);
  const [leyendo, setLeyendo] = useState(false);

  useEffect(() => { leerMovimientos().then(setMovs).catch(() => setMovs([])); }, []);

  async function subir(e) {
    const archivos = [...e.target.files];
    e.target.value = "";
    if (!archivos.length) return;
    setLeyendo(true);
    let actuales = movs ?? [];
    const nuevos = [];
    for (const archivo of archivos) {
      try {
        const r = procesarExtracto(await leerPdf(archivo));
        if (r.estado === "ok") {
          const f = fusionar(actuales, r.extracto.movimientos);
          actuales = f.movimientos;
          nuevos.push({ tipo: "ok", texto: `${archivo.name}: ${f.agregados} movimientos nuevos, ${f.repetidos} ya estaban.` });
        } else {
          const rechazado = r.estado === "rechazado";
          nuevos.push({ tipo: r.estado, texto: `${archivo.name}: ${rechazado ? "no cuadra con sus saldos, no lo guardé." : "no sé leer este PDF."}`, detalle: r.errores.slice(0, 5) });
        }
      } catch (err) {
        nuevos.push({ tipo: "error", texto: `${archivo.name}: ${mensajeErrorPdf(err)}` });
      }
    }
    try {
      await guardarMovimientos(actuales);
      setMovs(actuales);
    } catch {
      nuevos.push({ tipo: "error", texto: "No pude guardar en este navegador (¿ventana privada?). Los números se ven, pero no quedan." });
      setMovs(actuales);
    }
    setAvisos(nuevos);
    setLeyendo(false);
  }

  async function borrar() {
    if (!confirm("¿Borrar todos los movimientos guardados en este navegador?")) return;
    await borrarTodo();
    setMovs([]);
    setAvisos([]);
  }

  const meses = movs ? resumenPorMes(movs) : [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Finanzas</h1>
      <p className="rounded bg-yellow-100 p-3 text-sm">
        Por ahora cuento como ingreso y gasto lo que mueves entre tus propias cuentas (Nequi, Global66) y el pago de la tarjeta. Eso se descuenta en la siguiente etapa.
      </p>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-black/40 p-6 text-center">
        <span className="text-lg font-bold">{leyendo ? "Leyendo…" : "Sube tus extractos de ahorros de Bancolombia (PDF)"}</span>
        <span className="text-sm opacity-70">Se leen aquí, en tu navegador. No se suben a ningún servidor.</span>
        <input id="subir-extractos" type="file" accept="application/pdf" multiple onChange={subir} disabled={leyendo} className="hidden" />
      </label>

      {avisos.map((a, i) => (
        <div key={i} className={`rounded p-3 text-sm ${a.tipo === "ok" ? "bg-green-100" : "bg-red-100"}`}>
          <p>{a.texto}</p>
          {a.detalle?.map((d, j) => <p key={j} className="mt-1 opacity-80">· {d}</p>)}
        </div>
      ))}

      {movs === null ? <p>Cargando…</p> : meses.length === 0 ? <p>Todavía no hay movimientos. Sube un extracto.</p> : (
        <div className="flex flex-col gap-2">
          {meses.map((m) => (
            <div key={m.mes} className="rounded-lg border border-black/20 bg-white p-3">
              <p className="font-bold">{m.mes}</p>
              <p>Entró {formatoCOP(m.ingreso)} · Salió {formatoCOP(m.gasto)}</p>
              <p className={m.retencion !== null && m.retencion < 0 ? "font-bold text-[#E10600]" : ""}>
                Retención: {m.retencion === null ? "—" : `${(m.retencion * 100).toFixed(0)} %`}
              </p>
              <p className="text-sm opacity-70">Fricción (comisiones, impuestos): {formatoCOP(m.friccion)}</p>
            </div>
          ))}
          <button onClick={borrar} className="self-start text-sm underline opacity-60">Borrar lo guardado en este navegador</button>
        </div>
      )}
    </div>
  );
}
