import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leerTextoPerfil } from "./perfil-archivo.js";

const EJEMPLO = readFileSync(new URL("../../../../docs/finanzas/perfil.ejemplo.json", import.meta.url), "utf8");

test("un archivo de perfil válido devuelve el perfil normalizado y el crudo en pesos", () => {
  const r = leerTextoPerfil(EJEMPLO);
  assert.equal(r.ok, true);
  assert.equal(r.perfil.cuentas[0].saldo, 50000000);
  assert.equal(r.crudo.cuentas[0].saldo, 500000);
});
test("un JSON roto o que no es un perfil da errores claros y no guarda nada", () => {
  assert.deepEqual(leerTextoPerfil("{no es json").errores, ["El archivo no es un JSON válido."]);
  assert.equal(leerTextoPerfil("[1,2]").ok, false);
  assert.equal(leerTextoPerfil("{}").ok, false);
  assert.equal(leerTextoPerfil(undefined).ok, false);
});
test("más de 1 MB se rechaza sin intentar leerlo", () => {
  const grande = JSON.stringify({ version: 1, relleno: "x".repeat(1024 * 1024 + 10) });
  assert.match(leerTextoPerfil(grande).errores[0], /pesa más de 1 MB/);
});
test("código dentro del archivo es solo texto: no se ejecuta ni se conserva", () => {
  const p = JSON.parse(EJEMPLO);
  p.cuentas[0].nombre = "<img src=x onerror=alert(1)>";
  p.cuentas[0].__proto__ = { admin: true };
  const r = leerTextoPerfil(JSON.stringify(p));
  assert.equal(r.ok, true);
  assert.equal(r.perfil.cuentas[0].nombre, "<img src=x onerror=alert(1)>");   // se muestra como texto; React lo escapa
  assert.equal({}.admin, undefined);
});
