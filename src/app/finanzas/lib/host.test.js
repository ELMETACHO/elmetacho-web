import { test } from "node:test";
import assert from "node:assert/strict";
import { esHostFinanzas } from "./host.mjs";

test("finanzas.* muestra /finanzas; el resto de hosts no", () => {
  assert.equal(esHostFinanzas("finanzas.elmetacho.com"), true);
  assert.equal(esHostFinanzas("finanzas.localhost:3000"), true);
  assert.equal(esHostFinanzas("elmetacho.com"), false);
  assert.equal(esHostFinanzas("mlabs.elmetacho.com"), false);
  assert.equal(esHostFinanzas("xfinanzas.ejemplo.com"), false);
  assert.equal(esHostFinanzas(undefined), false);
});
