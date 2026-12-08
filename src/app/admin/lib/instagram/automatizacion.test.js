import { test } from "node:test";
import assert from "node:assert/strict";
import { redisMemoria } from "./redis-memoria.js";
import { pausar } from "./estado.js";
import { ErrorMeta } from "./graph.js";
import { atenderComentario, atenderMensaje, BOTON, leerUltimoDm } from "./automatizacion.js";

const curso = { id: "d1", palabra: "curso", respuesta_publica: "¡Enviado! Revisa tu DM 📩", mensaje_dm: "Aquí está el curso", link: "https://mlabs.elmetacho.com/recursos/curso", pedir_seguir: false, activa: true };
const conSeguir = { ...curso, id: "d2", palabra: "guia", pedir_seguir: true };

function montar({ sigue = true, falla = null } = {}) {
  const llamadas = [], fallos = [];
  const graph = {
    responderComentario: async (id, t) => { if (falla === "publica") throw new Error("no se puede"); llamadas.push(["publica", id, t]); },
    privado: async (c, id, m) => {
      if (falla === "privado") throw new Error("7 días");
      if (falla === "boton" && m.quick_replies) throw new ErrorMeta("quick_replies no permitido", 100);
      if (falla === "token") throw new ErrorMeta("Invalid OAuth", 190);
      llamadas.push(["privado", id, m]);
    },
    mensaje: async (c, u, m) => llamadas.push(["mensaje", u, m]),
    sigue: async () => sigue,
  };
  return { deps: { r: redisMemoria(), graph, disparadores: [curso, conSeguir], fallo: async (e) => fallos.push(e.message) }, llamadas, fallos };
}
const com = (texto, extra = {}) => ({ tipo: "comentario", cuenta: "222", id: "c1", usuario: "u1", texto, ...extra });

test("comentario con palabra: respuesta pública y DM con el link; repetido no responde dos veces", async () => {
  const { deps, llamadas } = montar();
  assert.equal(await atenderComentario(deps, com("quiero el CURSO")), "enviado");
  assert.deepEqual(llamadas, [
    ["publica", "c1", "¡Enviado! Revisa tu DM 📩"],
    ["privado", "c1", { text: "Aquí está el curso\nhttps://mlabs.elmetacho.com/recursos/curso" }],
  ]);
  assert.equal(await atenderComentario(deps, com("quiero el CURSO")), "repetido");
  assert.equal(llamadas.length, 2);
});

test("no se responde a sí misma (por id ni por texto igual a la respuesta) ni a comentarios sin palabra", async () => {
  const { deps, llamadas } = montar();
  deps.disparadores = [{ ...curso, respuesta_publica: "Te envié el curso 📩" }];   // la respuesta contiene la palabra
  assert.equal(await atenderComentario(deps, com("curso", { usuario: "222" })), "propio");
  assert.equal(await atenderComentario(deps, com("Te envié el curso 📩", { id: "c9", usuario: "u7" })), "sin palabra");
  assert.equal(await atenderComentario(deps, com("qué bonito", { id: "c8" })), "sin palabra");
  assert.equal(llamadas.length, 0);
});

test("si falla la respuesta pública igual va el DM; si falla el DM se anota", async () => {
  const a = montar({ falla: "publica" });
  assert.equal(await atenderComentario(a.deps, com("curso")), "enviado");
  assert.equal(a.llamadas[0][0], "privado");
  assert.deepEqual(a.fallos, ["no se puede"]);
  const b = montar({ falla: "privado" });
  assert.equal(await atenderComentario(b.deps, com("curso")), "fallo");
  assert.deepEqual(b.fallos, ["7 días"]);
});

test("pedir que siga: botón, y al escribir revisa si sigue", async () => {
  const { deps, llamadas } = montar({ sigue: false });
  assert.equal(await atenderComentario(deps, com("la guía")), "enviado");
  assert.equal(llamadas[1][2].quick_replies[0].title, BOTON);
  const msg = { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "YA_TE_SIGO" };
  assert.equal(await atenderMensaje(deps, msg), "no sigue");
  assert.match(llamadas[2][2].text, /Aún no me sigues/);
  deps.graph.sigue = async () => true;
  assert.equal(await atenderMensaje(deps, { ...msg, payload: null }), "enviado");   // cualquier mensaje sirve
  assert.deepEqual(llamadas[3], ["mensaje", "u1", { text: "Aquí está el curso\nhttps://mlabs.elmetacho.com/recursos/curso" }]);
  assert.equal(await atenderMensaje(deps, msg), "sin espera");
});

