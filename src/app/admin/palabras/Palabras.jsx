"use client";
import { useEffect, useState } from "react";
import "./palabras.css";
import Entrega, { Seguir } from "./Entrega.jsx";
import Vista from "./Vista.jsx";
import Publicacion from "./Publicacion.jsx";

const vacio = () => ({ palabra: "", respuesta_publica: "¡Enviado! Revisa tu DM 📩", mensaje_dm: "", link: "", pedir_seguir: false, activa: true });

// Límites (los mismos que valida palabras.js). Meta solo publica el del DM: «1000 bytes or less» (texto + link);
// palabra y respuesta pública son límites propios. Tildes y emojis ocupan más de un byte.
const LIM = { palabra: 120, respuesta: 300, dm: 1000 };
const bytes = (s) => new TextEncoder().encode(s ?? "").length;
const bytesDm = (d) => bytes(`${d.mensaje_dm}\n${d.link}`);
function Contador({ n, max, titulo }) {
  const cerca = n > max * 0.9;
  return <span title={titulo} className={`pk-contador${n > max ? " pk-pasado" : cerca ? " pk-cerca" : ""}`}>{n}/{max}</span>;
}

const ERROR_CARGA = "No se pudo cargar (¿venció la sesión o falló el servidor?)";
const ERROR_GUARDAR = "No se pudo guardar (¿venció la sesión o falló el servidor?)";

// Sección numerada de la automatización (como los pasos de ManyChat); con interruptor si es opcional.
function Paso({ n, titulo, interruptor, children }) {
  return (
    <div className="pk-paso">
      <div className="pk-paso-cabeza">
        <i>{n}</i><b>{titulo}</b>
        {interruptor && (
          <label className="pk-interruptor pk-interruptor-chico">
            <input type="checkbox" checked={interruptor.valor} onChange={(e) => interruptor.cambiar(e.target.checked)} />
            <span>{interruptor.valor ? "Sí" : "No"}</span>
          </label>
        )}
      </div>
      {children}
    </div>
  );
}
function Campo({ etiqueta, contador, children }) {
  return <label className="pk-campo"><span className="pk-etiqueta"><span>{etiqueta}</span>{contador}</span>{children}</label>;
}

