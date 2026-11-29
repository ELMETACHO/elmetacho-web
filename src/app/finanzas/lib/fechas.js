// fechas.js — fechas como texto AAAA-MM-DD. Todo en UTC y sin leer el reloj: «hoy» siempre llega de afuera.
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function esFechaISO(s) {
  const m = ISO.exec(String(s ?? ""));
  if (!m) return false;
  const [y, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(y, mes - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === mes - 1 && f.getUTCDate() === d;
}

const ms = (s) => { const m = ISO.exec(s); return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])); };

export const diasEntre = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const sumarDias = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
export const ultimoDiaDelMes = (anio, mes) => new Date(Date.UTC(anio, mes, 0)).getUTCDate();   // mes 1-12

// El día `dia` del mes; si el mes no lo tiene (31 de abril, 30 de febrero) cae en el último día.
export function fechaDeMes(anio, mes, dia) {
  const d = Math.min(dia, ultimoDiaDelMes(anio, mes));
  return `${anio}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export const fechaCorta = (s) => { const m = ISO.exec(s); return `${Number(m[3])} ${MESES[Number(m[2]) - 1]}`; };
export const nombreMes = (aaaamm) => MESES_LARGOS[Number(aaaamm.slice(5, 7)) - 1];
