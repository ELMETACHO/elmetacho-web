import { test } from "node:test";
import assert from "node:assert/strict";
import { permisoSubida } from "./subida.js";

test("subida: solo en la carpeta de la cuenta, con tipos y topes de Meta", () => {
  assert.deepEqual(permisoSubida("222", "dmatico/222/mapa.png"), { allowedContentTypes: ["image/png", "image/jpeg"], maximumSizeInBytes: 8 * 1024 * 1024, addRandomSuffix: true });
  assert.equal(permisoSubida("222", "dmatico/222/v.mp4").maximumSizeInBytes, 25 * 1024 * 1024);
  assert.equal(permisoSubida("222", "dmatico/999/mapa.png"), null);
  assert.equal(permisoSubida("222", "dmatico/222/../999/x.png"), null);
  assert.equal(permisoSubida("222", "dmatico/222/x.exe"), null);
  assert.equal(permisoSubida(null, "dmatico/222/x.png"), null);
});