test("en pausa no responde nada", async () => {
  const { deps, llamadas } = montar();
  await deps.r.set("ig:222:pausa", "1");
  assert.equal(await atenderComentario(deps, com("curso")), "pausa");
  assert.equal(llamadas.length, 0);
});

test("pedir seguir: si Meta rechaza el botón, reintenta con solo texto y la espera queda", async () => {
  const { deps, llamadas, fallos } = montar({ falla: "boton" });
  assert.equal(await atenderComentario(deps, com("la guía")), "enviado");
  const priv = llamadas.filter((l) => l[0] === "privado");
  assert.equal(priv.length, 1);
  assert.equal(priv[0][2].quick_replies, undefined);
  assert.match(priv[0][2].text, /sígueme y respóndeme cualquier mensaje/);
  assert.equal(await deps.r.get("ig:222:esperando:u1"), "d2");
  assert.equal(fallos.length, 0);
});

test("pedir seguir: con token inválido no reintenta", async () => {
  const { deps, llamadas, fallos } = montar({ falla: "token" });
  assert.equal(await atenderComentario(deps, com("la guía")), "fallo");
  assert.equal(llamadas.filter((l) => l[0] === "privado").length, 0);
  assert.deepEqual(fallos, ["Invalid OAuth"]);
});

test("respuesta a otro comentario: no hay respuesta pública ni fallo, pero sí el DM", async () => {
  const { deps, llamadas, fallos } = montar();
  assert.equal(await atenderComentario(deps, com("curso", { respuestaA: "c0" })), "enviado");
  assert.deepEqual(llamadas.map((l) => l[0]), ["privado"]);
  assert.equal(fallos.length, 0);
});

test("la pausa termina al llegar un token distinto", async () => {
  const { deps, llamadas } = montar();
  await pausar(deps.r, "222", async () => {}, "x", "VIEJO");
  assert.equal(await atenderComentario({ ...deps, token: "VIEJO" }, com("curso")), "pausa");
  assert.equal(await atenderComentario({ ...deps, token: "NUEVO" }, com("curso")), "enviado");
  assert.equal(llamadas.length, 2);
});

test("cada DM enviado queda anotado como el último (hora, palabra, tipo y texto), 8 días", async () => {
  const { deps } = montar({ sigue: false });
  deps.ahora = () => 1000;
  assert.equal(await leerUltimoDm(deps.r, "222"), null);
  await atenderComentario(deps, com("curso"));
  assert.deepEqual(await leerUltimoDm(deps.r, "222"), { hora: 1000, palabra: "curso", tipo: "comentario", texto: "Aquí está el curso\nhttps://mlabs.elmetacho.com/recursos/curso" });
  deps.ahora = () => 2000;
  await atenderComentario(deps, com("la guía", { id: "c2" }));
  assert.equal((await leerUltimoDm(deps.r, "222")).texto, "Para recibirlo, sígueme y toca 👇");
  deps.ahora = () => 3000;
  await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1" });
  assert.deepEqual(await leerUltimoDm(deps.r, "222"), { hora: 3000, palabra: "guia", tipo: "mensaje", texto: "Aún no me sigues 🙂 Sígueme y vuelve a tocar el botón" });
});

test("si el DM falla no se anota; si anotar falla, el envío sigue contando como enviado", async () => {
  const a = montar({ falla: "privado" });
  await atenderComentario(a.deps, com("curso"));
  assert.equal(await leerUltimoDm(a.deps.r, "222"), null);
  const b = montar();
  const setReal = b.deps.r.set;
  b.deps.r.set = async (k, ...x) => { if (k.endsWith(":ultimo_dm")) throw new Error("redis caído"); return setReal(k, ...x); };
  assert.equal(await atenderComentario(b.deps, com("curso")), "enviado");
});

test("variaciones: la respuesta pública se elige al azar entre la principal y las variaciones", async () => {
  const conVar = { ...curso, variaciones: ["Revisa tu DM ✨", "Mira tus mensajes 👀"] };
  const vistas = [];
  for (const [i, azar] of [0, 0.4, 0.99].entries()) {
    const { deps, llamadas } = montar();
    deps.disparadores = [conVar];
    deps.azar = () => azar;
    await atenderComentario(deps, com("curso", { id: `c${i}` }));
    vistas.push(llamadas[0][2]);
  }
  assert.deepEqual(vistas, ["¡Enviado! Revisa tu DM 📩", "Revisa tu DM ✨", "Mira tus mensajes 👀"]);
});

