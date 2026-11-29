import { barras } from "../lib/grafico.js";
import { nombreMes } from "../lib/fechas.js";

const AZUL = "#2a78d6", ROJO = "#e34948";

export default function Retencion({ retenciones }) {
  const medidas = retenciones.filter((r) => r.retencion !== null);
  const items = medidas.map((r) => ({ etiqueta: nombreMes(r.mes).slice(0, 3), valor: Math.round(r.retencion * 100) }));
  const g = barras(items);
  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <h2 className="font-bold">Retención por mes</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm opacity-70">Sube un extracto para ver cuánto retienes cada mes.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${g.ancho} ${g.alto}`} className="mt-2 w-full" role="img" aria-label={`Retención por mes: ${items.map((i) => `${i.etiqueta} ${i.valor} %`).join(", ")}.`}>
            {g.ejeY.map((t) => (
              <g key={t.valor}>
                <line x1="40" x2={g.ancho - 8} y1={t.y} y2={t.y} stroke={t.valor === 0 ? "#888" : "#ddd"} />
                <text x="34" y={t.y + 4} textAnchor="end" fontSize="11" fill="#666">{t.valor} %</text>
              </g>
            ))}
            {g.barras.map((b) => (
              <g key={b.etiqueta}>
                <rect x={b.x} y={b.y} width={b.ancho} height={Math.max(b.alto, 1)} rx="3" fill={b.negativo ? ROJO : AZUL} />
                <text x={b.centro} y={g.alto - 6} textAnchor="middle" fontSize="11" fill="#666">{b.etiqueta}</text>
                <text x={b.centro} y={b.negativo ? b.y + b.alto + 12 : b.y - 4} textAnchor="middle" fontSize="11" fill="#333">{b.valor} %</text>
              </g>
            ))}
          </svg>
          <p className="mt-1 text-xs opacity-60">Todavía incluye lo que mueves entre tus propias cuentas y el pago de la tarjeta; eso se descuenta en una etapa siguiente.</p>
        </>
      )}
    </section>
  );
}
