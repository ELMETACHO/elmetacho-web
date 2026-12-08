import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";
import { proyectar } from "./proyeccion.js";
import { consejos } from "./consejos.js";

const HOY = "2026-11-28";
const P = (cambio) => { const c = perfilEjemplo(); if (cambio) cambio(c); const r = validarPerfil(c); assert.equal(r.ok, true, r.errores?.join("\n")); return r.perfil; };
const de = (perfil, ret = []) => consejos(proyectar(perfil, HOY), perfil, ret);
const tipos = (c) => c.map((x) => x.tipo);

test("con hueco: avisa del peor día y propone el menor cobro que lo cubre solo", () => {
  const c = de(P(), []);
  assert.equal(c[0].tipo, "ojo");
  assert.match(c[0].texto, /El 15 dic tu saldo cae a -\$1\.130\.000/);
  assert.match(c[0].texto, /salen \$2\.030\.000 y hoy tienes \$900\.000/);
  assert.equal(c[1].tipo, "hacer");
  assert.match(c[1].texto, /Si cobras Pago de una plataforma \(\$2\.000\.000\) antes del 1 dic, cubres el hueco de \$1\.130\.000/);   // el préstamo de $1.000.000 no alcanza solo
});
test("si ningún cobro alcanza solo, suma los más grandes y los nombra", () => {
  const p = P((x) => { x.cobros[1].monto = 800000; });   // sin la plataforma (apagada) el hueco es de $2.730.000 y ninguno alcanza solo
  const c = consejos(proyectar(p, HOY, { cobros: { cobro1: { activo: false } } }), p, []);
  assert.match(c[1].texto, /^Con .+ y .+ \(\$/);
});
test("si ni cobrando todo alcanza, dice cuánto falta", () => {
  const p = P((x) => { x.cobros[1].monto = 100000; x.cobros[0].monto = 10; delete x.cobros[0].montoMin; });
  const c = de(p, []);
  assert.match(c[1].texto, /Aun cobrando todo lo pendiente te faltan \$/);
});
test("sin cobros pendientes: falta todo el hueco", () => {
  const c = de(P((x) => { x.cobros = []; }), []);
  assert.match(c[1].texto, /te faltan \$2\.730\.000/);                       // sin cobros, enero también suma al hueco
});
test("sin hueco: aviso verde con el saldo más bajo y ningún 'ojo'", () => {
  const c = de(P((x) => { x.cuentas[0].saldo = 9000000; }), []);
  assert.equal(tipos(c)[0], "bien");
  assert.ok(!tipos(c).includes("ojo"));
  assert.match(c[0].texto, /aguanta los próximos 60 días/);
});
test("sin extractos pide subir uno; con extractos celebra el mejor mes solo si fue positivo", () => {
  assert.match(de(P(), []).at(-1).texto, /Sube un extracto/);
  const bien = de(P(), [{ mes: "2026-07", retencion: -0.17 }, { mes: "2026-08", retencion: 0.2 }, { mes: "2026-09", retencion: 0.01 }]);
  assert.match(bien.at(-1).texto, /En agosto retuviste 20 %: es tu mejor mes de los 3 que cargaste\./);
  const mal = de(P(), [{ mes: "2026-07", retencion: -0.17 }, { mes: "2026-09", retencion: 0 }]);
  assert.ok(!mal.some((x) => x.tipo === "bien"));
});
test("meses sin ingreso (retención null) no cuentan ni rompen", () => {
  const c = de(P(), [{ mes: "2026-07", retencion: null }, { mes: "2026-08", retencion: 0.1 }]);
  assert.match(c.at(-1).texto, /de los 1 que cargaste/);
});

// Perfil chico en pesos: saldo 100.000; «Pago uno» de 1.000.000 el 1 dic y «Pago dos» el 20 dic; «Marca» el 10 dic. Horizonte de 30 días.
const chico = ({ pagoDos = 5000000, marca = { monto: 4000000, fecha: "2026-12-10" }, extra = [] } = {}) => P((x) => {
  x.cuentas = [{ id: "a", nombre: "Ahorros", tipo: "liquida", moneda: "COP", saldo: 100000 }];
  x.tarjetas = [];
  x.obligaciones = [
    { id: "p1", nombre: "Pago uno", monto: 1000000, moneda: "COP", dia: 1, cadaMeses: 1 },
    { id: "p2", nombre: "Pago dos", monto: pagoDos, moneda: "COP", dia: 20, cadaMeses: 1 },
  ];
  x.cobros = [{ id: "marca", nombre: "Marca", moneda: "COP", estado: "esperado", ...marca }, ...extra];
});
const con30 = (perfil, opciones = {}) => consejos(proyectar(perfil, HOY, { dias: 30, ...opciones }), perfil, []);
const hacer = (c) => c.find((x) => x.tipo === "hacer")?.texto ?? "";

test("un cobro que ya está contado antes del peor día no se recomienda: adelantarlo no cambia nada", () => {
  const t = hacer(con30(chico()));
  assert.doesNotMatch(t, /Marca/);
  assert.match(t, /Aun cobrando todo lo pendiente te faltan \$1\.900\.000/);
});
test("un cobro apagado en el panel cuenta como pendiente, y con el monto que se usaría", () => {
  const t = hacer(con30(chico({ marca: { monto: 7000000, fecha: "2026-12-10" } }), { cobros: { marca: { activo: false } } }));
  assert.match(t, /Si cobras Marca \(\$7\.000\.000\) antes del 1 dic, cubres el hueco de \$5\.900\.000/);
});
test("un cobro movido después del peor día sí es candidato, y no se cuenta como ya cobrado", () => {
  const t = hacer(con30(chico({ marca: { monto: 6000000, fecha: "2026-12-10" } }), { cobros: { marca: { fecha: "2026-12-25" } } }));
  assert.match(t, /Si cobras Marca \(\$6\.000\.000\) antes del 1 dic, cubres el hueco de \$5\.900\.000/);
});
test("en modo prudente el consejo anuncia el monto mínimo, el mismo que se proyectó", () => {
  const t = hacer(con30(chico({ pagoDos: 3000000, marca: { monto: 6000000, montoMin: 4000000, fecha: "2026-12-10" } }), { prudente: true, cobros: { marca: { fecha: "2026-12-25" } } }));
  assert.match(t, /Si cobras Marca \(\$4\.000\.000\) antes del 1 dic, cubres el hueco de \$3\.900\.000/);
});
test("un cobro vencido (cobrar lo atrasado) sí cuenta como pendiente", () => {
  const atrasado = { id: "atrasado", nombre: "Atrasado", monto: 9000000, moneda: "COP", fecha: "2026-11-01", estado: "esperado" };
  const t = hacer(con30(chico({ extra: [atrasado] })));
  assert.match(t, /Si cobras Atrasado \(\$9\.000\.000\) antes del 1 dic, cubres el hueco de \$1\.900\.000/);
});
