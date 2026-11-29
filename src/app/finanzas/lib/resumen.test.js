import { test } from "node:test";
import assert from "node:assert/strict";
import { resumenPorMes, esFriccion } from "./resumen.js";

const m = (fecha, monto, descripcion = "X") => ({ fecha, monto, descripcion });

test("suma ingreso y gasto por mes y calcula la retención", () => {
  const r = resumenPorMes([m("2026-01-03", 2000000), m("2026-01-10", -1800000), m("2026-02-01", 100)]);
  assert.equal(r.length, 2);
  assert.equal(r[0].mes, "2026-02");                         // el más reciente primero
  const enero = r.find((x) => x.mes === "2026-01");
  assert.equal(enero.ingreso, 2000000);
  assert.equal(enero.gasto, 1800000);
  assert.equal(enero.retencion, 0.1);
});
test("sin ingreso no hay retención (null, no NaN ni infinito)", () => {
  const [feb] = resumenPorMes([m("2026-02-01", -500)]);
  assert.equal(feb.retencion, null);
});
test("gastar más de lo que entra da retención negativa", () => {
  const [r] = resumenPorMes([m("2026-03-01", 1000), m("2026-03-02", -1500)]);
  assert.equal(r.retencion, -0.5);
});
test("la fricción se separa del gasto: GMF, comisiones, IVA, cambio", () => {
  assert.equal(esFriccion("GMF (4X1.000)"), true);           // así lo llama Global66
  assert.equal(esFriccion("IMPTO GOBIERNO 4X1000"), true);
  assert.equal(esFriccion("COMISION RETIRO CAJERO/CB"), true);
  assert.equal(esFriccion("Comisión por Retiro"), true);
  assert.equal(esFriccion("Costo Tipo Cambio"), true);
  assert.equal(esFriccion("ABONO INTERESES AHORROS"), false); // el interés que te pagan no es fricción
  const [r] = resumenPorMes([m("2026-03-01", 1000), m("2026-03-02", -300, "COMISION RETIRO CAJERO/CB"), m("2026-03-03", -200, "COMPRA EN TIENDA UNO")]);
  assert.equal(r.friccion, 300);
  assert.equal(r.gasto, 500);
});
test("lista vacía: sin meses", () => {
  assert.deepEqual(resumenPorMes([]), []);
});
