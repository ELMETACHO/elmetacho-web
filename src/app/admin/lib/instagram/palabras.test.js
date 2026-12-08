import { test } from "node:test";
import assert from "node:assert/strict";
import { buscarDisparador, esRespuestaPropia, guardarDisparadores, leerDisparadores, respuestasPublicas, validarDisparadores } from "./palabras.js";
import { redisMemoria } from "./redis-memoria.js";

const d = (palabra, extra = {}) => ({ id: palabra, palabra, respuesta_publica: "¡Enviado! Revisa tu DM 📩", mensaje_dm: "Aquí está", link: "https://mlabs.elmetacho.com/recursos/x", pedir_seguir: false, activa: true, ...extra });

test("coincide la palabra completa sin mayúsculas ni tildes; la primera gana", () => {
  const lista = [d("curso"), d("guía"), d("curso gratis")];
  assert.equal(buscarDisparador("Curso!!", lista)?.id, "curso");
  assert.equal(buscarDisparador("quiero el CURSO 🙏", lista)?.id, "curso");
  assert.equal(buscarDisparador("la GUIA porfa", lista)?.id, "guía");
  assert.equal(buscarDisparador("recursos", lista), null);
  assert.equal(buscarDisparador("me da el cursooo", lista), null);
  assert.equal(buscarDisparador("", lista), null);
  assert.equal(buscarDisparador("curso", [d("curso", { activa: false })]), null);
  assert.equal(buscarDisparador("el curso gratis ya", [d("curso gratis")])?.id, "curso gratis");
  assert.equal(buscarDisparador("gratis el curso", [d("curso gratis")]), null);
});

test("respuesta propia: el texto es igual a una respuesta configurada", () => {
  const lista = [d("curso", { respuesta_publica: "Te envié el curso 📩" })];
  assert.equal(esRespuestaPropia("te envie el curso 📩", lista), true);
  assert.equal(esRespuestaPropia("curso", lista), false);
});

