import { test } from "node:test";
import assert from "node:assert/strict";
import { esFechaISO, diasEntre, sumarDias, fechaDeMes, fechaCorta, nombreMes } from "./fechas.js";

test("esFechaISO acepta fechas reales y rechaza imposibles o mal escritas", () => {
  assert.equal(esFechaISO("2026-12-31"), true);
  assert.equal(esFechaISO("2028-02-29"), true);
  assert.equal(esFechaISO("2026-02-29"), false);
  assert.equal(esFechaISO("2026-13-01"), false);
  assert.equal(esFechaISO("2026-1-5"), false);
  assert.equal(esFechaISO(null), false);
  assert.equal(esFechaISO(20261231), false);
});
test("sumarDias y diasEntre cruzan meses, años y el 29 de febrero", () => {
  assert.equal(sumarDias("2026-11-28", 60), "2027-01-27");
  assert.equal(sumarDias("2028-02-28", 1), "2028-02-29");
  assert.equal(sumarDias("2026-01-01", -1), "2025-12-31");
  assert.equal(diasEntre("2026-11-28", "2027-01-27"), 60);
  assert.equal(diasEntre("2026-12-05", "2026-12-01"), -4);
});
test("fechaDeMes recorta al último día del mes", () => {
  assert.equal(fechaDeMes(2026, 4, 31), "2026-04-30");
  assert.equal(fechaDeMes(2026, 2, 30), "2026-02-28");
  assert.equal(fechaDeMes(2028, 2, 30), "2028-02-29");
  assert.equal(fechaDeMes(2026, 12, 5), "2026-12-05");
});
test("fechaCorta y nombreMes hablan español", () => {
  assert.equal(fechaCorta("2026-12-05"), "5 dic");
  assert.equal(nombreMes("2026-08"), "agosto");
});
