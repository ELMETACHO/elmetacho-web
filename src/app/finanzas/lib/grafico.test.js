import { test } from "node:test";
import assert from "node:assert/strict";
import { marcas, lineaCaja, barras } from "./grafico.js";

const dias = (saldos) => saldos.map((s, i) => ({ fecha: `2026-12-${String(i + 1).padStart(2, "0")}`, saldo: s }));

test("las marcas del eje siempre incluyen el cero y son múltiplos redondos", () => {
  assert.deepEqual(marcas(-4700000, 900000), [-6000000, -4000000, -2000000, 0, 2000000]);
  assert.ok(marcas(500, 900).includes(0));
  assert.deepEqual(marcas(0, 0), [0, 1]);
});
test("todo positivo: un solo tramo, azul, sobre el cero", () => {
  const g = lineaCaja(dias([100, 200, 300]));
  assert.equal(g.segmentos.length, 1);
  assert.equal(g.segmentos[0].negativo, false);
  assert.ok(g.puntos.every((p) => p.y <= g.y0));
});
test("cruza el cero: dos tramos de signo distinto y el cruce cae justo en y0", () => {
  const g = lineaCaja(dias([100, -100, -300, 200]));
  assert.deepEqual(g.segmentos.map((s) => s.negativo), [false, true, false]);
  assert.match(g.segmentos[0].linea, new RegExp(`${Math.round(g.y0 * 10) / 10}$`));
  assert.ok(g.segmentos[1].area.endsWith("Z"));
});
test("todo negativo: un tramo rojo por debajo del cero", () => {
  const g = lineaCaja(dias([-100, -200, -50]));
  assert.equal(g.segmentos.length, 1);
  assert.equal(g.segmentos[0].negativo, true);
  assert.ok(g.puntos.every((p) => p.y >= g.y0));
});
test("saldo exactamente cero no rompe ni deja tramos vacíos", () => {
  const g = lineaCaja(dias([100, 0, -100]));
  assert.ok(g.segmentos.every((s) => s.linea.startsWith("M")));
  assert.deepEqual(g.segmentos.map((s) => s.negativo), [false, true]);
});
test("un solo día y la serie constante no producen NaN", () => {
  for (const d of [dias([500]), dias([0, 0, 0])]) {
    const g = lineaCaja(d);
    assert.ok(g.puntos.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    assert.ok(!g.segmentos[0].linea.includes("NaN"));
  }
});
test("indiceEn devuelve el día más cercano al cursor y se queda dentro del rango", () => {
  const g = lineaCaja(dias([1, 2, 3, 4, 5]));
  assert.equal(g.indiceEn(g.puntos[2].x), 2);
  assert.equal(g.indiceEn(-500), 0);
  assert.equal(g.indiceEn(99999), 4);
});
test("el eje X trae fechas en orden y el primer día", () => {
  const g = lineaCaja(dias(Array.from({ length: 30 }, (_, i) => i)));
  assert.equal(g.ejeX[0].fecha, "2026-12-01");
  assert.ok(g.ejeX.length >= 5 && g.ejeX.length <= 8);
});
test("barras: las positivas suben y las negativas bajan desde el cero", () => {
  const b = barras([{ etiqueta: "abr", valor: -13 }, { etiqueta: "may", valor: 11 }, { etiqueta: "ago", valor: 20 }]);
  assert.equal(b.barras.length, 3);
  assert.equal(b.barras[0].negativo, true);
  assert.equal(b.barras[0].y, Math.round(b.y0 * 10) / 10);                     // empieza en el cero y baja
  assert.ok(b.barras[2].y < b.barras[1].y);                                    // 20 es más alta que 11
  assert.ok(b.barras.every((x) => x.ancho <= 24 && x.alto >= 0));
});
test("barras: sin datos o con un solo valor no revienta", () => {
  assert.deepEqual(barras([]).barras, []);
  assert.equal(barras([{ etiqueta: "x", valor: 5 }]).barras.length, 1);
});
