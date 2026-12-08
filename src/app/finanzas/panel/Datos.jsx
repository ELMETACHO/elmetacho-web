"use client";
import { useState } from "react";
import { leerPdf } from "../lib/pdf-navegador.js";
import { procesarExtracto } from "../lib/procesar.js";
import { fusionar } from "../lib/fusionar.js";
import { mensajeErrorPdf } from "../lib/errores-pdf.js";
import { leerTextoPerfil } from "../lib/perfil-archivo.js";
import { borrarPerfil, borrarTodo, guardarMovimientos, guardarPerfil } from "../lib/almacen-idb.js";

function descargar(crudo) {
  const blob = new Blob([JSON.stringify(crudo, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `perfil-finanzas-${crudo.fecha}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Datos({ crudo, movs, alPerfil, alMovs }) {
  const [avisos, setAvisos] = useState([]);
  const [leyendo, setLeyendo] = useState(false);

  async function subirPerfil(e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    const r = leerTextoPerfil(await archivo.text().catch(() => null));
    if (!r.ok) return setAvisos([{ tipo: "error", texto: `${archivo.name}: no lo guardé.`, detalle: r.errores.slice(0, 8) }]);
    try {
      await guardarPerfil(r.crudo);
      alPerfil(r.crudo);
      setAvisos([{ tipo: "ok", texto: `Perfil cargado (del ${r.crudo.fecha}).` }]);
    } catch {
      alPerfil(r.crudo);
      setAvisos([{ tipo: "error", texto: "No pude guardar el perfil en este navegador (¿ventana privada?). Se ve, pero no queda." }]);
    }
  }

  async function subirExtractos(e) {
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
    } catch {
      nuevos.push({ tipo: "error", texto: "No pude guardar en este navegador (¿ventana privada?). Los números se ven, pero no quedan." });
    }
    alMovs(actuales);
    setAvisos(nuevos);
    setLeyendo(false);
  }

  async function borrar() {
    if (!confirm("¿Borrar el perfil y los movimientos guardados en este navegador?")) return;
    await borrarPerfil();
    await borrarTodo();
    alPerfil(null);
    alMovs([]);
    setAvisos([]);
  }

  const boton = "cursor-pointer rounded border border-black/30 px-3 py-2 text-sm font-medium";
  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <h2 className="font-bold">Perfil y extractos</h2>
      <p className="mt-1 text-xs opacity-70">Todo se lee aquí, en tu navegador. No se sube a ningún servidor.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className={boton}>
          Cargar perfil (.json)
          <input type="file" accept="application/json,.json" onChange={subirPerfil} className="hidden" />
        </label>
        {crudo && <button onClick={() => descargar(crudo)} className={boton}>Descargar perfil</button>}
        <label className={boton}>
          {leyendo ? "Leyendo…" : "Subir extractos (PDF)"}
          <input id="subir-extractos" type="file" accept="application/pdf" multiple onChange={subirExtractos} disabled={leyendo} className="hidden" />
        </label>
        <button onClick={borrar} className="text-sm underline opacity-60">Borrar todo</button>
      </div>
      {avisos.map((a, i) => (
        <div key={i} className={`mt-2 rounded p-3 text-sm ${a.tipo === "ok" ? "bg-green-100" : "bg-red-100"}`}>
          <p>{a.texto}</p>
          {a.detalle?.map((d, j) => <p key={j} className="mt-1 opacity-80">· {d}</p>)}
        </div>
      ))}
    </section>
  );
}
