// proyeccion.js — saldo líquido día a día a partir del perfil (ya normalizado a centavos por perfil.js).
// Puro: «hoy» llega de afuera y nada se lee del reloj ni de la red.
import { fechaDeMes, sumarDias } from "./fechas.js";

const aCOP = (monto, moneda, tasa) => (moneda === "USD" ? monto * tasa : monto);

export function saldoLiquido(perfil) {
  return perfil.cuentas.filter((c) => c.tipo === "liquida").reduce((s, c) => s + aCOP(c.saldo, c.moneda, perfil.tasaUsd), 0);
}

export function kpis(perfil) {
  const t = perfil.tasaUsd;
  return {
    liquido: saldoLiquido(perfil),
    tarjetas: perfil.tarjetas.reduce((s, x) => s + x.deudaCOP + x.deudaUSD * t, 0),
    porCobrar: perfil.cobros.filter((c) => c.estado !== "cobrado").reduce((s, c) => s + aCOP(c.monto, c.moneda, t), 0),
  };
}

// Fechas del día `dia` de cada mes entre hoy y fin (inclusive). Si es bimestral y no trae mesInicio,
// la primera cae en el primer mes que toque y luego una de cada dos.
// Mes en que cae la primera ocurrencia del día `dia` a partir de `desde`: ancla estable de los pagos bimestrales.
function mesAncla(desde, dia) {
  let [y, m] = desde.split("-").map(Number);
  for (let k = 0; k < 3; k++) {
    if (fechaDeMes(y, m, dia) >= desde) return m;
    m++;
    if (m > 12) { m = 1; y++; }
  }
  return m;
}

function ocurrencias(hoy, fin, dia, cadaMeses, mesInicio, ancla) {
  let [y, m] = hoy.split("-").map(Number);
  const todas = [];
  for (let k = 0; k < 40; k++) {
    const f = fechaDeMes(y, m, dia);
    if (f > fin) break;
    if (f >= hoy) todas.push({ f, mes: m });
    m++;
    if (m > 12) { m = 1; y++; }
  }
  if (cadaMeses !== 2) return todas;
  // Sin mesInicio, los meses se anclan a la fecha del perfil: así no cambian según el día en que se abra el panel.
  const base = mesInicio || mesAncla(ancla, dia);
  return todas.filter((o) => (((o.mes - base) % 2) + 2) % 2 === 0);
}

export function proyectar(perfil, hoy, opciones = {}) {
  const N = opciones.dias ?? 60;
  const fin = sumarDias(hoy, N);
  const ajustes = opciones.cobros ?? {};
  const tasa = perfil.tasaUsd;
  const eventos = [];
  const sinFecha = [], vencidos = [], sinEstimar = [];

  for (const o of perfil.obligaciones) {
    for (const { f } of ocurrencias(hoy, fin, o.dia, o.cadaMeses, o.mesInicio, perfil.fecha)) {
      eventos.push({ fecha: f, tipo: "salida", fuente: "obligacion", id: o.id, nombre: o.nombre, monto: aCOP(o.monto, o.moneda, tasa) });
    }
  }
  for (const t of perfil.tarjetas) {
    ocurrencias(hoy, fin, t.diaPago, 1, null).forEach(({ f }, i) => {
      const monto = i === 0 ? t.deudaCOP + t.deudaUSD * tasa : t.gastoMensualCOP;
      if (monto === null) { if (!sinEstimar.includes(t.nombre)) sinEstimar.push(t.nombre); return; }
      if (monto > 0) eventos.push({ fecha: f, tipo: "salida", fuente: "tarjeta", id: t.id, nombre: t.nombre, monto });
    });
  }
  // `cobros` dice cómo se trató cada cobro (con el monto y la fecha realmente usados): los consejos se apoyan en esto.
  const cobros = [];
  for (const c of perfil.cobros) {
    if (c.estado === "cobrado") continue;
    const aj = ajustes[c.id] ?? {};
    const fecha = aj.fecha ?? c.fecha;
    const monto = aCOP(opciones.prudente && c.montoMin !== null ? c.montoMin : c.monto, c.moneda, tasa);
    const dato = (estado) => cobros.push({ id: c.id, nombre: c.nombre, monto, fecha: fecha ?? null, estado });
    if (aj.activo === false) { dato("apagado"); continue; }
    if (!fecha) { sinFecha.push({ id: c.id, nombre: c.nombre, monto }); dato("sinFecha"); continue; }
    if (fecha < hoy) { vencidos.push({ id: c.id, nombre: c.nombre, monto, fecha }); dato("vencido"); continue; }
    if (fecha <= fin) { eventos.push({ fecha, tipo: "entrada", fuente: "cobro", id: c.id, nombre: c.nombre, monto }); dato("contado"); continue; }
    dato("fuera");
  }

  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const porDia = new Map();
  for (const e of eventos) porDia.set(e.fecha, [...(porDia.get(e.fecha) ?? []), e]);

  const saldoInicial = saldoLiquido(perfil);
  let saldo = saldoInicial;
  const dias = [];
  for (let i = 0; i <= N; i++) {
    const fecha = sumarDias(hoy, i);
    const ev = porDia.get(fecha) ?? [];
    for (const e of ev) saldo += e.tipo === "entrada" ? e.monto : -e.monto;
    dias.push({ fecha, saldo, eventos: ev });
  }
  let peor = { ...dias[0], indice: 0 };
  dias.forEach((d, i) => { if (d.saldo < peor.saldo) peor = { fecha: d.fecha, saldo: d.saldo, eventos: d.eventos, indice: i }; });
  const rojos = dias.filter((d) => d.saldo < 0);
  return { saldoInicial, dias, eventos, peorDia: peor, diasEnRojo: rojos.length, primerDiaRojo: rojos[0]?.fecha ?? null, sinFecha, vencidos, sinEstimar, cobros };
}

export function proximosPagos(proy, dias = 30) {
  const limite = sumarDias(proy.dias[0].fecha, dias);
  return proy.eventos.filter((e) => e.tipo === "salida" && e.fecha <= limite);
}
