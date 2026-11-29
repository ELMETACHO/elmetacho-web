import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";
import { proyectar, kpis, saldoLiquido, proximosPagos } from "./proyeccion.js";

const HOY = "2026-11-28";
const P = (cambio) => { const c = perfilEjemplo(); if (cambio) cambio(c); const r = validarPerfil(c); assert.equal(r.ok, true, r.errores?.join("\n")); return r.perfil; };
const pesos = (centavos) => centavos / 100;

test("el saldo líquido suma las cuentas líquidas (USD convertidos) y deja fuera la empresa", () => {
  assert.equal(pesos(saldoLiquido(P())), 900000);                // 500.000 + 100 USD × 4.000
});
test("las cuatro cifras: líquido, tarjetas por pagar y por cobrar", () => {
  const k = kpis(P());
  assert.equal(pesos(k.liquido), 900000);
  assert.equal(pesos(k.tarjetas), 880000);                        // 800.000 + 20 USD × 4.000
  assert.equal(pesos(k.porCobrar), 3000000);                      // 500 USD × 4.000 + 1.000.000
});
test("proyección completa del perfil de ejemplo, calculada a mano", () => {
  const p = proyectar(P(), HOY);
  assert.equal(p.dias.length, 61);
  assert.equal(p.dias[0].fecha, HOY);
  assert.equal(p.dias[60].fecha, "2027-01-27");
  const saldo = (f) => pesos(p.dias.find((d) => d.fecha === f).saldo);
  assert.equal(saldo("2026-11-30"), 900000);
  assert.equal(saldo("2026-12-01"), -100000);                     // alquiler
  assert.equal(saldo("2026-12-05"), -980000);                     // tarjeta: 800.000 + 20 USD
  assert.equal(saldo("2026-12-15"), -1130000);                    // agua (bimestral, primera vez)
  assert.equal(saldo("2026-12-21"), 870000);                      // cobro de 500 USD
  assert.equal(saldo("2027-01-01"), -130000);                     // alquiler
  assert.equal(saldo("2027-01-05"), -730000);                     // tarjeta: gasto mensual estimado
  assert.equal(p.peorDia.fecha, "2026-12-15");                    // el primer día con el saldo más bajo
  assert.equal(pesos(p.peorDia.saldo), -1130000);
  assert.equal(p.diasEnRojo, 47);
  assert.equal(p.primerDiaRojo, "2026-12-01");
  assert.deepEqual(p.sinFecha.map((c) => c.id), ["cobro2"]);
});
test("el agua bimestral cae una sola vez en 60 días, y con mesInicio cae en los meses que toca", () => {
  const sola = proyectar(P(), HOY).eventos.filter((e) => e.id === "agua");
  assert.deepEqual(sola.map((e) => e.fecha), ["2026-12-15"]);
  const impares = proyectar(P((p) => { p.obligaciones[1].mesInicio = 1; }), HOY).eventos.filter((e) => e.id === "agua");
  assert.deepEqual(impares.map((e) => e.fecha), ["2027-01-15"]);
});
test("día 31 en un mes corto cae en el último día", () => {
  const p = proyectar(P((x) => { x.obligaciones.push({ id: "luz", nombre: "Luz", monto: 100000, moneda: "COP", dia: 31, cadaMeses: 1 }); }), "2026-01-30", { dias: 40 });
  assert.deepEqual(p.eventos.filter((e) => e.id === "luz").map((e) => e.fecha), ["2026-01-31", "2026-02-28"]);
});
test("la tarjeta sin gasto mensual estimado no se inventa: queda en sinEstimar", () => {
  const p = proyectar(P((x) => { delete x.tarjetas[0].gastoMensualCOP; }), HOY);
  assert.equal(p.eventos.filter((e) => e.fuente === "tarjeta").length, 1);
  assert.deepEqual(p.sinEstimar, ["Tarjeta uno"]);
});
test("varios eventos el mismo día se suman en el cierre", () => {
  const p = proyectar(P((x) => { x.obligaciones.push({ id: "otro", nombre: "Otro", monto: 50000, moneda: "COP", dia: 1, cadaMeses: 1 }); }), HOY);
  assert.equal(pesos(p.dias.find((d) => d.fecha === "2026-12-01").saldo), -150000);
});
test("un cobro desactivado no entra, y mover su fecha mueve el saldo", () => {
  const sin = proyectar(P(), HOY, { cobros: { cobro1: { activo: false } } });
  assert.equal(pesos(sin.dias.find((d) => d.fecha === "2026-12-21").saldo), -1130000);
  const tarde = proyectar(P(), HOY, { cobros: { cobro1: { fecha: "2026-12-25" } } });
  assert.equal(pesos(tarde.dias.find((d) => d.fecha === "2026-12-24").saldo), -1130000);
  assert.equal(pesos(tarde.dias.find((d) => d.fecha === "2026-12-25").saldo), 870000);
});
test("modo prudente usa el monto mínimo del cobro", () => {
  const p = proyectar(P(), HOY, { prudente: true });
  assert.equal(pesos(p.dias.find((d) => d.fecha === "2026-12-21").saldo), 470000);   // 400 USD × 4.000
});
test("un cobro con fecha pasada es vencido y no entra; los cobrados tampoco", () => {
  const v = proyectar(P((x) => { x.cobros[0].fecha = "2026-11-10"; delete x.cobros[0].fechaMin; delete x.cobros[0].fechaMax; }), HOY);
  assert.deepEqual(v.vencidos.map((c) => c.id), ["cobro1"]);
  assert.equal(v.eventos.filter((e) => e.tipo === "entrada").length, 0);
  const c = proyectar(P((x) => { x.cobros[0].estado = "cobrado"; }), HOY);
  assert.equal(c.eventos.filter((e) => e.tipo === "entrada").length, 0);
  assert.equal(c.vencidos.length, 0);
});
test("un cobro después del horizonte no entra", () => {
  const p = proyectar(P(), HOY, { dias: 10 });
  assert.equal(p.eventos.filter((e) => e.tipo === "entrada").length, 0);
  assert.equal(p.dias.length, 11);
});
test("sin días en rojo: primerDiaRojo es null", () => {
  const p = proyectar(P((x) => { x.cuentas[0].saldo = 9000000; }), HOY);
  assert.equal(p.diasEnRojo, 0);
  assert.equal(p.primerDiaRojo, null);
  assert.ok(p.peorDia.saldo > 0);
});
test("una obligación el mismo día de hoy cuenta hoy; cruza año bisiesto sin errores", () => {
  const p = proyectar(P((x) => { x.obligaciones[0].dia = 28; }), "2028-02-28", { dias: 3 });
  assert.equal(p.dias[0].eventos.length, 1);
  assert.deepEqual(p.dias.map((d) => d.fecha), ["2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02"]);
});
test("próximos pagos: solo salidas dentro de la ventana, en orden", () => {
  const pp = proximosPagos(proyectar(P(), HOY), 30);
  assert.deepEqual(pp.map((e) => e.id), ["alquiler", "tarjeta1", "agua"]);
});

