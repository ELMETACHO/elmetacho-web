// perfil-archivo.js — del texto de un archivo a un perfil validado. Solo JSON.parse y validación: nunca se ejecuta nada del archivo.
import { MAX_BYTES_PERFIL, validarPerfil } from "./perfil.js";

// Devuelve { ok, errores, perfil?, crudo? }: `perfil` normalizado a centavos para calcular y `crudo` (en pesos) para guardar y descargar.
export function leerTextoPerfil(texto) {
  if (typeof texto !== "string") return { ok: false, errores: ["No pude leer el archivo."] };
  if (new TextEncoder().encode(texto).length > MAX_BYTES_PERFIL) return { ok: false, errores: ["El archivo pesa más de 1 MB: no parece un perfil."] };
  let crudo;
  try { crudo = JSON.parse(texto); } catch { return { ok: false, errores: ["El archivo no es un JSON válido."] }; }
  const r = validarPerfil(crudo);
  return r.ok ? { ok: true, errores: [], perfil: r.perfil, crudo } : r;
}
