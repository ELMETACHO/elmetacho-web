import { test } from "node:test";
import assert from "node:assert/strict";
import { formatoMillones, formatoUSD } from "./dinero.js";

test("formatoMillones abrevia desde un millón y no por debajo", () => {
  assert.equal(formatoMillones(123000000), "$1,23 M");
  assert.equal(formatoMillones(7540000000), "$75,4 M");
  assert.equal(formatoMillones(-470000000), "-$4,70 M");
  assert.equal(formatoMillones(37500000), "$375.000");
  assert.equal(formatoMillones(NaN), "—");
});
test("formatoUSD muestra dólares con dos decimales", () => {
  assert.equal(formatoUSD(123456), "US$ 1.234,56");
  assert.equal(formatoUSD(-12345), "-US$ 123,45");
  assert.equal(formatoUSD(undefined), "—");
});