const mapas = {
  id: "d3", palabra: "mapas", respuesta_publica: "Listo 📩", mensaje_dm: "¿Te envío los mapas? 👇", link: "", pedir_seguir: false, activa: true,
  entrega: { boton: "Sí, envíamelo", archivo: { pathname: "dmatico/222/m.png", tipo: "imagen" }, opciones: [{ titulo: "Precios", mensaje: "Estos son", link: "https://a.co/p" }, { titulo: "Horarios", mensaje: "De 8 a 6" }] },
};
const conEntrega = (opts) => { const m = montar(opts); m.deps.disparadores = [mapas, { ...mapas, id: "d4", palabra: "mapa seguir", pedir_seguir: true }]; m.deps.enlace = async (p) => `https://blob/${p}`; return m; };

test("entrega: el primer DM lleva el botón; al tocarlo llegan la imagen y el menú", async () => {
  const { deps, llamadas, fallos } = conEntrega();
  assert.equal(await atenderComentario(deps, com("quiero los MAPAS")), "enviado");
  const priv = llamadas.find((l) => l[0] === "privado")[2];
  assert.equal(priv.text, "¿Te envío los mapas? 👇");
  assert.deepEqual(priv.quick_replies.map((q) => [q.title, q.payload]), [["Sí, envíamelo", "ENTREGA"]]);
  assert.equal(await deps.r.get("ig:222:esperando:u1"), "d3");
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "ENTREGA" }), "enviado");
  const env = llamadas.filter((l) => l[0] === "mensaje").map((l) => l[2]);
  assert.deepEqual(env[0], { attachment: { type: "image", payload: { url: "https://blob/dmatico/222/m.png" } } });
  assert.deepEqual(env[1].quick_replies.map((q) => q.payload), ["OPCION:d3:0", "OPCION:d3:1"]);
  assert.equal(await deps.r.get("ig:222:esperando:u1"), null);
  assert.equal(fallos.length, 0);
});

test("entrega: al tocar una opción llega su contenido y otra vez el menú, sin necesitar espera", async () => {
  const { deps, llamadas } = conEntrega();
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u9", payload: "OPCION:d3:0" }), "opcion");
  const env = llamadas.map((l) => l[2]);
  assert.deepEqual(env[0], { text: "Estos son\nhttps://a.co/p" });
  assert.equal(env[1].quick_replies.length, 2);
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u9", payload: "OPCION:d3:7" }), "sin espera");
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u9", payload: "OPCION:zz:0" }), "sin espera");
  assert.equal(llamadas.length, 2);
});

test("entrega + pedir seguir: si no sigue, recordatorio; si sigue, llega la entrega", async () => {
  const { deps, llamadas } = conEntrega({ sigue: false });
  assert.equal(await atenderComentario(deps, com("mapa seguir")), "enviado");
  assert.match(llamadas.find((l) => l[0] === "privado")[2].text, /sígueme/);
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "YA_TE_SIGO" }), "no sigue");
  deps.graph.sigue = async () => true;
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: null }), "enviado");
  assert.equal(llamadas.at(-2)[2].attachment.type, "image");
});

test("entrega: si Meta rechaza el botón del primer DM, va en texto pidiendo responder", async () => {
  const { deps, llamadas } = conEntrega({ falla: "boton" });
  assert.equal(await atenderComentario(deps, com("mapas")), "enviado");
  const priv = llamadas.filter((l) => l[0] === "privado");
  assert.equal(priv.length, 1);
  assert.match(priv[0][2].text, /^¿Te envío los mapas\? 👇\nRespóndeme cualquier mensaje y te lo envío/);
});

test("seguir con textos propios: primer DM, botón y recordatorio personalizados", async () => {
  const { deps, llamadas } = montar({ sigue: false });
  deps.disparadores = [{ ...conSeguir, seguir: { mensaje: "Sígueme y te mando la guía 🙌", boton: "¡Listo, te sigo!", recordatorio: "Todavía no veo tu follow 👀" } }];
  assert.equal(await atenderComentario(deps, com("la guía")), "enviado");
  const priv = llamadas.find((l) => l[0] === "privado")[2];
  assert.equal(priv.text, "Sígueme y te mando la guía 🙌");
  assert.equal(priv.quick_replies[0].title, "¡Listo, te sigo!");
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "YA_TE_SIGO" }), "no sigue");
  const rec = llamadas.at(-1)[2];
  assert.equal(rec.text, "Todavía no veo tu follow 👀");
  assert.equal(rec.quick_replies[0].title, "¡Listo, te sigo!");
});

