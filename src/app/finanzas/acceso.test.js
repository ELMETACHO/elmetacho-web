import { test } from "node:test";
import assert from "node:assert/strict";
import { almacenMemoria } from "../admin/lib/almacen-memoria.js";
import { firmarSesion } from "../admin/lib/sesion.js";
import { entrar, sesionFinanzasValida, cookieFinanzas } from "./acceso.js";

const T0 = Date.UTC(2026, 10, 28);
const base = (almacen, intento) => ({ almacen, ip: "1.1.1.1", intento, clave: "clave-buena", ahoraMs: T0, seguro: true });
const valorDe = (cookie) => cookie.split(";")[0].split("=")[1];

test("con la clave correcta abre sesión y la cookie vale en finanzas", async () => {
  const r = await entrar(base(almacenMemoria(), "clave-buena"));
  assert.equal(r.status, 200);
  assert.match(r.cookie, /^finanzas_sesion=.+; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000$/);
  assert.equal(sesionFinanzasValida(valorDe(r.cookie), "clave-buena", T0 + 864e5), true);
});
test("clave mala: 401 sin cookie; a los 5 fallos bloquea 15 minutos aunque luego acierte", async () => {
  const almacen = almacenMemoria();
  for (let i = 0; i < 5; i++) assert.equal((await entrar(base(almacen, "mala"))).status, 401);
  const r = await entrar(base(almacen, "clave-buena"));
  assert.equal(r.status, 429);
  assert.equal(r.cookie, undefined);
});
test("acertar limpia los intentos fallidos", async () => {
  const almacen = almacenMemoria();
  for (let i = 0; i < 4; i++) await entrar(base(almacen, "mala"));
  assert.equal((await entrar(base(almacen, "clave-buena"))).status, 200);
  for (let i = 0; i < 4; i++) assert.equal((await entrar(base(almacen, "mala"))).status, 401);
});
test("la cookie del admin NO abre finanzas", () => {
  const delAdmin = firmarSesion("clave-buena", T0);
  assert.equal(sesionFinanzasValida(delAdmin, "clave-buena", T0), false);
});
test("falla cerrado: sin clave configurada, sin cookie o con basura no entra nadie", async () => {
  assert.equal(sesionFinanzasValida("x.y", "", T0), false);
  assert.equal(sesionFinanzasValida(undefined, "clave-buena", T0), false);
  const r = await entrar({ ...base(almacenMemoria(), "cualquiera"), clave: undefined });
  assert.equal(r.status, 401);
});
test("en desarrollo local la cookie no lleva Secure (http://finanzas.localhost)", () => {
  assert.doesNotMatch(cookieFinanzas("v", false), /Secure/);
});

test("50 intentos en paralelo no se saltan el límite: solo 5 se evalúan y el resto recibe 429", async () => {
  const almacen = almacenMemoria();
  const resultados = await Promise.all(Array.from({ length: 50 }, () => entrar(base(almacen, "mala"))));
  const por = (s) => resultados.filter((r) => r.status === s).length;
  assert.equal(por(401), 5);
  assert.equal(por(429), 45);
});
test("una ráfaga con la clave buena no se cuela después de agotar los intentos", async () => {
  const almacen = almacenMemoria();
  for (let i = 0; i < 5; i++) await entrar(base(almacen, "mala"));
  const r = await Promise.all(Array.from({ length: 10 }, () => entrar(base(almacen, "clave-buena"))));
  assert.equal(r.filter((x) => x.status === 200).length, 0);
});
