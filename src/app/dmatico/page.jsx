// Portada de venta de DMático (spec 2026-12-07). Promete solo lo que el servicio hace hoy.
import Link from "next/link";
import { DmaticoFooter, DmaticoHeader, base } from "./marca.jsx";
import { CORREO_MARCAS } from "../mlabs/lib/sitios.js";

export const metadata = {
  title: { absolute: "DMático · Tus comentarios de Instagram, respondidos solos" },
  alternates: { canonical: "https://dmatico.com" },
  openGraph: { title: "DMático · Tus comentarios de Instagram, respondidos solos", url: "https://dmatico.com" },
};

const formatoCop = (v) => v.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

const PASOS = [
  ["1", "Eliges tus palabras", "Por ejemplo «precio», «info» o «quiero». Para cada una escribes la respuesta pública y el mensaje con tu link."],
  ["2", "Alguien comenta", "En cualquiera de tus publicaciones o Reels, una persona escribe la palabra clave."],
  ["3", "Le llega tu link por DM", "DMático responde el comentario en público y le manda tu mensaje directo con el link. Si quieres, primero le pide que te siga."],
];

const BENEFICIOS = [
  "Nadie se queda sin respuesta, aunque estés durmiendo.",
  "Tus seguidores reciben el link al instante, sin buscarlo en tu perfil.",
  "Puedes pedir que te sigan antes de recibir el link.",
  "Cambias palabras, respuestas y links cuando quieras desde tu panel.",
  "Ves el último DM que se envió para saber que todo funciona.",
];

const FAQ = [
  ["¿Qué necesito?", "Una cuenta de Instagram profesional (empresa o creador) y pública. Te conectas con el botón oficial de Instagram: nunca nos das tu contraseña."],
  ["¿Es seguro?", "Usamos la conexión oficial de Instagram aprobada por Meta. Puedes desconectar tu cuenta y borrar tus datos con un botón cuando quieras."],
  ["¿Cuánto cuesta?", "Los primeros 7 días son gratis la primera vez que conectas una cuenta. Después es una mensualidad con Mercado Pago y cancelas cuando quieras."],
  ["¿Funciona en Reels y en publicaciones?", "Sí, en los comentarios de tus publicaciones y Reels."],
  ["¿Y si quiero algo a la medida para mi marca o agencia?", `Escríbenos a ${CORREO_MARCAS}.`],
];

export default async function Portada() {
  const b = await base();
  const precio = Number.parseInt(process.env.MLABS_PRECIO, 10);
  return (
    <main>
      <DmaticoHeader />
      <section className="d-heroe">
        <div className="d-ancho">
          <div>
            <span className="d-kicker">Comentario → DM automático</span>
            <h1 className="d-h1">Tus comentarios de Instagram, <em>respondidos solos.</em></h1>
            <p className="d-sub">Alguien comenta una palabra clave y DMático le responde en público y le manda tu link por mensaje directo. Tú solo eliges las palabras, las respuestas y los links.</p>
            <div className="d-botones">
              <Link href={`${b}/automatizar`} className="d-btn d-btn-rojo">Prueba 7 días gratis</Link>
              <Link href={`${b}/#como`} className="d-btn d-btn-borde">Cómo funciona</Link>
            </div>
            <p className="d-nota">Conexión oficial de Instagram · cancelas cuando quieras</p>
          </div>
          <div className="d-escena" aria-hidden="true">
            <div className="d-tarjeta"><small>@laura.cocina comentó</small>¡Me encanta! <b className="d-clave">receta</b> porfa 🙏</div>
            <div className="d-tarjeta d-respuesta"><small>Tu cuenta respondió</small>¡Hola, Laura! Te la mandé por DM 💌</div>
            <div className="d-tarjeta d-dm"><small>Mensaje directo · al instante</small>Aquí está la receta completa: <a>tusitio.com/receta</a></div>
          </div>
        </div>
      </section>

      <section className="d-seccion" id="como" style={{ scrollMarginTop: 70 }}>
        <div className="d-ancho">
          <h2 className="d-h2">Así de <em>simple</em></h2>
          <p className="d-intro">Lo configuras una vez y funciona en todas tus publicaciones.</p>
          <ol className="d-pasos">
            {PASOS.map(([n, t, x]) => <li key={n}><i>{n}</i><b>{t}</b><span>{x}</span></li>)}
          </ol>
        </div>
      </section>

      <section className="d-seccion d-seccion-gris">
        <div className="d-ancho">
          <h2 className="d-h2">Lo que <em>ganas</em></h2>
          <p className="d-intro">Más conversaciones, más seguidores y ventas que no se pierden en los comentarios.</p>
          <ul className="d-beneficios">{BENEFICIOS.map((x) => <li key={x}>{x}</li>)}</ul>
        </div>
      </section>

      <section className="d-seccion" id="precio" style={{ scrollMarginTop: 70 }}>
        <div className="d-ancho d-precio">
          <div>
            <h2 className="d-h2">Un precio, <em>sin sorpresas</em></h2>
            <p className="d-intro">Pruébalo gratis una semana. Si te sirve, sigues; si no, cancelas desde tu panel.</p>
          </div>
          <div className="d-precio-caja">
            <span className="d-kicker">7 días gratis</span>
            <p className="d-cifra">{precio > 0 ? formatoCop(precio) : "Mensual"}</p>
            <p style={{ margin: 0, color: "rgba(255,255,255,.75)" }}>{precio > 0 ? "al mes, con Mercado Pago" : "con Mercado Pago"}</p>
            <ul>
              <li>Hasta 50 palabras clave</li>
              <li>Respuesta pública + DM con tu link</li>
              <li>Pedir que te sigan antes del link</li>
              <li>Cancelas cuando quieras</li>
            </ul>
            <Link href={`${b}/automatizar`} className="d-btn d-btn-rojo">Empezar gratis</Link>
          </div>
        </div>
      </section>

      <section className="d-seccion d-seccion-gris">
        <div className="d-ancho d-faq">
          <h2 className="d-h2">Preguntas <em>frecuentes</em></h2>
          {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </section>

      <section className="d-cierre">
        <div className="d-ancho">
          <h2 className="d-h2">Que ningún comentario se quede sin respuesta.</h2>
          <p style={{ margin: "0 0 22px", opacity: .9 }}>Conéctate en un minuto con tu cuenta de Instagram.</p>
          <Link href={`${b}/automatizar`} className="d-btn">Prueba 7 días gratis</Link>
        </div>
      </section>
      <DmaticoFooter />
    </main>
  );
}
