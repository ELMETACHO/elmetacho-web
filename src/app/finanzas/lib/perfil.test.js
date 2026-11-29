import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";

const con = (cambio) => { const p = perfilEjemplo(); cambio(p); return validarPerfil(p); };

test("el perfil de ejemplo es válido y queda en centavos", () => {
  const r = validarPerfil(perfilEjemplo());
  assert.equal(r.ok, true);
  assert.deepEqual(r.errores, []);
  assert.equal(r.perfil.cuentas[0].saldo, 50000000);
  assert.equal(r.perfil.cuentas[1].saldo, 10000);            // 100 USD = 10.000 centavos de dólar
  assert.equal(r.perfil.cobros[0].montoMin, 40000);
  assert.equal(r.perfil.cobros[1].fecha, null);
  assert.equal(r.perfil.obligaciones[1].cadaMeses, 2);
  assert.equal(r.perfil.tarjetas[0].gastoMensualCOP, 60000000);
});
test("no es un objeto: un solo error claro", () => {
  for (const malo of [null, [], "texto", 5, undefined]) {
    const r = validarPerfil(malo);
    assert.equal(r.ok, false);
    assert.equal(r.errores.length, 1);
  }
});
test("version, fecha y tasa del dólar son obligatorias", () => {
  const r = con((p) => { p.version = 2; p.fecha = "2026-02-30"; p.tasaUsd = 0; });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /version: debe ser 1/);
  assert.match(r.errores.join("\n"), /fecha: debe ser una fecha/);
  assert.match(r.errores.join("\n"), /tasaUsd/);
});
test("cada error lleva la ruta del campo", () => {
  const r = con((p) => { p.cuentas[0].tipo = "otra"; p.obligaciones[0].dia = 32; p.cobros[0].moneda = "EUR"; });
  assert.match(r.errores.join("\n"), /cuentas\[0\]\.tipo/);
  assert.match(r.errores.join("\n"), /obligaciones\[0\]\.dia/);
  assert.match(r.errores.join("\n"), /cobros\[0\]\.moneda/);
});
test("ids repetidos dentro de una lista se rechazan", () => {
  const r = con((p) => { p.cuentas[1].id = "ahorros"; });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /cuentas\[1\]\.id: «ahorros» está repetido/);
});
test("montos: las obligaciones y cobros deben ser positivos; el saldo líquido puede ser negativo", () => {
  const mal = con((p) => { p.obligaciones[0].monto = -5; p.cobros[1].monto = 0; });
  assert.match(mal.errores.join("\n"), /obligaciones\[0\]\.monto/);
  assert.match(mal.errores.join("\n"), /cobros\[1\]\.monto/);
  const sobregiro = con((p) => { p.cuentas[0].saldo = -200000; });
  assert.equal(sobregiro.ok, true);
});
test("cobros: fechas imposibles, rango incoherente y monto mínimo mayor que el esperado", () => {
  const r = con((p) => { p.cobros[0].fecha = "2026-12-32"; p.cobros[0].fechaMin = "2026-12-26"; p.cobros[0].fechaMax = "2026-12-25"; p.cobros[0].montoMin = 900; });
  assert.match(r.errores.join("\n"), /cobros\[0\]\.fecha/);
  assert.match(r.errores.join("\n"), /fechaMin: no puede ser posterior a fechaMax/);
  assert.match(r.errores.join("\n"), /montoMin/);
});
test("cobros: la fecha debe caer dentro de su rango", () => {
  const r = con((p) => { p.cobros[0].fecha = "2026-12-30"; });
  assert.match(r.errores.join("\n"), /cobros\[0\]\.fecha: no puede ser posterior a fechaMax/);
});
test("estado inválido se rechaza y el estado ausente es 'esperado'", () => {
  assert.equal(con((p) => { p.cobros[0].estado = "pagado"; }).ok, false);
  const r = con((p) => { delete p.cobros[1].estado; });
  assert.equal(r.perfil.cobros[1].estado, "esperado");
});
test("cadaMeses solo puede ser 1 o 2 y mesInicio de 1 a 12", () => {
  assert.equal(con((p) => { p.obligaciones[1].cadaMeses = 3; }).ok, false);
  assert.equal(con((p) => { p.obligaciones[1].mesInicio = 13; }).ok, false);
  assert.equal(con((p) => { p.obligaciones[1].mesInicio = 12; }).ok, true);
});
test("las listas ausentes se toman vacías y una lista que no es lista se rechaza", () => {
  const r = con((p) => { delete p.tarjetas; delete p.cobros; });
  assert.equal(r.ok, true);
  assert.deepEqual(r.perfil.tarjetas, []);
  assert.equal(con((p) => { p.cuentas = {}; }).ok, false);
});
test("un texto de nombre vacío o larguísimo se rechaza y un campo extra se ignora", () => {
  assert.equal(con((p) => { p.cuentas[0].nombre = ""; }).ok, false);
  assert.equal(con((p) => { p.cuentas[0].nombre = "x".repeat(81); }).ok, false);
  const r = con((p) => { p.campoRaro = { malo: true }; p.cuentas[0].extra = "<script>"; });
  assert.equal(r.ok, true);
  assert.equal(r.perfil.campoRaro, undefined);
  assert.equal(r.perfil.cuentas[0].extra, undefined);
});
