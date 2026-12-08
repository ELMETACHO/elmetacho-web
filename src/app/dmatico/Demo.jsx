"use client";
// Teléfono de la portada de DMático: una mini demo por pasos («1/2», «2/2») con barra de progreso.
// Cada paso muestra una conversación que aparece mensaje a mensaje. Solo muestra lo que DMático hace hoy.
import { useEffect, useState } from "react";

const DURACION = 5200; // ms por paso

function Mensaje({ m, k }) {
  const d = { animationDelay: `${0.35 + k * 0.7}s` };
  if (m.tipo === "post") return <div className="d2-post" style={d}><div className="d2-post-foto" style={{ backgroundImage: `url(${m.foto})` }} /><b>{m.cuenta}</b> {m.texto}</div>;
  if (m.tipo === "comentario") return <div className="d2-coment" style={d}><i>{m.quien[0]}</i><p><b>{m.quien}</b> {m.texto}</p></div>;
  if (m.tipo === "respuesta") return <div className="d2-coment d2-resp" style={d}><i className="d2-yo">DM</i><p><b>tu_marca</b> {m.texto}</p></div>;
  if (m.tipo === "escribiendo") return <div className="d2-burb d2-escribe" style={d}><span /><span /><span /></div>;
  if (m.tipo === "imagen") return <div className="d2-burb d2-img" style={d}><div style={{ backgroundImage: `url(${m.foto})` }} /></div>;
  if (m.tipo === "boton") return <div className="d2-burb" style={d}>{m.texto}<span className="d2-boton">{m.boton}</span></div>;
  if (m.tipo === "opciones") return <div className="d2-opciones" style={d}>{m.ops.map((o, i) => <span key={o} className={i === m.toca ? "d2-tocada" : ""}>{o}</span>)}</div>;
  if (m.tipo === "yo") return <div className="d2-burb d2-mia" style={d}>{m.texto}</div>;
  return <div className="d2-burb" style={d}>{m.texto}</div>;
}

export default function Demo({ pasos }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((x) => (x + 1) % pasos.length), DURACION);
    return () => clearInterval(t);
  }, [pasos.length]);
  const p = pasos[i];
  return (
    <div className="d2-demo" aria-hidden="true">
      <div className="d2-tel">
        <div className="d2-tel-cab">{p.cabecera}</div>
        <div key={i} className="d2-tel-cuerpo">{p.mensajes.map((m, k) => <Mensaje key={k} m={m} k={k} />)}</div>
      </div>
      <div className="d2-barra">
        <span>{p.titulo}</span><b>{i + 1}/{pasos.length}</b>
        <i key={i} style={{ animationDuration: `${DURACION}ms` }} />
      </div>
    </div>
  );
}
