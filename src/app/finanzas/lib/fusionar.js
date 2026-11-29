// fusionar.js — mezcla movimientos nuevos con los guardados sin duplicar (la clave identifica el movimiento).
// Cargar dos veces el mismo extracto, o dos extractos que se solapan, no cambia nada.
export function fusionar(existentes, nuevos) {
  const vistas = new Set(existentes.map((m) => m.clave));
  const agregados = [];
  for (const m of nuevos) {
    if (vistas.has(m.clave)) continue;
    vistas.add(m.clave);
    agregados.push(m);
  }
  const movimientos = [...existentes, ...agregados].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.clave.localeCompare(b.clave));
  return { movimientos, agregados: agregados.length, repetidos: nuevos.length - agregados.length };
}