test("el agua bimestral sin mesInicio cae siempre en los mismos meses, sin importar el día en que abras el panel", () => {
  const fechas = (hoy, dias) => proyectar(P(), hoy, { dias }).eventos.filter((e) => e.id === "agua").map((e) => e.fecha);
  assert.deepEqual(fechas("2026-11-10", 120), ["2026-12-15", "2027-02-15"]);
  assert.deepEqual(fechas("2026-12-20", 120), ["2027-02-15", "2027-04-15"]);
  assert.deepEqual(fechas("2027-01-20", 60), ["2027-02-15"]);
});
test("la proyección dice cómo trató cada cobro: contado, apagado, sin fecha, vencido o fuera del horizonte", () => {
  const base = proyectar(P(), HOY);
  const por = (p) => Object.fromEntries(p.cobros.map((c) => [c.id, c]));
  assert.equal(por(base).cobro1.estado, "contado");
  assert.equal(por(base).cobro1.fecha, "2026-12-21");
  assert.equal(pesos(por(base).cobro1.monto), 2000000);
  assert.equal(por(base).cobro2.estado, "sinFecha");
  assert.equal(por(proyectar(P(), HOY, { cobros: { cobro1: { activo: false } } })).cobro1.estado, "apagado");
  assert.equal(por(proyectar(P(), HOY, { dias: 10 })).cobro1.estado, "fuera");
  const venc = proyectar(P((x) => { x.cobros[0].fecha = "2026-11-10"; delete x.cobros[0].fechaMin; delete x.cobros[0].fechaMax; }), HOY);
  assert.equal(por(venc).cobro1.estado, "vencido");
});
test("en la lista de cobros el monto ya viene como se usó: con el modo prudente y la fecha movida", () => {
  const p = proyectar(P(), HOY, { prudente: true, cobros: { cobro1: { fecha: "2026-12-24" } } });
  const c = p.cobros.find((x) => x.id === "cobro1");
  assert.equal(pesos(c.monto), 1600000);
  assert.equal(c.fecha, "2026-12-24");
});
