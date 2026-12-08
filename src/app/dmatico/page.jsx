// Portada de DMático (estructura simple tipo ManyChat, pedido de Oscar 8-dic): héroe con foto y un solo botón,
// línea de confianza, bloques de un color con un teléfono que muestra una demo por pasos, y botón fijo en celular.
// Promete solo lo que DMático hace hoy (Instagram: comentarios → respuesta pública → DM).
import Link from "next/link";
import { DmaticoFooter, DmaticoHeader, base } from "./marca.jsx";
import Demo from "./Demo.jsx";
import ChatHeroe from "./ChatHeroe.jsx";
import { CORREO_DMATICO } from "../mlabs/lib/sitios.js";

export const metadata = {
  title: { absolute: "DMático · Tus comentarios de Instagram, respondidos solos" },
  alternates: { canonical: "https://dmatico.com" },
  openGraph: { title: "DMático · Tus comentarios de Instagram, respondidos solos", url: "https://dmatico.com" },
};

const formatoCop = (v) => v.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
const FOTO = "/images/labs/heroe.webp"; // héroe
const POST = "/images/dmatico/azul.webp"; // publicación del bloque 1
const ENVIO = "/images/labs/marco.webp"; // imagen enviada por DM

const VENTAS = [
  {
    titulo: "Responde cada comentario",
    cabecera: "Comentarios",
    mensajes: [
      { tipo: "post", foto: POST, cuenta: "tu_marca", texto: "¡Nuevo curso! Comenta «precio» y te lo mando 👇" },
      { tipo: "comentario", quien: "ana.rojas", texto: "precio 🙏" },
      { tipo: "respuesta", texto: "¡Hola, Ana! Te lo mandé por DM 💌" },
      { tipo: "comentario", quien: "juan_cr", texto: "precio" },
      { tipo: "respuesta", texto: "¡Listo, Juan! Revisa tus mensajes ✨" },
    ],
  },
  {
    titulo: "Envía tu link por DM",
    cabecera: "Mensajes · tu_marca",
    mensajes: [
      { tipo: "texto", texto: "¡Hola! Aquí tienes toda la info del curso 👇" },
      { tipo: "boton", texto: "Precio de lanzamiento por 48 horas.", boton: "Ver el curso" },
      { tipo: "yo", texto: "¡Gracias! 😍" },
    ],
  },
];

const HUMANOS = [
  {
    titulo: "Pausa con «escribiendo…»",
    cabecera: "Mensajes · tu_marca",
    mensajes: [
      { tipo: "yo", texto: "Quiero la guía 🙌" },
      { tipo: "escribiendo" },
      { tipo: "texto", texto: "¡Claro! Te la paso en un segundo…" },
      { tipo: "imagen", foto: ENVIO },
    ],
  },
  {
    titulo: "Menú de opciones",
    cabecera: "Mensajes · tu_marca",
    mensajes: [
      { tipo: "texto", texto: "¿Qué te interesa más?" },
      { tipo: "opciones", ops: ["Precios", "Horarios", "Hablar con alguien"], toca: 0 },
      { tipo: "yo", texto: "Precios" },
      { tipo: "boton", texto: "Aquí están todos nuestros planes:", boton: "Ver precios" },
    ],
  },
];

const SEGUIDORES = [
  {
    titulo: "Pide que te sigan",
    cabecera: "Mensajes · tu_marca",
    mensajes: [
      { tipo: "texto", texto: "¡Hola! Sígueme y te mando el link al instante 💛" },
      { tipo: "opciones", ops: ["Ya te sigo"], toca: 0 },
      { tipo: "yo", texto: "Ya te sigo" },
    ],
  },
  {
    titulo: "Y recibe su link",
    cabecera: "Mensajes · tu_marca",
    mensajes: [
      { tipo: "texto", texto: "¡Gracias por seguirme! Aquí está lo que pediste:" },
      { tipo: "boton", texto: "Tu regalo de bienvenida 🎁", boton: "Descargar" },
    ],
  },
];

function Bloque({ color, titulo, texto, pasos, id }) {
  return (
    <section className={`d2-bloque d2-${color}`} id={id}>
      <div className="d-ancho d2-bloque-ancho">
        <div className="d2-bloque-texto">
          <h2 className="d-h2">{titulo}</h2>
          <p>{texto}</p>
        </div>
        <Demo pasos={pasos} />
      </div>
    </section>
  );
}

export default async function Portada() {
  const b = await base();
  const precio = Number.parseInt(process.env.MLABS_PRECIO, 10);
  const empezar = `${b}/automatizar`;
  return (
    <main className="d2">
      <DmaticoHeader />

      {/* HÉROE */}
      <section className="d2-heroe">
        <div className="d2-heroe-foto" style={{ backgroundImage: `url(${FOTO})` }} />
        <div className="d-ancho d2-heroe-ancho">
          <h1 className="d-h1">Comentan.<br />Respondes solo.<br /><em>Vendes más.</em></h1>
          <p className="d2-heroe-sub">DMático responde los comentarios de tu Instagram y le manda tu link por DM a cada persona. Tú solo eliges las palabras.</p>
          <Link href={empezar} className="d-btn d-btn-rojo d2-btn-grande">Prueba 7 días gratis</Link>
        </div>
        <ChatHeroe />
      </section>

      {/* CONFIANZA */}
      <section className="d2-confianza">
        <div className="d-ancho">
          <p><b>✓ Conexión oficial de Instagram</b>, aprobada por Meta. Nunca te pedimos tu contraseña.</p>
        </div>
      </section>

      <Bloque id="como" color="amarillo" titulo="Convierte comentarios en ventas" texto="«¿Precio?», «info», «lo quiero». Cada comentario con tu palabra clave recibe una respuesta pública —distinta cada vez— y tu link por DM en segundos." pasos={VENTAS} />
      <Bloque color="rojo" titulo="Mensajes que se sienten humanos" texto="Una pausa con «escribiendo…», imágenes o videos, botones y un menú de opciones para que cada persona elija lo que necesita." pasos={HUMANOS} />
      <Bloque color="tinta" titulo="Gana seguidores mientras respondes" texto="Si quieres, DMático pide que te sigan antes de mandar el link. Más seguidores, sin hacer nada extra." pasos={SEGUIDORES} />

      {/* PRECIO */}
      <section className="d2-precio" id="precio">
        <div className="d-ancho">
          <h2 className="d-h2">Empieza <em>gratis</em> hoy</h2>
          <p className="d2-cifra">{precio > 0 ? <>7 días gratis, luego {formatoCop(precio)}/mes</> : "7 días gratis, luego una mensualidad"}</p>
          <p className="d2-precio-sub">Con Mercado Pago · cancelas cuando quieras · necesitas una cuenta de Instagram profesional y pública.</p>
          <Link href={empezar} className="d-btn d-btn-rojo d2-btn-grande">Prueba 7 días gratis</Link>
          <p className="d2-precio-sub" style={{ marginTop: 18 }}>¿Algo a la medida para tu marca o agencia? <a href={`mailto:${CORREO_DMATICO}`}>{CORREO_DMATICO}</a></p>
        </div>
      </section>

      <DmaticoFooter />
      <Link href={empezar} className="d2-fijo">¡Pruébalo gratis!</Link>
    </main>
  );
}
