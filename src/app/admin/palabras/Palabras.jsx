"use client";
import { useEffect, useState } from "react";
import "./palabras.css";
import Entrega, { Seguir } from "./Entrega.jsx";
import Vista from "./Vista.jsx";

const vacio = () => ({ palabra: "", respuesta_publica: "¡Enviado! Revisa tu DM 📩", mensaje_dm: "", link: "", pedir_seguir: false, activa: true });

// Límites (los mismos que valida palabras.js). Meta solo publica el del DM: «1000 bytes or less» (texto + link);
// palabra y respuesta pública son límites propios. Tildes y emojis ocupan más de un byte.
const LIM = { palabra: 40, respuesta: 300, dm: 1000 };
const bytes = (s) => new TextEncoder().encode(s ?? "").length;
const bytesDm = (d) => bytes(`${d.mensaje_dm}\n${d.link}`);
function Contador({ n, max, titulo }) {
  const cerca = n > max * 0.9;
  return <span title={titulo} className={`pk-contador${n > max ? " pk-pasado" : cerca ? " pk-cerca" : ""}`}>{n}/{max}</span>;
}

const ERROR_CARGA = "No se pudo cargar (¿venció la sesión o falló el servidor?)";
const ERROR_GUARDAR = "No se pudo guardar (¿venció la sesión o falló el servidor?)";

function Campo({ etiqueta, contador, children }) {
  return <label className="pk-campo"><span className="pk-etiqueta"><span>{etiqueta}</span>{contador}</span>{children}</label>;
}

