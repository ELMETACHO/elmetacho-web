import { test } from "node:test";
import assert from "node:assert/strict";
import { aCentavos, esMonto, formatoCOP } from "./dinero.js";

test("aCentavos entiende los montos del extracto", () => {
  assert.equal(aCentavos("1,234,567.89"), 123456789);
  assert.equal(aCentavos("-12,345.67"), -1234567);
  assert.equal(aCentavos(".96"), 96);
  assert.equal(aCentavos("-0.50"), -50);
  assert.equal(aCentavos("9,876,543.21"), 987654321);
});
test("aCentavos rechaza lo que no es un monto", () => {
  assert.equal(aCentavos(""), null);
  assert.equal(aCentavos("-"), null);
  assert.equal(aCentavos("abc"), null);
  assert.equal(aCentavos(null), null);
});
test("esMonto exige dos decimales (así no confunde '66' ni '1,055,283')", () => {
  assert.equal(esMonto(".96"), true);
  assert.equal(esMonto("-12,345.67"), true);
  assert.equal(esMonto("66"), false);
  assert.equal(esMonto("1,055,283"), false);
  assert.equal(esMonto("2026/09/30"), false);
});
test("formatoCOP muestra pesos enteros con puntos", () => {
  assert.equal(formatoCOP(-1234567), "-$12.346");           // $12.345,67 se redondea al peso
  assert.equal(formatoCOP(987654321), "$9.876.543");
  assert.equal(formatoCOP(0), "$0");
  assert.equal(formatoCOP(NaN), "—");
});
