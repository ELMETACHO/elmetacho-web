"use client";
// Publicacion.jsx — paso 1 «Cuando alguien comenta en»: cualquier publicación o una específica (como ManyChat).
// Las miniaturas vienen de /api/mlabs/publicaciones (últimas 24). «La próxima publicación» queda para después:
// las guías de ManyChat avisan que se pega a la equivocada si hay posts programados.
import { useEffect, useState } from "react";

const fecha = (iso) => (iso ? new Date(iso).toLocaleDateString("es-CO", { day: "numeric", month: "short" }) : "");

export default function Publicacion({ d, cambiar, api }) {
  const especifica = d.publicacion?.tipo === "una";
  const [lista, setLista] = useState(null);
  const [error, setError] = useState("");
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    if (!api || !abierto || lista) return;
    fetch(api, { cache: "no-store" }).then(async (r) => {
      const j = await r.json().catch(() => ({}));
      if (!r.ok) return setError(j.error || "No pudimos traer tus publicaciones.");
      setLista(j.publicaciones ?? []);
    }).catch(() => setError("No pudimos traer tus publicaciones."));
  }, [api, abierto, lista]);
  const elegida = especifica ? (lista ?? []).find((p) => p.id === d.publicacion.id) : null;
  const elegir = (p) => { cambiar("publicacion", { tipo: "una", id: p.id, ...(p.permalink ? { permalink: p.permalink } : {}), ...(p.miniatura ? { miniatura: p.miniatura } : {}) }); setAbierto(false); };   // miniatura: solo para la vista previa (no se guarda)
  return (
    <div className="pk-pub">
      <div className="pk-radios">
        <label className="pk-check"><input type="radio" checked={!especifica} onChange={() => { cambiar("publicacion", undefined); cambiar("cualquiera", undefined); }} /> Cualquier publicación</label>
        {api && <label className="pk-check"><input type="radio" checked={especifica} onChange={() => setAbierto(true)} /> Una publicación específica</label>}
      </div>
      {especifica && !abierto && (
        <div className="pk-pub-elegida">
          {(elegida?.miniatura || d.publicacion.miniatura) ? <img src={elegida?.miniatura || d.publicacion.miniatura} alt="" /> : <span className="pk-pub-vacia">📷</span>}
          <span>
            <b>Publicación elegida</b>
            {d.publicacion.permalink && <a href={d.publicacion.permalink} target="_blank" rel="noreferrer">Ver en Instagram</a>}
          </span>
          <button type="button" className="pk-quitar" onClick={() => setAbierto(true)}>Cambiar</button>
        </div>
      )}
      {abierto && (
        <div className="pk-pub-grilla-caja">
          {error ? <p className="pk-error-campo">{error}</p> : !lista ? <p className="pk-meta">Cargando tus publicaciones…</p> : !lista.length ? <p className="pk-meta">No encontramos publicaciones en tu cuenta.</p> : (
            <div className="pk-pub-grilla">
              {lista.map((p) => (
                <button type="button" key={p.id} className={`pk-pub-item${d.publicacion?.id === p.id ? " pk-pub-sel" : ""}`} onClick={() => elegir(p)} title={fecha(p.fecha)}>
                  {p.miniatura ? <img src={p.miniatura} alt="" loading="lazy" /> : <span className="pk-pub-vacia">📷</span>}
                  {p.tipo !== "imagen" && <i>{p.tipo === "video" ? "▶" : "▦"}</i>}
                  <small>{fecha(p.fecha)}</small>
                </button>
              ))}
            </div>
          )}
          <button type="button" className="pk-quitar" onClick={() => setAbierto(false)}>Cerrar</button>
        </div>
      )}
    </div>
  );
}
