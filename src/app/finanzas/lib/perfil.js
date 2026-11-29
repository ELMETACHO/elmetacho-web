// perfil.js — valida el archivo de perfil (JSON en pesos) y lo normaliza a centavos enteros.
// Un perfil inválido no se guarda: se devuelven todos los errores, cada uno con la ruta del campo.
import { esFechaISO } from "./fechas.js";

export const MAX_BYTES_PERFIL = 1024 * 1024;
const TIPOS_CUENTA = ["liquida", "empresa", "inversion"];
const MONEDAS = ["COP", "USD"];
const ESTADOS = ["esperado", "confirmado", "cobrado"];

const esNum = (n) => typeof n === "number" && Number.isFinite(n);
const esEntero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const esTexto = (t, max) => typeof t === "string" && t.trim() !== "" && t.length <= max;
const centavos = (n) => Math.round(n * 100);

export function validarPerfil(crudo) {
  const errores = [];
  const err = (ruta, msg) => errores.push(`${ruta}: ${msg}`);
  if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) {
    return { ok: false, errores: ["El archivo no es un perfil (se esperaba un objeto JSON)."] };
  }
  if (crudo.version !== 1) err("version", "debe ser 1");
  if (!esFechaISO(crudo.fecha)) err("fecha", "debe ser una fecha AAAA-MM-DD válida");
  if (!esNum(crudo.tasaUsd) || crudo.tasaUsd <= 0) err("tasaUsd", "debe ser un número mayor que 0");

  // Recorre una lista, valida cada elemento con `f` y exige ids únicos.
  const lista = (nombre, f) => {
    const l = crudo[nombre];
    if (l === undefined) return [];
    if (!Array.isArray(l)) { err(nombre, "debe ser una lista"); return []; }
    const ids = new Set();
    const salida = [];
    l.forEach((x, i) => {
      const r = `${nombre}[${i}]`;
      if (!x || typeof x !== "object" || Array.isArray(x)) return err(r, "debe ser un objeto");
      if (!esTexto(x.id, 60)) return err(`${r}.id`, "debe ser un texto de 1 a 60 caracteres");
      if (ids.has(x.id)) return err(`${r}.id`, `«${x.id}» está repetido`);
      ids.add(x.id);
      if (!esTexto(x.nombre, 80)) return err(`${r}.nombre`, "debe ser un texto de 1 a 80 caracteres");
      const antes = errores.length;
      const item = f(x, r);
      if (errores.length === antes) salida.push(item);
    });
    return salida;
  };

  const moneda = (x, r) => { if (!MONEDAS.includes(x.moneda)) err(`${r}.moneda`, "debe ser COP o USD"); };
  const opcionalNoNegativo = (x, campo, r) => {
    if (x[campo] === undefined || x[campo] === null) return null;
    if (!esNum(x[campo]) || x[campo] < 0) { err(`${r}.${campo}`, "debe ser un número de 0 o más"); return null; }
    return centavos(x[campo]);
  };

  const cuentas = lista("cuentas", (x, r) => {
    if (!TIPOS_CUENTA.includes(x.tipo)) err(`${r}.tipo`, "debe ser liquida, empresa o inversion");
    moneda(x, r);
    if (!esNum(x.saldo)) err(`${r}.saldo`, "debe ser un número");
    return { id: x.id, nombre: x.nombre, tipo: x.tipo, moneda: x.moneda, saldo: centavos(x.saldo) };
  });

  const tarjetas = lista("tarjetas", (x, r) => {
    if (!esEntero(x.diaPago, 1, 31)) err(`${r}.diaPago`, "debe ser un entero de 1 a 31");
    return {
      id: x.id, nombre: x.nombre, diaPago: x.diaPago,
      deudaCOP: opcionalNoNegativo(x, "deudaCOP", r) ?? 0,
      deudaUSD: opcionalNoNegativo(x, "deudaUSD", r) ?? 0,
      gastoMensualCOP: opcionalNoNegativo(x, "gastoMensualCOP", r),
    };
  });

  const obligaciones = lista("obligaciones", (x, r) => {
    moneda(x, r);
    if (!esNum(x.monto) || x.monto <= 0) err(`${r}.monto`, "debe ser un número mayor que 0");
    if (!esEntero(x.dia, 1, 31)) err(`${r}.dia`, "debe ser un entero de 1 a 31");
    const cada = x.cadaMeses ?? 1;
    if (cada !== 1 && cada !== 2) err(`${r}.cadaMeses`, "debe ser 1 o 2");
    if (x.mesInicio !== undefined && x.mesInicio !== null && !esEntero(x.mesInicio, 1, 12)) err(`${r}.mesInicio`, "debe ser un entero de 1 a 12");
    return { id: x.id, nombre: x.nombre, monto: centavos(x.monto), moneda: x.moneda, dia: x.dia, cadaMeses: cada, mesInicio: x.mesInicio ?? null };
  });

  const cobros = lista("cobros", (x, r) => {
    moneda(x, r);
    if (!esNum(x.monto) || x.monto <= 0) err(`${r}.monto`, "debe ser un número mayor que 0");
    const fecha = x.fecha ?? null;
    if (fecha !== null && !esFechaISO(fecha)) err(`${r}.fecha`, "debe ser AAAA-MM-DD válida o null");
    const fMin = x.fechaMin ?? null, fMax = x.fechaMax ?? null;
    if (fMin !== null && !esFechaISO(fMin)) err(`${r}.fechaMin`, "debe ser AAAA-MM-DD válida");
    if (fMax !== null && !esFechaISO(fMax)) err(`${r}.fechaMax`, "debe ser AAAA-MM-DD válida");
    if (fMin && fMax && esFechaISO(fMin) && esFechaISO(fMax) && fMin > fMax) err(`${r}.fechaMin`, "no puede ser posterior a fechaMax");
    if (fecha && fMin && esFechaISO(fecha) && esFechaISO(fMin) && fecha < fMin) err(`${r}.fecha`, "no puede ser anterior a fechaMin");
    if (fecha && fMax && esFechaISO(fecha) && esFechaISO(fMax) && fecha > fMax) err(`${r}.fecha`, "no puede ser posterior a fechaMax");
    const montoMin = x.montoMin ?? null;
    if (montoMin !== null && (!esNum(montoMin) || montoMin <= 0 || (esNum(x.monto) && montoMin > x.monto))) err(`${r}.montoMin`, "debe ser mayor que 0 y no mayor que monto");
    const estado = x.estado ?? "esperado";
    if (!ESTADOS.includes(estado)) err(`${r}.estado`, "debe ser esperado, confirmado o cobrado");
    if (x.nota !== undefined && (typeof x.nota !== "string" || x.nota.length > 200)) err(`${r}.nota`, "debe ser un texto de hasta 200 caracteres");
    return {
      id: x.id, nombre: x.nombre, monto: centavos(x.monto), moneda: x.moneda, fecha,
      fechaMin: fMin, fechaMax: fMax, montoMin: montoMin === null ? null : centavos(montoMin),
      estado, nota: typeof x.nota === "string" ? x.nota : "",
    };
  });

  if (errores.length) return { ok: false, errores };
  return { ok: true, errores: [], perfil: { version: 1, fecha: crudo.fecha, tasaUsd: crudo.tasaUsd, cuentas, tarjetas, obligaciones, cobros } };
}
