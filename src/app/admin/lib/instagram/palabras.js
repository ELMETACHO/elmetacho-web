// palabras.js — disparadores por palabra clave (spec 2026-10-25 §4.3). Coincide la palabra o frase completa,
// sin mayúsculas ni tildes ni signos; la primera activa de la lista gana.
import { clave } from "./claves.js";
import { hayEntrega, validarEntrega, validarSeguir } from "./entrega.js";

const MAX = 50;
export const MAX_PAUSA = 15;
const normal = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const tokens = (s) => (normal(s).match(/[\p{L}\p{N}]+/gu) ?? []).join(" ");

// Varias palabras separadas por coma («precio, precios, presio»): cualquiera dispara la regla.
export const clavesDe = (palabra) => String(palabra ?? "").split(",").map(tokens).filter(Boolean);
// Una regla atada a una publicación solo responde comentarios de esa publicación; sin publicación, de todas.
const enPublicacion = (d, media) => !d.publicacion?.id || d.publicacion.id === media;

// Primero las palabras (la primera activa de la lista gana); si ninguna coincide, «cualquier comentario» (que
// solo existe atado a una publicación específica).
export function buscarDisparador(texto, disparadores, media = null) {
  const t = ` ${tokens(texto)} `;
  return disparadores.find((d) => d.activa && enPublicacion(d, media) && clavesDe(d.palabra).some((p) => t.includes(` ${p} `)))
    ?? disparadores.find((d) => d.activa && d.cualquiera && d.publicacion?.id && d.publicacion.id === media && tokens(texto))
    ?? null;
}

const ID_MEDIA = /^[A-Za-z0-9_-]{1,40}$/;
function validarPublicacion(x) {
  if (!x || x.tipo !== "una") return null;
  const id = typeof x.id === "string" ? x.id.trim() : "";
  if (!ID_MEDIA.test(id)) return undefined;
  const pub = { tipo: "una", id };
  const permalink = typeof x.permalink === "string" ? x.permalink.trim().slice(0, 300) : "";
  if (permalink.startsWith("https://www.instagram.com/")) pub.permalink = permalink;
  return pub;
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
      palabra: texto(x?.palabra, 120),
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
    // Dónde: una publicación específica (o todas si no hay). Qué: palabras o «cualquier comentario».
    const pub = validarPublicacion(x?.publicacion);
    if (pub === undefined) errores.push(`${n}: la publicación elegida no es válida.`);
    else if (pub) d.publicacion = pub;
    if (x?.cualquiera) {
      if (d.publicacion) d.cualquiera = true;
      else errores.push(`${n}: «cualquier comentario» solo se puede con una publicación específica.`);
    }
    const claves = clavesDe(d.palabra);
    if (!claves.length && !d.cualquiera) errores.push(`${n}: falta la palabra clave.`);
    const repetida = claves.find((c) => vistas.has(c));
    if (repetida) errores.push(`${n}: palabra repetida («${repetida}»).`);
    claves.forEach((c) => vistas.add(c));
    if (x?.responder_publico === false) d.responder_publico = false;
    if (d.responder_publico !== false && !d.respuesta_publica) errores.push(`${n}: falta la respuesta pública (o apágala).`);
    if (!d.mensaje_dm) errores.push(`${n}: falta el mensaje del DM.`);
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
