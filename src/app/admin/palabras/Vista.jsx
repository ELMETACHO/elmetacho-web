"use client";
// Vista.jsx — «Así quedará»: un teléfono que muestra en tiempo real lo que vivirá quien comenta.
// Arriba el comentario con tu respuesta pública; abajo la conversación del DM con botones, archivo y menú.
// Es una simulación visual: Instagram puede mostrar los botones con otro estilo.
// Los botones del menú se pueden tocar: como en Instagram, desaparecen al tocar uno y DMático vuelve a enviar el
// menú después de cada respuesta, así que se puede probar una opción tras otra.
import { useEffect, useRef, useState } from "react";
import { SEGUIR_DEF, BOTON_ENTREGA, hayEntrega } from "../lib/instagram/entrega.js";

const Burbuja = ({ yo, children }) => <div className={`vp-b${yo ? " vp-yo" : ""}`}>{children}</div>;
const Chips = ({ titulos, tocado, alTocar }) => (
  <div className="vp-chips">{titulos.map((t, i) => (alTocar
    ? <button type="button" key={i} className="vp-chip vp-tocable" onClick={() => alTocar(i)}>{t}</button>
    : <span key={i} className={`vp-chip${i === tocado ? " vp-tocado" : ""}`}>{t}</span>))}</div>
);
const MAX_TOQUES = 4;   // historial visible de opciones tocadas en la vista previa
const Link = ({ url }) => (url ? <Burbuja><span className="vp-link">{url}</span></Burbuja> : null);
function Archivo({ a }) {
  if (!a) return null;
  return <div className={`vp-archivo vp-${a.tipo}`}><span>{a.tipo === "video" ? "▶" : "🖼️"}</span><small>{a.nombre || a.pathname?.split("/").pop()}</small></div>;
}
const Nota = ({ children }) => <p className="vp-nota">{children}</p>;
const Escribiendo = ({ s }) => (s ? <div className="vp-escribe"><span><i /><i /><i /></span><small>{s} s</small></div> : null);

function Conversacion({ d }) {
  const [toques, setToques] = useState([]);   // opciones del menú tocadas en la vista previa, en orden
  const fin = useRef(null);
  // Al tocar una opción, el chat baja solo hasta la nueva respuesta (solo dentro del teléfono, no la página).
  useEffect(() => {
    const pantalla = fin.current?.closest(".vp-pantalla");
    if (toques.length && pantalla) pantalla.scrollTo({ top: pantalla.scrollHeight, behavior: "smooth" });
  }, [toques]);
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
      // Cada toque muestra la respuesta de esa opción y, otra vez, el menú (el último se puede tocar).
      const menu = (key, activo) => [
        <Burbuja key={`${key}q`}>¿Qué más te interesa? 👇</Burbuja>,
        activo ? <Chips key={`${key}c`} titulos={ops.map((o) => o.titulo)} alTocar={(i) => setToques((t) => [...t, i].slice(-MAX_TOQUES))} /> : null,
      ];
      pasos.push(...menu("m0", !toques.length));
      toques.forEach((n, j) => {
        const o = ops[n];
        if (!o) return;
        pasos.push(<Burbuja key={`t${j}`} yo>{o.titulo}</Burbuja>, <Archivo key={`ta${j}`} a={o.archivo} />);
        if (o.mensaje || o.link) pasos.push(<Burbuja key={`tm${j}`}>{o.mensaje}{o.mensaje && o.link && <br />}{o.link && <span className="vp-link">{o.link}</span>}</Burbuja>);
        pasos.push(<Escribiendo key={`te${j}`} s={p} />, ...menu(`m${j + 1}`, j === toques.length - 1));
      });
      pasos.push(<Nota key="on">{toques.length ? <>Toca otra opción para probarla. <button type="button" className="vp-reinicio" onClick={() => setToques([])}>Empezar de nuevo</button></> : "👆 Toca una opción para ver su respuesta."}</Nota>);
    }
  } else {
    pasos.push(<Burbuja key="dm">{d.mensaje_dm || "Tu mensaje del DM"}{d.link && <><br /><span className="vp-link">{d.link}</span></>}</Burbuja>);
  }
  pasos.push(<div key="fin" ref={fin} />);
  return pasos;
}

export default function Vista({ d, usuario = "tumarca", miniatura = null }) {
  const [vr, setVr] = useState(0);   // cuál variación de la respuesta pública se muestra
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
          {respuestas.length > 0 && <div className="vp-com vp-resp"><i className="vp-avatar">{usuario[0]?.toUpperCase()}</i><p><b>{usuario}</b> {respuestas[vr % respuestas.length]}</p></div>}
          {respuestas.length > 1 && <Nota>Se elige al azar entre {respuestas.length} respuestas. <button type="button" className="vp-reinicio" onClick={() => setVr((x) => x + 1)}>Ver otra</button></Nota>}
          {d.responder_publico === false && <Nota>Sin respuesta pública: solo le llega el DM.</Nota>}
        </div>
        <div className="vp-seccion vp-chat">
          <div className="vp-cabeza"><i className="vp-avatar">{usuario[0]?.toUpperCase()}</i><b>{usuario}</b></div>
          <Conversacion key={d.id ?? "nueva"} d={d} />
        </div>
      </div>
    </div>
  );
}
