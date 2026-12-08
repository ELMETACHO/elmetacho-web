// palabras.js — disparadores por palabra clave (spec 2026-10-25 §4.3). Coincide la palabra o frase completa,
// sin mayúsculas ni tildes ni signos; la primera activa de la lista gana.
import { clave } from "./claves.js";
import { hayEntrega, validarEntrega, validarSeguir } from "./entrega.js";

const MAX = 50;
export const MAX_PAUSA = 15;
const normal = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const tokens = (s) => (normal(s).match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");

export function buscarDisparador(texto, disparadores) {
  const t = ` ${tokens(texto)} `;
  return disparadores.find((d) => { const p = tokens(d.palabra); return d.activa && p && t.includes(` ${p} `); }) ?? null;
}

// Respuestas públicas posibles: la principal y hasta 2 variaciones; en cada comentario se elige una al azar.
export const MAX_VARIACIONES = 2;
export const respuestasPublicas = (d) => [d.respuesta_publica, ...(Array.isArray(d.variaciones) ? d.variaciones : [])].filter(Boolean);

// La respuesta pública de la cuenta vuelve como comentario nuevo: si es idéntica a una configurada, no se responde.
export function esRespuestaPropia(texto, disparadores) {
  const t = normal(texto).trim();
  return disparadores.some((d) => respuestasPublicas(d).some((r) => normal(r).trim() === t));
}

// Sin vacías, sin repetidas (ni con la principal) y como máximo MAX_VARIACIONES.
function limpiarVariaciones(v, principal) {
  if (!Array.isArray(v)) return [];
  const vistas = new Set([normal(principal).trim()]), fuera = [];
  for (const x of v) {
    const t = texto(x, 300);
    if (!t || vistas.has(normal(t).trim())) continue;
    vistas.add(normal(t).trim());
    fuera.push(t);
  }
  return fuera.slice(0, MAX_VARIACIONES);
}

const texto = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// prefijo: carpeta de Blob de la cuenta (dmatico/<cuenta>/); sin prefijo no se aceptan archivos.
export function validarDisparadores(lista, nuevoId, { prefijo = null } = {}) {
  if (!Array.isArray(lista) || lista.length > MAX) return { disparadores: [], errores: ["La lista no es válida."] };
  const errores = [], vistas = new Set(), disparadores = [];
  lista.forEach((x, k) => {
    const n = `#${k + 1}`;
    const d = {
      id: texto(x?.id, 40) || nuevoId(),
      palabra: texto(x?.palabra, 40),
      respuesta_publica: texto(x?.respuesta_publica, 300),
      mensaje_dm: texto(x?.mensaje_dm, 900),
      link: texto(x?.link, 500),
      pedir_seguir: Boolean(x?.pedir_seguir),
      activa: x?.activa !== false,
    };
    // Pausa entre mensajes del DM (segundos, con «escribiendo…»), como el retraso de ManyChat. 0 = sin pausa.
    const pausa = Math.min(MAX_PAUSA, Math.round(Number(x?.pausa)));
    if (pausa > 0) d.pausa = pausa;
    const variaciones = limpiarVariaciones(x?.variaciones, d.respuesta_publica);
    if (variaciones.length) d.variaciones = variaciones;
    if (!tokens(d.palabra)) errores.push(`${n}: falta la palabra clave.`);
    else if (vistas.has(tokens(d.palabra))) errores.push(`${n}: palabra repetida («${d.palabra}»).`);
    vistas.add(tokens(d.palabra));
    if (!d.respuesta_publica || !d.mensaje_dm) errores.push(`${n}: faltan la respuesta pública o el mensaje del DM.`);
    if (d.pedir_seguir && x?.seguir) {
      const v = validarSeguir(x.seguir);
      v.errores.forEach((e) => errores.push(`${n}: ${e}`));
      if (v.seguir) d.seguir = v.seguir;
    }
    if (x?.entrega) {
      const v = validarEntrega(x.entrega, prefijo);
      v.errores.forEach((e) => errores.push(`${n}: ${e}`));
      if (v.entrega && hayEntrega({ entrega: v.entrega })) d.entrega = v.entrega;
    }
    // Con entrega (botón + archivo/opciones) el link es opcional; sin ella es lo que se envía, así que es obligatorio.
    if (d.link || !d.entrega) {
      let url = null;
      try { url = new URL(d.link); } catch { /* se avisa abajo */ }
      if (url?.protocol !== "https:") errores.push(`${n}: el link debe empezar por https://`);
    }
    if (Buffer.byteLength(d.link ? `${d.mensaje_dm}\n${d.link}` : d.mensaje_dm, "utf8") > 1000) errores.push(`${n}: el mensaje con el link pasa de 1000 bytes (límite de Instagram).`);
    disparadores.push(d);
  });
  return { disparadores: errores.length ? [] : disparadores, errores };
}

export async function leerDisparadores(r, cuenta) {
  const v = await r.get(clave(cuenta, "disparadores"));
  return v ? JSON.parse(v) : [];
}

export async function guardarDisparadores(r, cuenta, disparadores) {
  await r.set(clave(cuenta, "disparadores"), JSON.stringify(disparadores));
}
