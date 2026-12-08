import { test } from "node:test";
import assert from "node:assert/strict";
import { extractoSintetico } from "./pruebas/extracto-sintetico.js";
import { procesarExtracto } from "./procesar.js";
import { validarCuadre } from "./validar.js";
import { agruparFilas } from "./filas.js";
import { leerBancolombiaAhorros } from "./bancolombia-ahorros.js";

const MOVS = [
  ["2/01", "ABONO INTERESES AHORROS", 96],
  ["2/01", "COMPRA INTL SERVICIO UNO", -1234567],
  ["3/01", "TRANSF DE PERSONA UNO", 50000000],
  ["3/01", "PAGO DE TERC EMPRESA 66", -1500000],
  ["15/02", "COMPRA EN TIENDA UNO", -1000000],
  ["28/03", "COMISION RETIRO CAJERO/CB", -190000],
];
const sintetico = (extra = {}) => extractoSintetico({ saldoInicial: 50000000, movs: MOVS, ...extra });

test("lee un extracto bien formado: periodo, cuenta, saldos y movimientos", () => {
  const { extracto } = leerBancolombiaAhorros(agruparFilas(sintetico().paginas));
  assert.equal(extracto.cuenta, "bancolombia-ahorros-1234");
  assert.equal(extracto.desde, "2026-01-01");
  assert.equal(extracto.hasta, "2026-03-31");
  assert.equal(extracto.saldoInicial, 50000000);
  assert.equal(extracto.movimientos.length, 6);
  assert.deepEqual(extracto.movimientos[1], {
    clave: "bancolombia-ahorros-1234|2026-01-02|-1234567|48765529|COMPRA INTL SERVICIO UNO|0",
    cuenta: "bancolombia-ahorros-1234", fecha: "2026-01-02", descripcion: "COMPRA INTL SERVICIO UNO",
    monto: -1234567, saldo: 48765529, moneda: "COP",
  });
});

test("un extracto que cuadra queda 'ok'", () => {
  const r = procesarExtracto(sintetico().paginas);
  assert.equal(r.estado, "ok");
  assert.deepEqual(r.errores, []);
});

test("si falta una fila el extracto se rechaza y dice dónde se rompe", () => {
  const { paginas } = sintetico();
  // Quita del PDF la fila de las 3/01 "TRANSF DE PERSONA UNO" (cualquier celda cuyo y coincida con ella).
  const fila = paginas[0].find((c) => c.str === "PERSONA");
  const y = fila.y;
  paginas[0] = paginas[0].filter((c) => c.y !== y);
  const r = procesarExtracto(paginas);
  assert.equal(r.estado, "rechazado");
  assert.match(r.errores.join("\n"), /Fila 3 \(2026-01-03 PAGO DE TERC EMPRESA 66\)/);
  assert.match(r.errores.join("\n"), /abonos suman/);
});

test("no confunde 'EMPRESA 66' con un monto (el 66 de la descripción no cuenta)", () => {
  const { extracto } = leerBancolombiaAhorros(agruparFilas(sintetico().paginas));
  assert.equal(extracto.movimientos[3].descripcion, "PAGO DE TERC EMPRESA 66");
  assert.equal(extracto.movimientos[3].monto, -1500000);
});

test("el año sale del periodo, también si el extracto cruza de diciembre a enero", () => {
  const e = extractoSintetico({ desde: "2026/12/31", hasta: "2027/03/31", saldoInicial: 1000000, movs: [["31/12", "COMPRA UNO", -100], ["5/01", "COMPRA DOS", -200]] });
  const { extracto } = leerBancolombiaAhorros(agruparFilas(e.paginas));
  assert.deepEqual(extracto.movimientos.map((m) => m.fecha), ["2026-12-31", "2027-01-05"]);
  assert.equal(procesarExtracto(e.paginas).estado, "ok");
});

test("un extracto sin movimientos pero con saldos iguales es válido", () => {
  const e = extractoSintetico({ saldoInicial: 500, movs: [] });
  assert.equal(procesarExtracto(e.paginas).estado, "ok");
});

test("un PDF que no es de ahorros de Bancolombia queda 'desconocido', sin romper", () => {
  const r = procesarExtracto([[{ str: "Otra cosa", x: 1, y: 1 }]]);
  assert.equal(r.estado, "desconocido");
  assert.match(r.errores[0], /CUENTA DE AHORROS/);
  assert.equal(procesarExtracto([]).estado, "desconocido");
});

test("validarCuadre exige los cuatro números del encabezado", () => {
  const r = validarCuadre({ saldoInicial: null, saldoFinal: 1, totalAbonos: 0, totalCargos: 0, movimientos: [] });
  assert.equal(r.ok, false);
  assert.match(r.errores[0], /saldoInicial/);
});

test("validarCuadre detecta un saldo final que no es el del último movimiento", () => {
  const r = validarCuadre({ saldoInicial: 100, saldoFinal: 999, totalAbonos: 0, totalCargos: 50, movimientos: [{ fecha: "2026-01-01", descripcion: "X", monto: -50, saldo: 50 }] });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /no es el saldo final/);
});