test("seguir con texto propio: si Meta rechaza el botón, el texto propio va con la instrucción de responder", async () => {
  const { deps, llamadas } = montar({ falla: "boton" });
  deps.disparadores = [{ ...conSeguir, seguir: { mensaje: "Sígueme y te mando la guía 🙌" } }];
  await atenderComentario(deps, com("la guía"));
  assert.equal(llamadas.find((l) => l[0] === "privado")[2].text, "Sígueme y te mando la guía 🙌\nCuando me sigas, respóndeme cualquier mensaje 👇");
});

test("pausa: el primer mensaje sale ya; los demás, después de responder a Meta, con «escribiendo…» y la espera", async () => {
  const { deps, llamadas } = conEntrega();
  deps.disparadores = [{ ...mapas, pausa: 4 }];
  const tareas = [], esperas = [];
  deps.despues = (fn) => tareas.push(fn);
  deps.esperar = async (ms) => esperas.push(ms);
  deps.graph.escribiendo = async (c, u) => llamadas.push(["escribiendo", u]);
  await deps.r.set("ig:222:esperando:u1", "d3");
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "ENTREGA" }), "enviado");
  assert.deepEqual(llamadas.map((l) => l[0]), ["mensaje"]);   // la imagen sale de una
  assert.equal(tareas.length, 1);
  await tareas[0]();
  assert.deepEqual(llamadas.map((l) => l[0]), ["mensaje", "escribiendo", "mensaje"]);
  assert.deepEqual(esperas, [4000]);
});

test("pausa: si falla «escribiendo…» igual se envía; sin despues (pruebas viejas) se envía todo de una", async () => {
  const { deps, llamadas } = conEntrega();
  deps.disparadores = [{ ...mapas, pausa: 2 }];
  deps.despues = async (fn) => fn();
  deps.esperar = async () => {};
  deps.graph.escribiendo = async () => { throw new Error("no soportado"); };
  assert.equal(await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u9", payload: "OPCION:d3:0" }), "opcion");
  assert.deepEqual(llamadas.map((l) => l[0]), ["mensaje", "mensaje"]);
  const b = conEntrega();
  b.deps.disparadores = [{ ...mapas, pausa: 2 }];
  assert.equal(await atenderMensaje(b.deps, { tipo: "mensaje", cuenta: "222", usuario: "u9", payload: "OPCION:d3:0" }), "opcion");
  assert.equal(b.llamadas.length, 2);
});

test("sin respuesta pública: solo va el DM", async () => {
  const { deps, llamadas } = montar();
  deps.disparadores = [{ ...curso, responder_publico: false }];
  assert.equal(await atenderComentario(deps, com("curso")), "enviado");
  assert.deepEqual(llamadas.map((l) => l[0]), ["privado"]);
});

test("publicación específica: el comentario de otra publicación no responde", async () => {
  const { deps, llamadas } = montar();
  deps.disparadores = [{ ...curso, publicacion: { tipo: "una", id: "m1" } }];
  assert.equal(await atenderComentario(deps, com("curso", { media: "m2" })), "sin palabra");
  assert.equal(await atenderComentario(deps, com("curso", { id: "c2", media: "m1" })), "enviado");
  assert.equal(llamadas.length, 2);
});

test("mensaje de apertura: el primer DM es la apertura y, al tocar, llega el DM con el link", async () => {
  const { deps, llamadas } = conEntrega();
  deps.disparadores = [{ ...mapas, mensaje_dm: "Aquí están 👇", link: "https://a.co/m", entrega: { ...mapas.entrega, apertura: "¡Gracias por comentar! ¿Te los envío?", opciones: [] } }];
  await atenderComentario(deps, com("mapas"));
  assert.equal(llamadas.find((l) => l[0] === "privado")[2].text, "¡Gracias por comentar! ¿Te los envío?");
  await atenderMensaje(deps, { tipo: "mensaje", cuenta: "222", usuario: "u1", payload: "ENTREGA" });
  const env = llamadas.filter((l) => l[0] === "mensaje").map((l) => l[2]);
  assert.equal(env[0].attachment.type, "image");
  assert.deepEqual(env[1], { text: "Aquí están 👇\nhttps://a.co/m" });
});
