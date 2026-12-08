// automatizacion.js — comentario con palabra clave → respuesta pública + respuesta privada; «Ya te sigo» → link
// (spec 2026-10-25 §4.4–4.5). La doc de Meta no dice si una respuesta privada admite botones: por eso cualquier
// mensaje del usuario con espera vigente cuenta como «Ya te sigo».
import { clave } from "./claves.js";
import { pausaVigente } from "./estado.js";
import { tokenInvalido } from "./graph.js";
import { buscarDisparador, esRespuestaPropia, respuestasPublicas } from "./palabras.js";
import { PAYLOAD_ENTREGA, SEGUIR_RESPALDO, hayEntrega, leerOpcion, mensajesEntrega, mensajesOpcion, textosSeguir } from "./entrega.js";

export const BOTON = "Ya te sigo";
export const PAYLOAD = "YA_TE_SIGO";
const DIA_S = 86400;
const conBoton = (text, title = BOTON, payload = PAYLOAD) => ({ text, quick_replies: [{ content_type: "text", title, payload }] });
const conLink = (d) => ({ text: `${d.mensaje_dm}\n${d.link}` });

// Último DM que MLABS envió por la cuenta: el panel lo muestra para que la marca (y el revisor de Meta) vea el envío.
// Solo la hora, la palabra, el tipo y el texto (que es de la marca); nada de quien lo recibe. Se borra con la cuenta.
const ULTIMO_DM_S = 8 * DIA_S;
async function anotarDm(r, cuenta, ahora, d, tipo, mensaje) {
  try {
    await r.set(clave(cuenta, "ultimo_dm"), JSON.stringify({ hora: ahora(), palabra: d.palabra, tipo, texto: mensaje.text }), { expiration: { type: "EX", value: ULTIMO_DM_S } });
  } catch (e) {
    console.error(`instagram: no se pudo anotar el último DM de ${cuenta} (${e?.message})`);
  }
}
export async function leerUltimoDm(r, cuenta) {
  const v = await r.get(clave(cuenta, "ultimo_dm"));
  if (!v) return null;
  try { return JSON.parse(v); } catch { return null; }
}

const sinEnlace = async () => { throw new Error("falta el enlace de archivos (Blob)"); };

export async function atenderComentario({ r, graph, disparadores, fallo, token, ahora = Date.now, azar = Math.random }, a) {
  if (!a.id || !a.usuario || a.usuario === a.cuenta) return "propio";
  if (await pausaVigente(r, a.cuenta, token)) return "pausa";
  const d = buscarDisparador(a.texto, disparadores, a.media ?? null);
  if (!d || esRespuestaPropia(a.texto, disparadores)) return "sin palabra";
  const nuevo = await r.set(clave(a.cuenta, "respondido", a.id), "1", { condition: "NX", expiration: { type: "EX", value: 8 * DIA_S } });
  if (!nuevo) return "repetido";
  if (!a.respuestaA && d.responder_publico !== false) {   // Meta solo deja responder en público comentarios de primer nivel; al resto solo va el DM
    try {
      const opciones = respuestasPublicas(d);   // variaciones al azar: así no se repite siempre el mismo texto
      await graph.responderComentario(a.id, opciones[Math.min(opciones.length - 1, Math.floor(azar() * opciones.length))]);
    } catch (e) {
      await fallo(e);
    }
  }
  try {
    if (d.pedir_seguir || hayEntrega(d)) {
      await r.set(clave(a.cuenta, "esperando", a.usuario), d.id, { expiration: { type: "EX", value: DIA_S } });   // antes de enviar: el toque puede llegar enseguida
      const t = textosSeguir(d);
      const [m, solo] = d.pedir_seguir
        ? [conBoton(t.mensaje, t.boton), { text: d.seguir?.mensaje ? `${t.mensaje}
${SEGUIR_RESPALDO}` : "Para recibirlo, sígueme y respóndeme cualquier mensaje 👇" }]
        : [conBoton(d.entrega.apertura || d.mensaje_dm, d.entrega.boton, PAYLOAD_ENTREGA), { text: `${d.entrega.apertura || d.mensaje_dm}
Respóndeme cualquier mensaje y te lo envío 👇` }];
      await anotarDm(r, a.cuenta, ahora, d, "comentario", await privadoConRespaldo(graph, a.cuenta, a.id, m, solo));
    } else {
      const m = conLink(d);
      await graph.privado(a.cuenta, a.id, m);
      await anotarDm(r, a.cuenta, ahora, d, "comentario", m);
    }
    return "enviado";
  } catch (e) {
    await fallo(e);
    return "fallo";
  }
}

