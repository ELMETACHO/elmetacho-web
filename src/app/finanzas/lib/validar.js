// validar.js — el cuadre de saldos: un extracto solo entra al cálculo si cada fila encadena con la anterior
// y los totales del encabezado coinciden. Si se perdió o se corrió una cifra, se rechaza y se dice dónde.
import { formatoCOP } from "./dinero.js";

export function validarCuadre(e) {
  const errores = [];
  for (const campo of ["saldoInicial", "saldoFinal", "totalAbonos", "totalCargos"]) {
    if (!Number.isInteger(e[campo])) errores.push(`No encontré ${campo} en el encabezado del extracto.`);
  }
  if (errores.length) return { ok: false, errores };

  let anterior = e.saldoInicial, abonos = 0, cargos = 0;
  e.movimientos.forEach((m, i) => {
    if (anterior + m.monto !== m.saldo) {
      errores.push(`Fila ${i + 1} (${m.fecha} ${m.descripcion}): el saldo debía ser ${formatoCOP(anterior + m.monto)} y el extracto dice ${formatoCOP(m.saldo)}.`);
    }
    anterior = m.saldo;
    if (m.monto > 0) abonos += m.monto; else cargos -= m.monto;
  });
  if (anterior !== e.saldoFinal) errores.push(`El último saldo (${formatoCOP(anterior)}) no es el saldo final del extracto (${formatoCOP(e.saldoFinal)}).`);
  if (abonos !== e.totalAbonos) errores.push(`Los abonos suman ${formatoCOP(abonos)} y el extracto dice ${formatoCOP(e.totalAbonos)}.`);
  if (cargos !== e.totalCargos) errores.push(`Los cargos suman ${formatoCOP(cargos)} y el extracto dice ${formatoCOP(e.totalCargos)}.`);
  return { ok: errores.length === 0, errores };
}
