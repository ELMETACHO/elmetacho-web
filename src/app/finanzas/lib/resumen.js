// resumen.js — números del mes: ingreso, gasto, retención y fricción.
// Rebanada 1: todavía NO descuenta las transferencias entre cuentas propias (llega en la rebanada 2),
// así que el ingreso y el gasto incluyen lo que mueves entre tus cuentas.
const FRICCION = /GMF|4X1000|IMPTO|\bIVA\b|COMISI[ÓO]N|COSTO TIPO CAMBIO|CUOTA (DE )?MANEJO|INTERESES (CORRIENTES|DE MORA)/i;

export const esFriccion = (descripcion) => FRICCION.test(String(descripcion ?? ""));

export function resumenPorMes(movimientos) {
  const meses = new Map();
  for (const m of movimientos) {
    const mes = m.fecha.slice(0, 7);
    const r = meses.get(mes) ?? { mes, ingreso: 0, gasto: 0, friccion: 0, movimientos: 0 };
    if (m.monto > 0) r.ingreso += m.monto;
    else {
      r.gasto -= m.monto;
      if (esFriccion(m.descripcion)) r.friccion -= m.monto;
    }
    r.movimientos++;
    meses.set(mes, r);
  }
  return [...meses.values()]
    .sort((a, b) => b.mes.localeCompare(a.mes))              // el más reciente primero
    .map((r) => ({ ...r, retencion: r.ingreso > 0 ? (r.ingreso - r.gasto) / r.ingreso : null }));
}
