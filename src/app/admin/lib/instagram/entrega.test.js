import { test } from "node:test";
import assert from "node:assert/strict";
import { BOTON_ENTREGA, PAYLOAD_ENTREGA, hayEntrega, leerOpcion, menuOpciones, mensajesEntrega, mensajesOpcion, tipoArchivo, validarEntrega } from "./entrega.js";

const P = "dmatico/222/";

test("tipoArchivo: imagen png/jpg, video mp4/mov/webm; el resto no", () => {
  assert.equal(tipoArchivo("dmatico/222/a.PNG"), "imagen");
  assert.equal(tipoArchivo("dmatico/222/a-x1.jpeg"), "imagen");
  assert.equal(tipoArchivo("dmatico/222/v.mov"), "video");
  assert.equal(tipoArchivo("dmatico/222/v.webm"), "video");
  assert.equal(tipoArchivo("dmatico/222/x.gif"), null);
  assert.equal(tipoArchivo(""), null);
});

test("validarEntrega: botón por defecto, recorta a 20, archivo de la carpeta y opciones limpias", () => {
  const { entrega, errores } = validarEntrega({
    boton: "  ",
    archivo: { pathname: "dmatico/222/mapa-ab12.png" },
    opciones: [
      { titulo: " Precios ", mensaje: "Estos son", link: "https://a.co/p" },
      { titulo: "", mensaje: "sin título" },
      { titulo: "Video", mensaje: "", archivo: { pathname: "dmatico/222/v.mp4" } },
    ],
  }, P);
  assert.deepEqual(errores, ["Opción 2: falta el texto del botón."]);
  assert.equal(entrega, null);
  const ok = validarEntrega({ boton: "Sí, envíamelo ya mismo porfa", archivo: { pathname: "dmatico/222/mapa-ab12.png" }, opciones: [{ titulo: "Precios", mensaje: "Estos son", link: "https://a.co/p" }] }, P);
  assert.deepEqual(ok.errores, []);
  assert.equal(ok.entrega.boton, "Sí, envíamelo ya mis");
  assert.deepEqual(ok.entrega.archivo, { pathname: "dmatico/222/mapa-ab12.png", tipo: "imagen" });
  assert.deepEqual(ok.entrega.opciones, [{ titulo: "Precios", mensaje: "Estos son", link: "https://a.co/p" }]);
  assert.equal(validarEntrega({ boton: "", opciones: [] }, P).entrega.boton, BOTON_ENTREGA);
});

test("validarEntrega: rechaza archivos de otra cuenta, tipos raros, links sin https, títulos repetidos y más de 10 opciones", () => {
  const e = (x) => validarEntrega(x, P).errores.join(" ");
  assert.match(e({ archivo: { pathname: "dmatico/999/a.png" } }), /archivo/);
  assert.match(e({ archivo: { pathname: "dmatico/222/a.gif" } }), /archivo/);
  assert.match(validarEntrega({ archivo: { pathname: "dmatico/222/a.png" } }, null).errores.join(" "), /archivo/);
  assert.match(e({ opciones: [{ titulo: "A", mensaje: "x", link: "http://a.co" }] }), /https/);
  assert.match(e({ opciones: [{ titulo: "Hola", mensaje: "x" }, { titulo: "hola", mensaje: "y" }] }), /repetid/);
  assert.match(e({ opciones: Array.from({ length: 11 }, (_, i) => ({ titulo: `O${i}`, mensaje: "x" })) }), /10/);
  assert.match(e({ opciones: [{ titulo: "A" }] }), /mensaje/);
  assert.match(e({ opciones: [{ titulo: "A", mensaje: "ñ".repeat(600) }] }), /1000/);
});

test("hayEntrega: solo si hay archivo u opciones", () => {
  assert.equal(hayEntrega({}), false);
  assert.equal(hayEntrega({ entrega: { boton: "x", opciones: [] } }), false);
  assert.equal(hayEntrega({ entrega: { boton: "x", archivo: { pathname: "a.png", tipo: "imagen" }, opciones: [] } }), true);
  assert.equal(hayEntrega({ entrega: { boton: "x", opciones: [{ titulo: "a", mensaje: "b" }] } }), true);
});

test("menú y payloads de opciones", () => {
  const d = { id: "d1", entrega: { boton: "Sí", opciones: [{ titulo: "Precios", mensaje: "a" }, { titulo: "Horarios", mensaje: "b" }] } };
  const m = menuOpciones(d);
  assert.equal(m.text, "¿Qué más te interesa? 👇");
  assert.deepEqual(m.quick_replies.map((q) => [q.title, q.payload]), [["Precios", "OPCION:d1:0"], ["Horarios", "OPCION:d1:1"]]);
  assert.equal(menuOpciones({ id: "d2", entrega: { opciones: [] } }), null);
  assert.deepEqual(leerOpcion("OPCION:d1:1"), { id: "d1", n: 1 });
  assert.equal(leerOpcion("OPCION:d1:x"), null);
  assert.equal(leerOpcion(PAYLOAD_ENTREGA), null);
  assert.equal(leerOpcion(null), null);
});

test("mensajesEntrega: archivo firmado, luego el link y al final el menú", async () => {
  const enlace = async (p) => `https://blob/${p}?firma`;
  const d = { id: "d1", link: "https://a.co", entrega: { boton: "Sí", archivo: { pathname: "dmatico/222/v.mp4", tipo: "video" }, opciones: [{ titulo: "Precios", mensaje: "a" }] } };
  const ms = await mensajesEntrega(d, enlace);
  assert.deepEqual(ms[0], { attachment: { type: "video", payload: { url: "https://blob/dmatico/222/v.mp4?firma" } } });
  assert.deepEqual(ms[1], { text: "https://a.co" });
  assert.equal(ms[2].quick_replies[0].payload, "OPCION:d1:0");
  assert.equal((await mensajesEntrega({ id: "d2", link: "", entrega: { boton: "x", archivo: { pathname: "dmatico/222/a.png", tipo: "imagen" }, opciones: [] } }, enlace)).length, 1);
});

test("mensajesOpcion: archivo, mensaje con link y el menú otra vez", async () => {
  const enlace = async (p) => `https://blob/${p}`;
  const d = { id: "d1", entrega: { opciones: [{ titulo: "Precios", mensaje: "Estos son", link: "https://a.co/p", archivo: { pathname: "dmatico/222/p.png", tipo: "imagen" } }, { titulo: "Hola", mensaje: "Hola!" }] } };
  const ms = await mensajesOpcion(d, 0, enlace);
  assert.equal(ms[0].attachment.type, "image");
  assert.deepEqual(ms[1], { text: "Estos son\nhttps://a.co/p" });
  assert.equal(ms[2].quick_replies.length, 2);
  assert.equal(await mensajesOpcion(d, 5, enlace), null);
});
