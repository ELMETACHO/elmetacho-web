import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparFilas, textoFila } from "./filas.js";

test("junta por altura (con tolerancia), ordena por x y de arriba abajo", () => {
  const pagina = [
    { str: "-12,345.67", x: 453, y: 386 }, { str: "1/07", x: 37, y: 386 }, { str: "COMPRA", x: 79, y: 385 },
    { str: "ABONO", x: 79, y: 396 }, { str: "1/07", x: 37, y: 396 },
    { str: "  ", x: 10, y: 396 },
  ];
  const filas = agruparFilas([pagina]);
  assert.equal(filas.length, 2);
  assert.equal(textoFila(filas[0]), "1/07 ABONO");
  assert.equal(textoFila(filas[1]), "1/07 COMPRA -12,345.67");
});
test("cada página va aparte y se concatenan en orden", () => {
  const filas = agruparFilas([[{ str: "A", x: 1, y: 10 }], [{ str: "B", x: 1, y: 900 }]]);
  assert.deepEqual(filas.map(textoFila), ["A", "B"]);
});
