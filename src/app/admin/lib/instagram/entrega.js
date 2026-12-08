// entrega.js — botón «Envíamelo», imagen o video y menú de opciones (plan 2026-12-07, entrega 2).
// Límites de Meta (Instagram API with Instagram Login, verificados el 7 dic 2026): respuestas rápidas de hasta 20
// caracteres (13 como máximo; usamos 10) que desaparecen al tocar una; texto de 1000 bytes; imagen png/jpeg de 8 MB;
// video mp4/mov/webm de 25 MB, enviados por URL.
export const BOTON_ENTREGA = "Sí, envíamelo";
// «Pedir que me siga»: textos por defecto (la marca puede cambiarlos). El botón es una respuesta rápida (≤ 20).
export const SEGUIR_DEF = { mensaje: "Para recibirlo, sígueme y toca 👇", boton: "Ya te sigo", recordatorio: "Aún no me sigues 🙂 Sígueme y vuelve a tocar el botón" };
export const SEGUIR_RESPALDO = "Cuando me sigas, respóndeme cualquier mensaje 👇";
export const PAYLOAD_ENTREGA = "ENTREGA";
export const MAX_OPCIONES = 10;
export const MAX_TITULO = 20;
export const MAX_BYTES = { imagen: 8 * 1024 * 1024, video: 25 * 1024 * 1024 };
export const TIPOS_MIME = { imagen: ["image/png", "image/jpeg"], video: ["video/mp4", "video/quicktime", "video/webm"] };
const EXT = { png: "imagen", jpg: "imagen", jpeg: "imagen", mp4: "video", mov: "video", webm: "video" };
const PREGUNTA = "¿Qué más te interesa? 👇";

const texto = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const bytes = (s) => Buffer.byteLength(s, "utf8");
const normal = (s) => String(s ?? "").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();

export function tipoArchivo(pathname) {
  const m = /\.([a-z0-9]+)$/i.exec(String(pathname ?? ""));
  return (m && EXT[m[1].toLowerCase()]) || null;
}

// El archivo debe estar en la carpeta de la cuenta (prefijo) y ser de un tipo que Meta acepta.
function validarArchivo(x, prefijo, donde, errores) {
  if (!x) return null;
  const pathname = texto(x?.pathname, 300);
  const tipo = tipoArchivo(pathname);
  if (!prefijo || !pathname.startsWith(prefijo) || pathname.includes("..") || !tipo) {
    errores.push(`${donde}: el archivo no es válido (sube una imagen PNG/JPG o un video MP4/MOV/WEBM).`);
    return null;
  }
  const nombre = texto(x?.nombre, 80);   // nombre original, solo para mostrarlo en el panel
  return nombre ? { pathname, tipo, nombre } : { pathname, tipo };
}

function validarLink(v, donde, errores) {
  const link = texto(v, 500);
  if (!link) return "";
  let url = null;
  try { url = new URL(link); } catch { /* se avisa abajo */ }
  if (url?.protocol !== "https:") errores.push(`${donde}: el link debe empezar por https://`);
  return link;
}

