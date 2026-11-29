import { test } from "node:test";
import assert from "node:assert/strict";
import { extractoSintetico } from "./pruebas/extracto-sintetico.js";
import { procesarExtracto } from "./procesar.js";
import { fusionar } from "./fusionar.js";

const IDA_Y_VUELTA = [
  ["5/01", "TRANSFERENCIA DESDE NEQUI", 50000000],
  ["5/01", "TRANSFERENCIA A NEQUI", -50000000],
  ["5/01", "TRANSFERENCIA DESDE NEQUI", 50000000],
];
const leer = (movs) => procesarExtracto(extractoSintetico({ saldoInicial: 100000, movs }).paginas);

test("ida y vuelta con Nequi el mismo día: se guardan los tres movimientos, no dos", () => {
  const r = leer(IDA_Y_VUELTA);
  assert.equal(r.estado, "ok");
  assert.equal(r.extracto.movimientos.length, 3);
  const f = fusionar([], r.extracto.movimientos);
  assert.equal(f.movimientos.length, 3);
  assert.equal(f.repetidos, 0);
});

test("volver a cargar ese mismo extracto sigue sin duplicar ni perder nada", () => {
  const una = fusionar([], leer(IDA_Y_VUELTA).extracto.movimientos);
  const dos = fusionar(una.movimientos, leer(IDA_Y_VUELTA).extracto.movimientos);
  assert.equal(dos.agregados, 0);
  assert.equal(dos.repetidos, 3);
  assert.equal(dos.movimientos.length, 3);
});

test("dos filas de valor 0 iguales el mismo día tampoco se pierden", () => {
  const r = leer([["5/01", "AJUSTE", 0], ["5/01", "AJUSTE", 0]]);
  assert.equal(r.estado, "ok");
  assert.equal(fusionar([], r.extracto.movimientos).movimientos.length, 2);
});
