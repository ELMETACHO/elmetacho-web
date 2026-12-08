"use client";
// UltimoDm.jsx — el último DM que MLABS envió por la marca, al momento: se consulta cada 4 s mientras la página está a
// la vista. Muestra el envío dentro de la app (lo pidió el revisor de Meta en la revisión de nov. 2026).
import { useEffect, useState } from "react";
import { hace } from "./hace.js";

const TIPO = { comentario: "respuesta privada al comentario (private reply to the comment)", mensaje: "respuesta al mensaje (reply to the message)" };

export default function UltimoDm() {
  const [u, setU] = useState(null);
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    let vivo = true;
    const leer = () => {
      if (document.hidden) return;
      fetch("/api/mlabs/ultimo-dm", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => { if (vivo && d) setU(d.ultimo); }).catch(() => {});
    };
    leer();
    const t = setInterval(leer, 4000);
    const reloj = setInterval(() => setAhora(Date.now()), 1000);
    return () => { vivo = false; clearInterval(t); clearInterval(reloj); };
  }, []);
  return (
    <div className="pk-seccion pk-tarjeta">
      <div>
        <h2 className="pk-titulo" style={{ fontSize: 21 }}>Último DM enviado</h2>
        <p className="pk-meta" style={{ margin: "4px 0 0" }}>Last DM sent by DMático</p>
      </div>
      {!u ? (
        <p className="pk-meta">Todavía no se ha enviado ninguno. (No DM sent yet.)</p>
      ) : (
        <>
          <p className="pk-meta"><b style={{ color: "var(--pk-tinta)" }}>{hace(ahora - u.hora)}</b> · palabra «{u.palabra}» · {TIPO[u.tipo] ?? u.tipo}</p>
          <p className="pk-dm">{u.texto}</p>
          <p className="pk-meta" style={{ fontSize: 12.5 }}>Enviado con la API de Instagram: POST /{"{ig-id}"}/messages. (Sent with the Instagram API.)</p>
        </>
      )}
    </div>
  );
}
