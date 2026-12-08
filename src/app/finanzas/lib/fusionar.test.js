import { test } from "node:test";
import assert from "node:assert/strict";
import { fusionar } from "./fusionar.js";

const m = (clave, fecha = "2026-01-01") => ({ clave, fecha });

test("agrega solo lo nuevo y cuenta los repetidos", () => {
  const r = fusionar([m("a"), m("b")], [m("b"), m("c")]);
  assert.equal(r.agregados, 1);
  assert.equal(r.repetidos, 1);
  assert.deepEqual(r.movimientos.map((x) => x.clave), ["a", "b", "c"]);
});
test("cargar el mismo extracto dos veces no cambia nada", () => {
  const una = fusionar([], [m("a"), m("b")]);
  const dos = fusionar(una.movimientos, [m("a"), m("b")]);
  assert.equal(dos.agregados, 0);
  assert.equal(dos.repetidos, 2);
  assert.equal(dos.movimientos.length, 2);
});
test("repetidos dentro del mismo lote también se descartan", () => {
  const r = fusionar([], [m("a"), m("a")]);
  assert.equal(r.movimientos.length, 1);
  assert.equal(r.repetidos, 1);
});
test("queda ordenado por fecha", () => {
  const r = fusionar([m("b", "2026-02-01")], [m("a", "2026-01-01")]);
  assert.deepEqual(r.movimientos.map((x) => x.fecha), ["2026-01-01", "2026-02-01"]);
});
