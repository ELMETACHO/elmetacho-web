// procesar.js — de los ítems de texto de un PDF a un extracto validado. Un solo punto de entrada para la interfaz.
import { agruparFilas } from "./filas.js";
import { leerBancolombiaAhorros } from "./bancolombia-ahorros.js";
import { validarCuadre } from "./validar.js";

// estado: "ok" (se puede guardar) · "rechazado" (no cuadra; trae los errores) · "desconocido" (no es un formato que sepamos leer)
export function procesarExtracto(paginas) {
  const lectura = leerBancolombiaAhorros(agruparFilas(paginas));
  if (!lectura.ok) return { estado: "desconocido", errores: [lectura.error] };
  const cuadre = validarCuadre(lectura.extracto);
  if (!cuadre.ok) return { estado: "rechazado", extracto: lectura.extracto, errores: cuadre.errores };
  return { estado: "ok", extracto: lectura.extracto, errores: [] };
}