export default function Palabras({ usuario = "metacholabs", subida = null, Titulo = "h1", api = "/admin/api/palabras", titulo = "Palabras clave · metacholabs", volver = { href: "/admin", texto: "← Admin" }, avisoPausa = "En pausa: el token no sirve o falta. Pega uno nuevo en Vercel (IG_TOKEN_LABS)." }) {
  const [lista, setLista] = useState(null);
  const [pausa, setPausa] = useState(false);
  const [msg, setMsg] = useState("");
  const [aviso, setAviso] = useState(null);
  const [carpeta, setCarpeta] = useState(null);
  const [activo, setActivo] = useState(0);        // palabra que muestra el teléfono «Así quedará»
  const [verVista, setVerVista] = useState(false); // en celular, la vista previa se abre a pantalla completa   // dmatico/<cuenta>/: donde se suben las imágenes y videos   // { ok, texto }: confirmación grande y visible al guardar
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(api);
        const d = await r.json();
        if (!r.ok || d.error) return setMsg(d.error || ERROR_CARGA);
        setLista(d.disparadores);
        setPausa(d.pausa);
        setCarpeta(d.carpeta ?? null);
      } catch {
        setMsg(ERROR_CARGA);
      }
    })();
  }, []);
  const cambiar = (k, campo, valor) => {
    setMsg("");
    setLista(lista.map((d, i) => { if (i !== k) return d; const x = { ...d, [campo]: valor }; if (valor === undefined) delete x[campo]; return x; }));
  };
  // Variaciones de la respuesta pública (hasta 2 además de la principal); en cada comentario se usa una al azar.
  const variar = (k, f) => cambiar(k, "variaciones", f(lista[k].variaciones ?? []));
  async function guardar() {
    setMsg("Guardando…");
    try {
      const r = await fetch(api, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ disparadores: lista }) });
      const d = await r.json();
      if (!r.ok) { setMsg(""); return setAviso({ ok: false, texto: d.error || ERROR_GUARDAR }); }
      setLista(d.disparadores);
      setMsg("");
      setAviso({ ok: true, texto: "¡Guardado! Los cambios ya están funcionando." });
    } catch {
      setMsg("");
      setAviso({ ok: false, texto: ERROR_GUARDAR });
    }
  }
  useEffect(() => {
    if (!aviso?.ok) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);
  if (!lista) return <p className="pk-meta">{msg || "Cargando…"}</p>;
  const guardando = msg === "Guardando…";
  return (
    <section className="pk">
      {volver && <a href={volver.href} className="pk-meta">{volver.texto}</a>}
      <Titulo className="pk-titulo">{titulo}</Titulo>
      {pausa && avisoPausa && <p className="pk-alerta">{avisoPausa}</p>}
      <p className="pk-intro">Cuando alguien comenta tu palabra (sin importar mayúsculas ni tildes), le respondemos en público y le llega tu DM con el link. Si un comentario trae varias, gana la primera de la lista.</p>
      <div className="pk-editor">
      <div className="pk-columna">
      {lista.map((d, k) => {
        const vs = d.variaciones ?? [];
        return (
          <div key={d.id || k} className={`pk-tarjeta${d.activa ? "" : " pk-apagada"}${k === activo ? " pk-activa" : ""}`} onFocus={() => setActivo(k)} onClick={() => setActivo(k)}>
            <div className="pk-cabeza">
              <span className={`pk-chip${d.activa ? "" : " pk-chip-gris"}`}>{d.activa ? "Activa" : "En pausa"}</span>
              {d.palabra && <b>«{d.palabra}»</b>}
            </div>
            <Campo etiqueta="Palabra clave" contador={<Contador n={d.palabra.length} max={LIM.palabra} />}>
              <input maxLength={LIM.palabra} className="pk-input" placeholder="precio" value={d.palabra} onChange={(e) => cambiar(k, "palabra", e.target.value)} />
            </Campo>
            <Campo etiqueta="Respuesta en el comentario" contador={<Contador n={d.respuesta_publica.length} max={LIM.respuesta} />}>
              <input maxLength={LIM.respuesta} className="pk-input" value={d.respuesta_publica} onChange={(e) => cambiar(k, "respuesta_publica", e.target.value)} />
            </Campo>
            {vs.map((v, j) => (
              <Campo key={j} etiqueta={<>Variación {j + 2} <small>(opcional)</small></>} contador={<Contador n={v.length} max={LIM.respuesta} />}>
                <span className="pk-fila">
                  <input maxLength={LIM.respuesta} className="pk-input" value={v} onChange={(e) => variar(k, (xs) => xs.map((x, i) => (i === j ? e.target.value : x)))} />
                  <button type="button" className="pk-quitar" onClick={() => variar(k, (xs) => xs.filter((_, i) => i !== j))}>Quitar</button>
                </span>
              </Campo>
            ))}
            {vs.length < 2 && <button type="button" className="pk-mas" onClick={() => variar(k, (xs) => [...xs, ""])}>+ Variación de la respuesta</button>}
            {vs.length > 0 && <p className="pk-ayuda">Cada comentario recibe una de las respuestas al azar.</p>}
            <Campo etiqueta="Mensaje del DM" contador={<Contador n={bytesDm(d)} max={LIM.dm} titulo="Límite de Instagram para el mensaje con el link. Tildes y emojis cuentan más de uno." />}>
              <textarea className="pk-input" rows={3} value={d.mensaje_dm} onChange={(e) => cambiar(k, "mensaje_dm", e.target.value)} />
            </Campo>
            <Campo etiqueta={d.entrega ? <>Link <small>(opcional)</small></> : "Link"}>
              <input className="pk-input" inputMode="url" placeholder="https://" value={d.link} onChange={(e) => cambiar(k, "link", e.target.value)} />
            </Campo>
            <Entrega d={d} cambiar={(campo, v) => cambiar(k, campo, v)} carpeta={carpeta} subida={subida} />
            <div className="pk-opciones">
              <label className="pk-check"><input type="checkbox" checked={d.pedir_seguir} onChange={(e) => cambiar(k, "pedir_seguir", e.target.checked)} /> Pedir que me siga</label>
              <label className="pk-check"><input type="checkbox" checked={d.activa} onChange={(e) => cambiar(k, "activa", e.target.checked)} /> Activa</label>
              <button type="button" className="pk-quitar" onClick={(ev) => { ev.stopPropagation(); setMsg(""); setActivo(0); setLista(lista.filter((_, i) => i !== k)); }}>Quitar palabra</button>
            </div>
            {d.pedir_seguir && <Seguir d={d} cambiar={(campo, v) => cambiar(k, campo, v)} />}
          </div>
        );
      })}
      <div className="pk-acciones">
        <button type="button" className="pk-btn pk-btn-borde" onClick={() => { setMsg(""); setActivo(lista.length); setLista([...lista, vacio()]); }}>+ Palabra</button>
        <button type="button" className="pk-btn pk-btn-rojo" disabled={guardando} onClick={guardar}>{guardando ? "Guardando…" : "Guardar"}</button>
      </div>
      </div>
      <aside className="pk-vista">
        <p className="pk-vista-rotulo">Así quedará {lista[activo]?.palabra ? <b>«{lista[activo].palabra}»</b> : null}</p>
        <Vista d={lista[activo] ?? lista[0]} usuario={usuario} />
      </aside>
      </div>
      {lista.length > 0 && <button type="button" className="pk-ver-vista" onClick={() => setVerVista(true)}>📱 Así quedará</button>}
      {verVista && (
        <div className="pk-vista-movil" role="dialog" aria-label="Así quedará" onClick={() => setVerVista(false)}>
          <div onClick={(ev) => ev.stopPropagation()}>
            <p className="pk-vista-rotulo">Así quedará {lista[activo]?.palabra ? <b>«{lista[activo].palabra}»</b> : null}</p>
            <Vista d={lista[activo] ?? lista[0]} usuario={usuario} />
            <button type="button" className="pk-btn pk-btn-rojo" onClick={() => setVerVista(false)}>Cerrar</button>
          </div>
        </div>
      )}
      {msg && !guardando && <p className="pk-meta">{msg}</p>}
      {aviso && (
        <div role="status" aria-live="polite" className={`pk-aviso${aviso.ok ? "" : " pk-error"}`} onClick={() => setAviso(null)}>
          <i aria-hidden="true">{aviso.ok ? "✓" : "!"}</i>
          <span>{aviso.texto}</span>
        </div>
      )}
    </section>
  );
}