test("validar: campos, link https, tope de 1000 bytes y palabras repetidas", () => {
  let n = 0;
  const nuevoId = () => `id${n++}`;
  const ok = validarDisparadores([{ palabra: " Curso ", respuesta_publica: "Listo", mensaje_dm: "Hola", link: "https://mlabs.elmetacho.com/r", pedir_seguir: 1, activa: true }], nuevoId);
  assert.deepEqual(ok, { errores: [], disparadores: [{ id: "id0", palabra: "Curso", respuesta_publica: "Listo", mensaje_dm: "Hola", link: "https://mlabs.elmetacho.com/r", pedir_seguir: true, activa: true }] });
  const malos = validarDisparadores([
    { palabra: "", respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" },
    { palabra: "a", respuesta_publica: "x", mensaje_dm: "x", link: "http://a.co" },
    { palabra: "b", respuesta_publica: "x", mensaje_dm: "ñ".repeat(500), link: "https://a.co" },
    { palabra: "Guía", respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" },
    { palabra: "guia", respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" },
  ], nuevoId);
  assert.equal(malos.errores.length, 4);
  assert.match(malos.errores.join(" "), /palabra/);
  assert.match(malos.errores.join(" "), /https/);
  assert.match(malos.errores.join(" "), /1000/);
  assert.match(malos.errores.join(" "), /repetida/);
  assert.deepEqual(validarDisparadores("no", nuevoId).errores, ["La lista no es válida."]);
});

test("guardar y leer por cuenta", async () => {
  const r = redisMemoria();
  assert.deepEqual(await leerDisparadores(r, "222"), []);
  await guardarDisparadores(r, "222", [d("curso")]);
  assert.equal((await leerDisparadores(r, "222"))[0].palabra, "curso");
  assert.deepEqual(await leerDisparadores(r, "111"), []);
});

test("variaciones: hasta 2 extra, sin vacías ni repetidas; sin variaciones no se guarda el campo", () => {
  const base = { palabra: "precio", respuesta_publica: "Te escribí 📩", mensaje_dm: "Hola", link: "https://a.co" };
  const v = validarDisparadores([{ ...base, variaciones: ["  Revisa tu DM ✨ ", "", "te escribí 📩", "Mira tus mensajes", "Una cuarta"] }], () => "x");
  assert.deepEqual(v.errores, []);
  assert.deepEqual(v.disparadores[0].variaciones, ["Revisa tu DM ✨", "Mira tus mensajes"]);
  assert.deepEqual(respuestasPublicas(v.disparadores[0]), ["Te escribí 📩", "Revisa tu DM ✨", "Mira tus mensajes"]);
  const sin = validarDisparadores([{ ...base, variaciones: "no es lista" }], () => "x");
  assert.equal("variaciones" in sin.disparadores[0], false);
  assert.deepEqual(respuestasPublicas(sin.disparadores[0]), ["Te escribí 📩"]);
});

test("respuesta propia: también reconoce cualquier variación", () => {
  const lista = [d("curso", { respuesta_publica: "Te envié el curso 📩", variaciones: ["Ya te llegó el curso ✨"] })];
  assert.equal(esRespuestaPropia("ya te llego el curso ✨", lista), true);
  assert.equal(esRespuestaPropia("te envie el curso 📩", lista), true);
});

test("entrega: se valida con la carpeta de la cuenta; con entrega el link es opcional", () => {
  const base = { palabra: "mapas", respuesta_publica: "Listo", mensaje_dm: "¿Te los envío? 👇", link: "" };
  const ok = validarDisparadores([{ ...base, entrega: { boton: "", archivo: { pathname: "dmatico/222/m.png" }, opciones: [] } }], () => "x", { prefijo: "dmatico/222/" });
  assert.deepEqual(ok.errores, []);
  assert.deepEqual(ok.disparadores[0].entrega, { boton: "Sí, envíamelo", archivo: { pathname: "dmatico/222/m.png", tipo: "imagen" }, opciones: [] });
  assert.match(validarDisparadores([base], () => "x").errores.join(" "), /https/);   // sin entrega, el link sigue siendo obligatorio
  const ajeno = validarDisparadores([{ ...base, entrega: { archivo: { pathname: "dmatico/999/m.png" } } }], () => "x", { prefijo: "dmatico/222/" });
  assert.match(ajeno.errores.join(" "), /#1: Contenido: el archivo no es válido/);
  const vacia = validarDisparadores([{ ...base, link: "https://a.co", entrega: { boton: "x", opciones: [] } }], () => "x");
  assert.equal("entrega" in vacia.disparadores[0], false);   // entrega sin archivo ni opciones no se guarda
});

test("seguir: textos propios opcionales (solo con «pedir que me siga»), recortados a los límites de Meta", () => {
  const base = { palabra: "guia", respuesta_publica: "Listo", mensaje_dm: "Hola", link: "https://a.co", pedir_seguir: true };
  const v = validarDisparadores([{ ...base, seguir: { mensaje: "  Sígueme y te la mando ", boton: "Ya te sigo, mándamela porfa", recordatorio: "" } }], () => "x");
  assert.deepEqual(v.errores, []);
  assert.deepEqual(v.disparadores[0].seguir, { mensaje: "Sígueme y te la mando", boton: "Ya te sigo, mándamel" });
  const sin = validarDisparadores([{ ...base, pedir_seguir: false, seguir: { mensaje: "x" } }], () => "x");
  assert.equal("seguir" in sin.disparadores[0], false);
  const vacio = validarDisparadores([{ ...base, seguir: { mensaje: " ", boton: "", recordatorio: "" } }], () => "x");
  assert.equal("seguir" in vacio.disparadores[0], false);
  assert.match(validarDisparadores([{ ...base, seguir: { mensaje: "ñ".repeat(600) } }], () => "x").errores.join(" "), /1000/);
});

test("pausa entre mensajes: 0 a 15 segundos; fuera de rango se ajusta y 0 no se guarda", () => {
  const base = { palabra: "p", respuesta_publica: "r", mensaje_dm: "m", link: "https://a.co" };
  const v = (pausa) => validarDisparadores([{ ...base, pausa }], () => "x").disparadores[0].pausa;
  assert.equal(v(4), 4);
  assert.equal(v(99), 15);
  assert.equal(v(-3), undefined);
  assert.equal(v("6"), 6);
  assert.equal(v(0), undefined);
  assert.equal(v("hola"), undefined);
});

test("varias palabras separadas por coma: cualquiera dispara; no se repiten entre reglas", () => {
  const lista = [d("precio, precios, presio")];
  assert.equal(buscarDisparador("cuál es el PRESIO?", lista)?.id, "precio, precios, presio");
  assert.equal(buscarDisparador("precios porfa", lista)?.id, "precio, precios, presio");
  assert.equal(buscarDisparador("hola", lista), null);
  const v = validarDisparadores([
    { palabra: "precio, precios", respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" },
    { palabra: "valor, PRECIOS", respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" },
  ], () => "x");
  assert.match(v.errores.join(" "), /repetida/);
});

test("publicación: una regla atada a una publicación solo responde ahí; sin publicación, en todas", () => {
  const lista = [d("mapas", { id: "solo", publicacion: { tipo: "una", id: "m1" } }), d("guia")];
  assert.equal(buscarDisparador("mapas", lista, "m1")?.id, "solo");
  assert.equal(buscarDisparador("mapas", lista, "m2"), null);
  assert.equal(buscarDisparador("guia", lista, "m2")?.id, "guia");
});

test("cualquier comentario: solo con publicación específica y después de las palabras", () => {
  const lista = [d("", { id: "todo", cualquiera: true, publicacion: { tipo: "una", id: "m1" } }), d("precio")];
  assert.equal(buscarDisparador("me encanta", lista, "m1")?.id, "todo");
  assert.equal(buscarDisparador("precio", lista, "m1")?.id, "precio");   // la palabra gana aunque esté después
  assert.equal(buscarDisparador("me encanta", lista, "m2"), null);
  const base = { respuesta_publica: "x", mensaje_dm: "x", link: "https://a.co" };
  assert.match(validarDisparadores([{ ...base, palabra: "", cualquiera: true }], () => "x").errores.join(" "), /publicación específica/);
  const ok = validarDisparadores([{ ...base, palabra: "", cualquiera: true, publicacion: { tipo: "una", id: "m1", permalink: "https://www.instagram.com/p/x/" } }], () => "x");
  assert.deepEqual(ok.errores, []);
  assert.deepEqual(ok.disparadores[0].publicacion, { tipo: "una", id: "m1", permalink: "https://www.instagram.com/p/x/" });
});

test("respuesta pública opcional: apagada no exige texto", () => {
  const v = validarDisparadores([{ palabra: "p", responder_publico: false, respuesta_publica: "", mensaje_dm: "m", link: "https://a.co" }], () => "x");
  assert.deepEqual(v.errores, []);
  assert.equal(v.disparadores[0].responder_publico, false);
  assert.match(validarDisparadores([{ palabra: "p", respuesta_publica: "", mensaje_dm: "m", link: "https://a.co" }], () => "x").errores.join(" "), /respuesta pública/);
});
