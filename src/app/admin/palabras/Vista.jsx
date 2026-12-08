"use client";
// Vista.jsx — «Así quedará»: un teléfono que muestra en tiempo real lo que vivirá quien comenta (como ManyChat).
// Arriba el comentario con tu respuesta pública; abajo la conversación del DM con botones, archivo y menú.
// Es una simulación visual: Instagram puede mostrar los botones con otro estilo.
import { SEGUIR_DEF, BOTON_ENTREGA, hayEntrega } from "../lib/instagram/entrega.js";

const Burbuja = ({ yo, children }) => <div className={`vp-b${yo ? " vp-yo" : ""}`}>{children}</div>;
const Chips = ({ titulos, tocado }) => (
  <div className="vp-chips">{titulos.filter(Boolean).map((t, i) => <span key={i} className={`vp-chip${i === tocado ? " vp-tocado" : ""}`}>{t}</span>)}</div>
);
const Link = ({ url }) => (url ? <Burbuja><span className="vp-link">{url}</span></Burbuja> : null);
function Archivo({ a }) {
  if (!a) return null;
  return <div className={`vp-archivo vp-${a.tipo}`}><span>{a.tipo === "video" ? "▶" : "🖼️"}</span><small>{a.nombre || a.pathname?.split("/").pop()}</small></div>;
}
const Nota = ({ children }) => <p className="vp-nota">{children}</p>;
const Escribiendo = ({ s }) => (s ? <div className="vp-escribe"><span><i /><i /><i /></span><small>{s} s</small></div> : null);

function Conversacion({ d }) {
  const e = hayEntrega(d) ? d.entrega : null;
  const sg = { ...SEGUIR_DEF, ...(d.seguir ?? {}) };
  const ops = e?.opciones?.filter((o) => o.titulo) ?? [];
  const p = e ? d.pausa : 0;   // la pausa solo aplica cuando salen varios mensajes seguidos
  const pasos = [];
  if (d.pedir_seguir) {
    pasos.push(<Burbuja key="s">{sg.mensaje}</Burbuja>, <Chips key="sc" titulos={[sg.boton]} tocado={0} />, <Burbuja key="st" yo>{sg.boton}</Burbuja>);
    pasos.push(<Nota key="sn">Si ya te sigue 👇 (si no, le llega: «{sg.recordatorio}»)</Nota>);
  }
  if (e) {
    if (!d.pedir_seguir) {
      pasos.push(<Burbuja key="m">{e.apertura || d.mensaje_dm || "Tu mensaje de apertura"}</Burbuja>, <Chips key="mc" titulos={[e.boton || BOTON_ENTREGA]} tocado={0} />, <Burbuja key="mt" yo>{e.boton || BOTON_ENTREGA}</Burbuja>);
    }
    const tras = [];
    if (e.archivo) tras.push(<Archivo key="a" a={e.archivo} />);
    if (e.apertura && (d.mensaje_dm || d.link)) tras.push(<Burbuja key="l">{d.mensaje_dm}{d.mensaje_dm && d.link && <br />}{d.link && <span className="vp-link">{d.link}</span>}</Burbuja>);
    else if (d.link) tras.push(<Link key="l" url={d.link} />);
    tras.forEach((x, i) => { if (i) pasos.push(<Escribiendo key={`e${i}`} s={p} />); pasos.push(x); });
    if (ops.length) {
      if (tras.length) pasos.push(<Escribiendo key="eq" s={p} />);
      pasos.push(<Burbuja key="q">¿Qué más te interesa? 👇</Burbuja>, <Chips key="qc" titulos={ops.map((o) => o.titulo)} tocado={0} />, <Burbuja key="qt" yo>{ops[0].titulo}</Burbuja>);
      pasos.push(<Archivo key="oa" a={ops[0].archivo} />);
      if (ops[0].mensaje || ops[0].link) pasos.push(<Burbuja key="om">{ops[0].mensaje}{ops[0].link && <><br /><span className="vp-link">{ops[0].link}</span></>}</Burbuja>);
      pasos.push(<Nota key="on">…y el menú vuelve a aparecer para elegir otra opción.</Nota>);
    }
  } else {
    pasos.push(<Burbuja key="dm">{d.mensaje_dm || "Tu mensaje del DM"}{d.link && <><br /><span className="vp-link">{d.link}</span></>}</Burbuja>);
  }
  return pasos;
}

export default function Vista({ d, usuario = "tumarca", miniatura = null }) {
  if (!d) return null;
  const respuestas = d.responder_publico === false ? [] : [d.respuesta_publica, ...(d.variaciones ?? [])].filter(Boolean);
  const palabra = d.palabra?.split(",")[0]?.trim();
  return (
    <div className="vp-telefono" aria-label="Vista previa de cómo quedará">
      <div className="vp-pantalla">
        <div className="vp-seccion">
          <small className="vp-rotulo">{d.publicacion ? "Comentarios de la publicación elegida" : "Comentarios de cualquier publicación"}</small>
          {d.publicacion && <div className="vp-post">{(miniatura || d.publicacion.miniatura) ? <img src={miniatura || d.publicacion.miniatura} alt="" /> : <span>📷</span>}</div>}
          <div className="vp-com"><i>👤</i><p><b>cliente</b> {d.cualquiera ? "¡Me encanta! 😍" : <>quiero {palabra ? <mark>{palabra}</mark> : "tu palabra"} 🙏</>}</p></div>
          {respuestas.length > 0 && <div className="vp-com vp-resp"><i className="vp-avatar">{usuario[0]?.toUpperCase()}</i><p><b>{usuario}</b> {respuestas[0]}</p></div>}
          {respuestas.length > 1 && <Nota>Se elige al azar entre {respuestas.length} respuestas.</Nota>}
          {d.responder_publico === false && <Nota>Sin respuesta pública: solo le llega el DM.</Nota>}
        </div>
        <div className="vp-seccion vp-chat">
          <div className="vp-cabeza"><i className="vp-avatar">{usuario[0]?.toUpperCase()}</i><b>{usuario}</b></div>
          <Conversacion d={d} />
        </div>
      </div>
    </div>
  );
}
