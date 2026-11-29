// consejos.js — tres tipos de aviso con las cifras del dueño: ojo (rojo), hacer (ámbar) y bien (verde).
// Reglas deterministas: no recomienda productos financieros, solo dice qué pasa con su caja y qué cobro o monto la cubre.
import { formatoCOP } from "./dinero.js";
import { fechaCorta, nombreMes } from "./fechas.js";

const lista = (nombres) => (nombres.length <= 1 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`);

// retenciones: [{ mes: "AAAA-MM", retencion: número | null }] de los meses con extractos cargados.
export function consejos(proy, perfil, retenciones = []) {
  const out = [];
  const peor = proy.peorDia;

  if (peor.saldo < 0) {
    const salidas = proy.dias.slice(0, peor.indice + 1).flatMap((d) => d.eventos).filter((e) => e.tipo === "salida").reduce((s, e) => s + e.monto, 0);
    out.push({
      tipo: "ojo",
      texto: `El ${fechaCorta(peor.fecha)} tu saldo cae a ${formatoCOP(peor.saldo)}: hasta ese día salen ${formatoCOP(salidas)} y hoy tienes ${formatoCOP(proy.saldoInicial)}.`,
    });
    const hueco = -peor.saldo;
    const antes = fechaCorta(proy.primerDiaRojo);
    // Cobros que todavía no ayudan al peor día: los que la proyección no cuenta (apagados, sin fecha, vencidos o fuera
    // del horizonte) y los que llegan después de él. Un cobro ya contado antes del peor día está dentro del hueco.
    // Se usan el monto y la fecha con los que se proyectó (modo prudente, fecha movida), no los del perfil original.
    const candidatos = proy.cobros
      .filter((c) => c.estado !== "contado" || c.fecha > peor.fecha)
      .map((c) => ({ nombre: c.nombre, monto: c.monto }));
    const unico = [...candidatos].sort((a, b) => a.monto - b.monto).find((c) => c.monto >= hueco);
    if (unico) {
      out.push({ tipo: "hacer", texto: `Si cobras ${unico.nombre} (${formatoCOP(unico.monto)}) antes del ${antes}, cubres el hueco de ${formatoCOP(hueco)}.` });
    } else {
      const orden = [...candidatos].sort((a, b) => b.monto - a.monto);
      const usados = [];
      let suma = 0;
      for (const c of orden) { usados.push(c); suma += c.monto; if (suma >= hueco) break; }
      if (suma >= hueco) {
        out.push({ tipo: "hacer", texto: `Con ${lista(usados.map((c) => c.nombre))} (${formatoCOP(suma)}) antes del ${antes} cubres el hueco de ${formatoCOP(hueco)}.` });
      } else {
        out.push({ tipo: "hacer", texto: `Aun cobrando todo lo pendiente te faltan ${formatoCOP(hueco - suma)} para cubrir el hueco: mueve pagos o reduce gastos.` });
      }
    }
  } else {
    out.push({ tipo: "bien", texto: `Tu caja aguanta los próximos ${proy.dias.length - 1} días sin números rojos. El saldo más bajo es ${formatoCOP(peor.saldo)} el ${fechaCorta(peor.fecha)}.` });
  }

  const medidas = retenciones.filter((r) => r.retencion !== null);
  if (retenciones.length === 0) {
    out.push({ tipo: "hacer", texto: "Sube un extracto para ver cuánto retienes cada mes." });
  } else {
    const mejor = medidas.reduce((m, r) => (m === null || r.retencion > m.retencion ? r : m), null);
    if (mejor && mejor.retencion > 0) {
      out.push({ tipo: "bien", texto: `En ${nombreMes(mejor.mes)} retuviste ${Math.round(mejor.retencion * 100)} %: es tu mejor mes de los ${medidas.length} que cargaste.` });
    }
  }
  return out;
}