// Si Meta rechaza el botón en la respuesta privada, se reintenta una vez con solo texto (cualquier mensaje cuenta).
// Devuelve el mensaje que salió.
async function privadoConRespaldo(graph, cuenta, id, m, solo) {
  try {
    await graph.privado(cuenta, id, m);
    return m;
  } catch (e) {
    if (tokenInvalido(e)) throw e;
    await graph.privado(cuenta, id, solo);
    return solo;
  }
}

// Envía varios mensajes en orden; en el último DM anotado queda el último texto (o el del archivo).
// Con pausa (d.pausa segundos) el primero sale ya y el resto se envía DESPUÉS de responder a Meta (despues = after de
// Next), cada uno precedido de «escribiendo…» y la espera. Sin despues (o sin pausa) sale todo de una.
async function enviarVarios({ r, graph, ahora, despues, esperar = dormir, fallo }, cuenta, usuario, d, ms) {
  const uno = async (m, rr = r) => {
    await graph.mensaje(cuenta, usuario, m);
    await anotarDm(rr, cuenta, ahora, d, "mensaje", m.text ? m : { text: m.attachment ? `[${m.attachment.type === "video" ? "video" : "imagen"}]` : "" });
  };
  if (!d.pausa || !despues || ms.length < 2) { for (const m of ms) await uno(m); return; }
  await uno(ms[0]);
  // despues entrega una conexión de Redis nueva (la del webhook ya se cerró al responder); en pruebas, la misma.
  despues(async (rr = r) => {
    try {
      for (const m of ms.slice(1)) {
        try { await graph.escribiendo?.(cuenta, usuario); } catch { /* «escribiendo…» es un adorno: si Meta no lo acepta, se sigue */ }
        await esperar(d.pausa * 1000);
        await uno(m, rr);
      }
    } catch (e) {
      await fallo?.(e);
    }
  });
}
const dormir = (ms) => new Promise((ok) => setTimeout(ok, ms));

export async function atenderMensaje({ r, graph, disparadores, fallo, token, ahora = Date.now, enlace = sinEnlace, despues = null, esperar }, a) {
  const envio = { r, graph, ahora, despues, esperar, fallo };
  // Toque en una opción del menú: no necesita espera (la persona acaba de escribir, la ventana de 24 h está abierta).
  const op = leerOpcion(a.payload);
  if (op && a.usuario) {
    const d = disparadores.find((x) => x.id === op.id && x.activa !== false);
    const ms = d ? await mensajesOpcion(d, op.n, enlace).catch(() => null) : null;
    if (ms) {
      if (await pausaVigente(r, a.cuenta, token)) return "pausa";
      try {
        await enviarVarios(envio, a.cuenta, a.usuario, d, ms);
        return "opcion";
      } catch (e) {
        await fallo(e);
        return "fallo";
      }
    }
  }
  const k = clave(a.cuenta, "esperando", a.usuario);
  const idD = a.usuario ? await r.get(k) : null;
  if (!idD) return "sin espera";
  if (await pausaVigente(r, a.cuenta, token)) return "pausa";
  const d = disparadores.find((x) => x.id === idD);
  if (!d) { await r.del(k); return "sin disparador"; }
  try {
    if (!d.pedir_seguir || await graph.sigue(a.usuario)) {
      const ms = hayEntrega(d) ? await mensajesEntrega(d, enlace) : [conLink(d)];
      await enviarVarios(envio, a.cuenta, a.usuario, d, ms);
      await r.del(k);
      return "enviado";
    }
    const t = textosSeguir(d);
    const m = conBoton(t.recordatorio, t.boton);
    await graph.mensaje(a.cuenta, a.usuario, m);
    await anotarDm(r, a.cuenta, ahora, d, "mensaje", m);
    return "no sigue";
  } catch (e) {
    await fallo(e);
    return "fallo";
  }
}