export default function Palabras({ publicaciones = null, usuario = "metacholabs", subida = null, Titulo = "h1", api = "/admin/api/palabras", titulo = "Palabras clave · metacholabs", volver = { href: "/admin", texto: "← Admin" }, avisoPausa = "En pausa: el token no sirve o falta. Pega uno nuevo en Vercel (IG_TOKEN_LABS)." }) {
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
    // Forma funcional: varios cambios seguidos en el mismo toque (p. ej. publicación y «cualquier comentario») no se pisan.
    setLista((ls) => ls.map((d, i) => { if (i !== k) return d; const x = { ...d, [campo]: valor }; if (valor === undefined) delete x[campo]; return x; }));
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
      <p className="pk-intro">Cada automatización dice dónde escuchar, qué palabras la disparan y qué recibe la persona. Si un comentario coincide con varias, gana la primera de la lista.</p>
      <div className="pk-editor">
      <div className="pk-columna">
      {lista.map((d, k) => {
        const vs = d.variaciones ?? [];
        return (
          <div key={d.id || k} className={`pk-tarjeta${d.activa ? "" : " pk-apagada"}${k === activo ? " pk-activa" : ""}`} onFocus={() => setActivo(k)} onClick={() => setActivo(k)}>
            <div className="pk-cabeza">
              <label className="pk-interruptor" title="Encender o pausar esta automatización">
                <input type="checkbox" checked={d.activa} onChange={(e) => cambiar(k, "activa", e.target.checked)} />
                <span>{d.activa ? "En vivo" : "En pausa"}</span>
              </label>
              <b className="pk-nombre">{d.cualquiera ? "Cualquier comentario" : d.palabra ? `«${d.palabra}»` : "Nueva automatización"}</b>
              <button type="button" className="pk-quitar" onClick={(ev) => { ev.stopPropagation(); setMsg(""); setActivo(0); setLista(lista.filter((_, i) => i !== k)); }}>Eliminar</button>
            </div>

            <Paso n={1} titulo="Cuando alguien comenta en">
              <Publicacion d={d} cambiar={(campo, v) => cambiar(k, campo, v)} api={publicaciones} />
            </Paso>

            <Paso n={2} titulo="Y el comentario tiene">
              <div className="pk-radios">
                <label className="pk-check"><input type="radio" checked={!d.cualquiera} onChange={() => cambiar(k, "cualquiera", undefined)} /> Estas palabras</label>
                <label className={`pk-check${d.publicacion ? "" : " pk-deshabilitado"}`} title={d.publicacion ? "" : "Primero elige una publicación específica"}>
                  <input type="radio" disabled={!d.publicacion} checked={Boolean(d.cualquiera)} onChange={() => cambiar(k, "cualquiera", true)} /> Cualquier comentario
                </label>
              </div>
              {!d.cualquiera && (
                <Campo etiqueta={<>Palabras clave <small>(sepáralas con coma)</small></>} contador={<Contador n={d.palabra.length} max={LIM.palabra} />}>
                  <input maxLength={LIM.palabra} className="pk-input" placeholder="precio, precios, presio" value={d.palabra} onChange={(e) => cambiar(k, "palabra", e.target.value)} />
                </Campo>
              )}
              {!d.cualquiera && <p className="pk-ayuda">Sin importar mayúsculas ni tildes. Agrega también cómo la escriben mal.</p>}
              {!d.publicacion && <p className="pk-ayuda">«Cualquier comentario» solo se puede con una publicación específica, para no responder todo tu perfil.</p>}
            </Paso>

            <Paso n={3} titulo="Responder el comentario en público" interruptor={{ valor: d.responder_publico !== false, cambiar: (v) => cambiar(k, "responder_publico", v ? undefined : false) }}>
              {d.responder_publico !== false && (
                <>
                  <Campo etiqueta="Respuesta" contador={<Contador n={d.respuesta_publica.length} max={LIM.respuesta} />}>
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
                </>
              )}
            </Paso>

            <Paso n={4} titulo="Recibirán por DM">
              <Entrega d={d} cambiar={(campo, v) => cambiar(k, campo, v)} carpeta={carpeta} subida={subida} parte="apertura" />
              <div className="pk-bloque">
                <b className="pk-bloque-titulo">{d.entrega ? "DM con el link (al tocar el botón)" : "DM con el link"}</b>
                <Campo etiqueta="Mensaje" contador={<Contador n={bytesDm(d)} max={LIM.dm} titulo="Límite de Instagram para el mensaje con el link. Tildes y emojis cuentan más de uno." />}>
                  <textarea className="pk-input" rows={3} value={d.mensaje_dm} onChange={(e) => cambiar(k, "mensaje_dm", e.target.value)} />
                </Campo>
                <Campo etiqueta={d.entrega ? <>Link <small>(opcional)</small></> : "Link"}>
                  <input className="pk-input" inputMode="url" placeholder="https://" value={d.link} onChange={(e) => cambiar(k, "link", e.target.value)} />
                </Campo>
              </div>
              <Entrega d={d} cambiar={(campo, v) => cambiar(k, campo, v)} carpeta={carpeta} subida={subida} parte="contenido" />
            </Paso>

            <Paso n={5} titulo="Pedir que me siga" interruptor={{ valor: d.pedir_seguir, cambiar: (v) => cambiar(k, "pedir_seguir", v) }}>
              {d.pedir_seguir && <Seguir d={d} cambiar={(campo, v) => cambiar(k, campo, v)} />}
            </Paso>
          </div>
        );
      })}
      <div className="pk-acciones">
        <button type="button" className="pk-btn pk-btn-borde" onClick={() => { setMsg(""); setActivo(lista.length); setLista([...lista, vacio()]); }}>+ Automatización</button>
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
