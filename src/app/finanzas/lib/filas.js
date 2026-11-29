// filas.js — convierte los ítems de texto de un PDF ({str, x, y} por página) en filas de celdas.
// El texto "plano" de estos PDF sale desalineado; con las coordenadas cada fila queda entera.
export function agruparFilas(paginas, tolerancia = 2) {
  const filas = [];
  for (const pagina of paginas) {
    const grupos = [];
    for (const it of pagina) {
      const str = String(it.str ?? "").trim();
      if (!str) continue;
      const g = grupos.find((g) => Math.abs(g.y - it.y) <= tolerancia);
      if (g) g.celdas.push({ x: it.x, str });
      else grupos.push({ y: it.y, celdas: [{ x: it.x, str }] });
    }
    grupos.sort((a, b) => b.y - a.y);                       // de arriba hacia abajo
    for (const g of grupos) filas.push(g.celdas.sort((a, b) => a.x - b.x));
  }
  return filas;
}
export const textoFila = (fila) => fila.map((c) => c.str).join(" ");
