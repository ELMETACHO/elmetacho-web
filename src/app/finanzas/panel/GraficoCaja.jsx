"use client";
import { useMemo, useState } from "react";
import { lineaCaja } from "../lib/grafico.js";
import { formatoCOP, formatoMillones } from "../lib/dinero.js";
import { diasEntre, fechaCorta, sumarDias } from "../lib/fechas.js";

const AZUL = "#2a78d6", ROJO = "#e34948";

export default function GraficoCaja({ proy, perfil, ajustes, alCambiar, prudente, alPrudente }) {
  const g = useMemo(() => lineaCaja(proy.dias), [proy]);
  const [sel, setSel] = useState(null);
  const dia = sel === null ? proy.peorDia : proy.dias[sel];
  const mover = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSel(g.indiceEn(((e.clientX - r.left) / r.width) * g.ancho));
  };
  const pendientes = perfil.cobros.filter((c) => c.estado !== "cobrado");
  const hoy = proy.dias[0].fecha;
  const montoCOP = (c) => (c.moneda === "USD" ? c.monto * perfil.tasaUsd : c.monto);
  const resumen = proy.diasEnRojo
    ? `Peor día: ${fechaCorta(proy.peorDia.fecha)} (${formatoCOP(proy.peorDia.saldo)}) · ${proy.diasEnRojo} días en rojo`
    : "Sin días en rojo";

  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="font-bold">Tu caja en {proy.dias.length - 1} días</h2>
        <p className="text-xs opacity-70">{resumen}</p>
      </div>

      <svg
        viewBox={`0 0 ${g.ancho} ${g.alto}`} className="mt-2 w-full touch-pan-y" role="img"
        aria-label={`Saldo líquido diario proyectado. ${resumen}.`}
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}
      >
        {g.ejeY.map((t) => (
          <g key={t.valor}>
            <line x1={g.margen.l} x2={g.ancho - g.margen.r} y1={t.y} y2={t.y} stroke={t.valor === 0 ? "#888" : "#ddd"} strokeWidth={t.valor === 0 ? 1.2 : 1} />
            <text x={g.margen.l - 6} y={t.y + 4} textAnchor="end" fontSize="11" fill="#666">{formatoMillones(t.valor)}</text>
          </g>
        ))}
        {g.segmentos.map((s, i) => (
          <g key={i}>
            <path d={s.area} fill={s.negativo ? ROJO : AZUL} opacity="0.12" />
            <path d={s.linea} fill="none" stroke={s.negativo ? ROJO : AZUL} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
        {g.ejeX.map((t) => (
          <text key={t.fecha} x={t.x} y={g.alto - 6} textAnchor="middle" fontSize="11" fill="#666">{fechaCorta(t.fecha)}</text>
        ))}
        {sel !== null && (
          <g>
            <line x1={g.puntos[sel].x} x2={g.puntos[sel].x} y1={g.margen.t} y2={g.alto - g.margen.b} stroke="#999" strokeDasharray="3 3" />
            <circle cx={g.puntos[sel].x} cy={g.puntos[sel].y} r="4" fill={g.puntos[sel].saldo < 0 ? ROJO : AZUL} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>

      <p className="min-h-5 text-sm">
        {fechaCorta(dia.fecha)}: <b className={dia.saldo < 0 ? "text-red-700" : ""}>{formatoCOP(dia.saldo)}</b>
        {dia.eventos.length > 0 && <span className="opacity-70"> · {dia.eventos.map((e) => `${e.tipo === "entrada" ? "+" : "−"} ${e.nombre}`).join(", ")}</span>}
      </p>
      <div className="mt-1 flex gap-4 text-xs opacity-70">
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: AZUL }} /> Saldo positivo</span>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: ROJO }} /> Saldo negativo</span>
      </div>

      <div className="mt-3 flex flex-col gap-2 border-t border-black/10 pt-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={prudente} onChange={(e) => alPrudente(e.target.checked)} />
          Ser prudente (usar el monto mínimo de cada cobro)
        </label>
        {pendientes.length === 0 && <p className="text-sm opacity-70">No tienes cobros pendientes en el perfil.</p>}
        {pendientes.map((c) => {
          const aj = ajustes[c.id] ?? {};
          const fecha = aj.fecha ?? c.fecha;
          const rango = c.fechaMin && c.fechaMax;
          const monto = prudente && c.montoMin !== null ? (c.moneda === "USD" ? c.montoMin * perfil.tasaUsd : c.montoMin) : montoCOP(c);
          return (
            <div key={c.id} className="rounded bg-black/5 p-2 text-sm">
              <label className="flex flex-wrap items-center gap-2">
                <input type="checkbox" checked={aj.activo !== false} onChange={(e) => alCambiar(c.id, { activo: e.target.checked })} />
                <span className="font-medium">{c.nombre}</span>
                <span className="opacity-70">{formatoMillones(monto)}</span>
              </label>
              {c.nota && <p className="ml-6 text-xs opacity-60">{c.nota}</p>}
              <div className="ml-6 mt-1 flex items-center gap-2 text-xs">
                {rango ? (
                  <>
                    <span className="opacity-70">Llega el</span>
                    <input
                      type="range" min="0" max={diasEntre(c.fechaMin, c.fechaMax)} step="1" className="flex-1"
                      value={diasEntre(c.fechaMin, fecha ?? c.fechaMin)}
                      onChange={(e) => alCambiar(c.id, { fecha: sumarDias(c.fechaMin, Number(e.target.value)) })}
                    />
                    <b className="min-w-12">{fecha ? fechaCorta(fecha) : "—"}</b>
                  </>
                ) : (
                  <>
                    <span className="opacity-70">{fecha && fecha < hoy ? "Fecha vencida:" : "Llega el"}</span>
                    <input type="date" value={fecha ?? ""} onChange={(e) => alCambiar(c.id, { fecha: e.target.value || null })} className="rounded border border-black/30 px-1" />
                    {!fecha && <span className="opacity-60">sin fecha: no entra a la proyección</span>}
                  </>
                )}
              </div>
            </div>
          );
        })}
        {proy.sinEstimar.length > 0 && <p className="text-xs opacity-70">Sin estimar el gasto del próximo mes de: {proy.sinEstimar.join(", ")}. Agrega «gastoMensualCOP» en el perfil.</p>}
      </div>
    </section>
  );
}