export function validarEntrega(x, prefijo) {
  const errores = [];
  const entrega = { boton: texto(x?.boton, MAX_TITULO) || BOTON_ENTREGA };
  // Mensaje de apertura (como el «Opening DM» de ManyChat): el primer DM, con el botón. Sin él se usa el mensaje del DM.
  const apertura = texto(x?.apertura, 900);
  if (apertura) entrega.apertura = apertura;
  const archivo = validarArchivo(x?.archivo, prefijo, "Contenido", errores);
  if (archivo) entrega.archivo = archivo;
  const lista = Array.isArray(x?.opciones) ? x.opciones : [];
  if (lista.length > MAX_OPCIONES) errores.push(`Máximo ${MAX_OPCIONES} opciones.`);
  const vistos = new Set();
  entrega.opciones = lista.slice(0, MAX_OPCIONES).map((o, i) => {
    const n = `Opción ${i + 1}`;
    const op = { titulo: texto(o?.titulo, MAX_TITULO), mensaje: texto(o?.mensaje, 900) };
    if (!op.titulo) errores.push(`${n}: falta el texto del botón.`);
    else if (vistos.has(normal(op.titulo))) errores.push(`${n}: botón repetido («${op.titulo}»).`);
    vistos.add(normal(op.titulo));
    const link = validarLink(o?.link, n, errores);
    if (link) op.link = link;
    const a = validarArchivo(o?.archivo, prefijo, n, errores);
    if (a) op.archivo = a;
    if (!op.mensaje && !op.archivo) errores.push(`${n}: falta el mensaje o el archivo.`);
    if (bytes(link ? `${op.mensaje}\n${link}` : op.mensaje) > 1000) errores.push(`${n}: el mensaje con el link pasa de 1000 bytes (límite de Instagram).`);
    return op;
  });
  return { entrega: errores.length ? null : entrega, errores };
}

export const hayEntrega = (d) => Boolean(d?.entrega && (d.entrega.archivo || d.entrega.opciones?.length));

const adjunto = async (a, enlace) => ({ attachment: { type: a.tipo === "video" ? "video" : "image", payload: { url: await enlace(a.pathname) } } });

export function menuOpciones(d) {
  const ops = d?.entrega?.opciones ?? [];
  if (!ops.length) return null;
  return { text: PREGUNTA, quick_replies: ops.map((o, i) => ({ content_type: "text", title: o.titulo, payload: `OPCION:${d.id}:${i}` })) };
}

export function leerOpcion(payload) {
  const m = /^OPCION:([^:]+):(\d+)$/.exec(String(payload ?? ""));
  return m ? { id: m[1], n: Number(m[2]) } : null;
}

// Lo que llega al tocar «Envíamelo»: el archivo, el link de la palabra y el menú (si hay opciones).
export async function mensajesEntrega(d, enlace) {
  const ms = [];
  if (d.entrega?.archivo) ms.push(await adjunto(d.entrega.archivo, enlace));
  // Con apertura, al tocar el botón llega el «DM con el link» completo; sin ella (reglas viejas) solo el link.
  const t = d.entrega?.apertura ? [d.mensaje_dm, d.link].filter(Boolean).join("\n") : d.link;
  if (t) ms.push({ text: t });
  const menu = menuOpciones(d);
  if (menu) ms.push(menu);
  return ms;
}

// Lo que llega al tocar una opción: su archivo, su mensaje con link y otra vez el menú (para seguir eligiendo).
export async function mensajesOpcion(d, n, enlace) {
  const o = d?.entrega?.opciones?.[n];
  if (!o) return null;
  const ms = [];
  if (o.archivo) ms.push(await adjunto(o.archivo, enlace));
  const t = o.link ? `${o.mensaje}\n${o.link}`.trim() : o.mensaje;
  if (t) ms.push({ text: t });
  ms.push(menuOpciones(d));
  return ms;
}

// Textos propios de «Pedir que me siga»: solo se guardan los que la marca escribió (el resto usa SEGUIR_DEF).
export function validarSeguir(x) {
  const errores = [], seguir = {};
  const m = texto(x?.mensaje, 900), b = texto(x?.boton, MAX_TITULO), r = texto(x?.recordatorio, 900);
  if (m) seguir.mensaje = m;
  if (b) seguir.boton = b;
  if (r) seguir.recordatorio = r;
  if (bytes(`${m}
${SEGUIR_RESPALDO}`) > 1000 || bytes(r) > 1000) errores.push("el mensaje para seguir pasa de 1000 bytes (límite de Instagram).");
  return { seguir: Object.keys(seguir).length ? seguir : null, errores };
}
export const textosSeguir = (d) => ({ ...SEGUIR_DEF, ...(d?.seguir ?? {}) });
