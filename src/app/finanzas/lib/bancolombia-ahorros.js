// bancolombia-ahorros.js — lee el extracto de la cuenta de ahorros de Bancolombia a partir de sus filas (filas.js).
// Cada movimiento tiene valor y saldo al final de la fila; el cuadre de saldos (validar.js) confirma que no se perdió nada.
import { aCentavos, esMonto } from "./dinero.js";
import { textoFila } from "./filas.js";

const X_MONTOS = 400;   // desde esta x empiezan las columnas VALOR y SALDO
const X_DESCRIPCION = 60;

const iso = (a, m, d) => `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function primerMontoDe(filas, etiqueta) {
  const fila = filas.find((f) => textoFila(f).startsWith(etiqueta));
  const celda = fila?.find((c) => esMonto(c.str));
  return celda ? aCentavos(celda.str) : null;
}

// Las fechas del extracto vienen sin año ("1/07"): el año es el del periodo en que cae el día.
function fechaConAnio(dia, mes, desde, hasta) {
  for (let a = Number(desde.slice(0, 4)); a <= Number(hasta.slice(0, 4)); a++) {
    const f = iso(a, mes, dia);
    if (f >= desde && f <= hasta) return f;
  }
  return iso(hasta.slice(0, 4), mes, dia);
}

export function leerBancolombiaAhorros(filas) {
  const textos = filas.map(textoFila);
  if (!textos.some((t) => t.includes("CUENTA DE AHORROS"))) {
    return { ok: false, error: "No parece un extracto de ahorros de Bancolombia (no dice «CUENTA DE AHORROS»)." };
  }
  const p = textos.map((t) => t.match(/DESDE:\s*(\d{4})\/(\d{2})\/(\d{2})\s*HASTA:\s*(\d{4})\/(\d{2})\/(\d{2})/)).find(Boolean);
  if (!p) return { ok: false, error: "No encontré el periodo del extracto (DESDE / HASTA)." };
  const desde = `${p[1]}-${p[2]}-${p[3]}`, hasta = `${p[4]}-${p[5]}-${p[6]}`;
  const numero = textos.map((t) => t.match(/N[ÚU]MERO\s+(\d{6,})/)).find(Boolean)?.[1];
  const cuenta = `bancolombia-ahorros-${numero ? numero.slice(-4) : "sin-numero"}`;

  const movimientos = [];
  const repeticiones = new Map();   // movimientos idénticos el mismo día (ida y vuelta con Nequi) llevan su número de orden en la clave
  for (const fila of filas) {
    const f = fila[0]?.str.match(/^(\d{1,2})\/(\d{2})$/);
    if (!f) continue;
    const montos = fila.filter((c) => c.x >= X_MONTOS && esMonto(c.str));
    if (montos.length < 2) continue;                       // sin valor y saldo no es un movimiento
    const monto = aCentavos(montos.at(-2).str), saldo = aCentavos(montos.at(-1).str);
    const descripcion = fila.filter((c) => c.x > X_DESCRIPCION && c.x < X_MONTOS).map((c) => c.str).join(" ");
    const fecha = fechaConAnio(Number(f[1]), Number(f[2]), desde, hasta);
    const base = `${cuenta}|${fecha}|${monto}|${saldo}|${descripcion}`;
    const orden = repeticiones.get(base) ?? 0;
    repeticiones.set(base, orden + 1);
    movimientos.push({ clave: `${base}|${orden}`, cuenta, fecha, descripcion, monto, saldo, moneda: "COP" });
  }

  return {
    ok: true,
    extracto: {
      id: `${cuenta}|${desde}|${hasta}`,
      fuente: "bancolombia-ahorros", cuenta, desde, hasta,
      saldoInicial: primerMontoDe(filas, "SALDO ANTERIOR"),
      saldoFinal: primerMontoDe(filas, "SALDO ACTUAL"),
      totalAbonos: primerMontoDe(filas, "TOTAL ABONOS"),
      totalCargos: primerMontoDe(filas, "TOTAL CARGOS"),
      movimientos,
    },
  };
}
