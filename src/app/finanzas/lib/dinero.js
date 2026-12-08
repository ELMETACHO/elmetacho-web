// dinero.js — el dinero se guarda en centavos (enteros) para no arrastrar errores de decimales.
export const esMonto = (s) => /^-?[\d,]*\.\d{2}$/.test(String(s ?? ""));

export function aCentavos(texto) {
  const s = String(texto ?? "").trim();
  if (!/^-?[\d,]*\.?\d*$/.test(s) || !/\d/.test(s)) return null;
  const [entero, decimales = ""] = s.replace(/[-,]/g, "").split(".");
  const v = Number(entero || 0) * 100 + Number((decimales + "00").slice(0, 2));
  return s.startsWith("-") ? -v : v;
}

export function formatoCOP(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  const pesos = Math.round(Math.abs(centavos) / 100);
  return `${centavos < 0 && pesos > 0 ? "-" : ""}$${pesos.toLocaleString("es-CO")}`;
}

// Cifras grandes del panel: «$1,23 M»; por debajo de un millón, pesos completos.
export function formatoMillones(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  const m = centavos / 1e8;
  if (Math.abs(m) < 1) return formatoCOP(centavos);
  return `${m < 0 ? "-" : ""}$${Math.abs(m).toFixed(Math.abs(m) >= 10 ? 1 : 2).replace(".", ",")} M`;
}

// Saldos en dólares (centavos de dólar): «US$ 1.234,56».
export function formatoUSD(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  return `${centavos < 0 ? "-" : ""}US$ ${(Math.abs(centavos) / 100).toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
