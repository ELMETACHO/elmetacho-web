"use client";
// Entrega.jsx — sección «Botón y contenido» de una palabra (DMático entrega 2): botón «Envíamelo», imagen o video y
// menú de opciones. Los límites salen de entrega.js (los de Meta). Sin `subida` (p. ej. en /admin) no se suben archivos.
import { useState } from "react";
import { upload } from "@vercel/blob/client";
import { BOTON_ENTREGA, MAX_BYTES, MAX_OPCIONES, MAX_TITULO, SEGUIR_DEF, tipoArchivo } from "../lib/instagram/entrega.js";

const bytes = (s) => new TextEncoder().encode(s ?? "").length;
const MB = (n) => `${Math.round(n / 1048576)} MB`;
const nombreSeguro = (n) => n.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "").slice(-60) || "archivo";

function Contador({ n, max, titulo }) {
  const cerca = n > max * 0.9;
  return <span title={titulo} className={`pk-contador${n > max ? " pk-pasado" : cerca ? " pk-cerca" : ""}`}>{n}/{max}</span>;
}
function Campo({ etiqueta, contador, children }) {
  return <label className="pk-campo"><span className="pk-etiqueta"><span>{etiqueta}</span>{contador}</span>{children}</label>;
}

export function Archivo({ valor, onCambio, carpeta, subida }) {
  const [estado, setEstado] = useState("");
  if (!subida || !carpeta) return null;
  async function elegir(ev) {
    const f = ev.target.files?.[0];
    ev.target.value = "";
    if (!f) return;
    const tipo = tipoArchivo(f.name);
    if (!tipo) return setEstado("Sube una imagen PNG/JPG o un video MP4/MOV/WEBM.");
    if (f.size > MAX_BYTES[tipo]) return setEstado(`${tipo === "video" ? "El video" : "La imagen"} pasa de ${MB(MAX_BYTES[tipo])} (límite de Instagram).`);
    setEstado("Subiendo…");
    try {
      const b = await upload(`${carpeta}${nombreSeguro(f.name)}`, f, { access: "private", handleUploadUrl: subida });
      onCambio({ pathname: b.pathname, tipo, nombre: f.name });
      setEstado("");
    } catch (e) {
      setEstado(e?.message || "No se pudo subir. Intenta otra vez.");
    }
  }
  return (
    <div className="pk-campo">
      <span className="pk-etiqueta"><span>Imagen o video <small>(opcional)</small></span><span className="pk-contador" title="Límites de Instagram: imagen PNG/JPG hasta 8 MB, video MP4/MOV/WEBM hasta 25 MB.">8 MB · 25 MB</span></span>
      {valor ? (
        <span className="pk-fila pk-archivo">
          <span aria-hidden="true">{valor.tipo === "video" ? "🎬" : "🖼️"}</span>
          <span className="pk-archivo-nombre">{valor.nombre || valor.pathname.split("/").pop()}</span>
          <button type="button" className="pk-quitar" onClick={() => onCambio(null)}>Quitar</button>
        </span>
      ) : (
        <label className="pk-subir">
          <input type="file" accept="image/png,image/jpeg,video/mp4,video/quicktime,video/webm" onChange={elegir} disabled={estado === "Subiendo…"} />
          <span>{estado === "Subiendo…" ? "Subiendo…" : "+ Subir imagen o video"}</span>
        </label>
      )}
      {estado && estado !== "Subiendo…" && <p className="pk-error-campo">{estado}</p>}
    </div>
  );
}

const APERTURA_DEF = "¡Gracias por comentar! 🙌 ¿Te lo envío por aquí?";

// parte="apertura": el «Mensaje de apertura» con botón (como el Opening DM de ManyChat) y la pausa.
// parte="contenido": imagen o video y menú de opciones, que llegan al tocar el botón.
export default function Entrega({ d, cambiar, carpeta, subida, parte = "apertura" }) {
  const e = d.entrega;
  const poner = (x) => cambiar("entrega", x);
  if (parte === "contenido") {
    if (!e) return <p className="pk-ayuda">Para enviar una imagen, un video o un menú de opciones, activa el «Mensaje de apertura con botón».</p>;
    const ops = e.opciones ?? [];
    const op = (i, campo, v) => poner({ ...e, opciones: ops.map((o, j) => (j === i ? { ...o, [campo]: v } : o)) });
    return (
      <div className="pk-bloque">
        <b className="pk-bloque-titulo">Contenido extra (al tocar el botón)</b>
      <Archivo valor={e.archivo} carpeta={carpeta} subida={subida} onCambio={(a) => { const x = { ...e }; if (a) x.archivo = a; else delete x.archivo; poner(x); }} />
      <div className="pk-campo">
        <span className="pk-etiqueta"><span>Menú de opciones <small>(opcional)</small></span><span className="pk-contador">{ops.length}/{MAX_OPCIONES}</span></span>
        {ops.map((o, i) => (
          <div key={i} className="pk-opcion">
            <Campo etiqueta={`Botón ${i + 1}`} contador={<Contador n={(o.titulo ?? "").length} max={MAX_TITULO} />}>
              <span className="pk-fila">
                <input maxLength={MAX_TITULO} className="pk-input" placeholder="Precios" value={o.titulo ?? ""} onChange={(ev) => op(i, "titulo", ev.target.value)} />
                <button type="button" className="pk-quitar" onClick={() => poner({ ...e, opciones: ops.filter((_, j) => j !== i) })}>Quitar</button>
              </span>
            </Campo>
            <Campo etiqueta="Respuesta" contador={<Contador n={bytes(o.link ? `${o.mensaje ?? ""}\n${o.link}` : o.mensaje)} max={1000} titulo="Límite de Instagram para el mensaje con el link." />}>
              <textarea className="pk-input" rows={2} value={o.mensaje ?? ""} onChange={(ev) => op(i, "mensaje", ev.target.value)} />
            </Campo>
            <Campo etiqueta={<>Link <small>(opcional)</small></>}>
              <input className="pk-input" inputMode="url" placeholder="https://" value={o.link ?? ""} onChange={(ev) => op(i, "link", ev.target.value)} />
            </Campo>
            <Archivo valor={o.archivo} carpeta={carpeta} subida={subida} onCambio={(a) => poner({ ...e, opciones: ops.map((x, j) => { if (j !== i) return x; const y = { ...x }; if (a) y.archivo = a; else delete y.archivo; return y; }) })} />
          </div>
        ))}
        {ops.length < MAX_OPCIONES && <button type="button" className="pk-mas" onClick={() => poner({ ...e, opciones: [...ops, { titulo: "", mensaje: "" }] })}>+ Opción del menú</button>}
      </div>
      </div>
    );
  }
  if (!e) {
    return (
      <div className="pk-bloque pk-bloque-off">
        <label className="pk-check"><input type="checkbox" checked={false} onChange={() => { poner({ boton: BOTON_ENTREGA, apertura: APERTURA_DEF, opciones: [] }); if (d.pausa === undefined) cambiar("pausa", 3); }} /> Mensaje de apertura con botón</label>
        <p className="pk-ayuda">Como en ManyChat: primero le llega un mensaje con un botón; al tocarlo recibe el DM con el link y, si quieres, una imagen, un video o un menú.</p>
      </div>
    );
  }
  return (
    <div className="pk-bloque">
      <label className="pk-check"><input type="checkbox" checked onChange={() => poner(undefined)} /> <b>Mensaje de apertura con botón</b></label>
      <Campo etiqueta="Mensaje de apertura" contador={<Contador n={bytes(e.apertura ?? "")} max={900} titulo="Límite de Instagram: 1000 bytes." />}>
        <textarea className="pk-input" rows={2} placeholder={APERTURA_DEF} value={e.apertura ?? ""} onChange={(ev) => poner({ ...e, apertura: ev.target.value })} />
      </Campo>
      <Campo etiqueta="Texto del botón" contador={<Contador n={(e.boton ?? "").length} max={MAX_TITULO} titulo="Instagram corta los botones de más de 20 caracteres." />}>
        <input maxLength={MAX_TITULO} className="pk-input" value={e.boton ?? ""} placeholder={BOTON_ENTREGA} onChange={(ev) => poner({ ...e, boton: ev.target.value })} />
      </Campo>
      <Campo etiqueta="Pausa entre mensajes">
        <select className="pk-input" value={d.pausa ?? 0} onChange={(ev) => cambiar("pausa", Number(ev.target.value) || undefined)}>
          {[0, 2, 3, 5, 8, 10, 15].map((n) => <option key={n} value={n}>{n ? `${n} segundos` : "Sin pausa"}</option>)}
        </select>
      </Campo>
      <p className="pk-ayuda">Entre un mensaje y otro se ve «escribiendo…» durante ese tiempo, para que se sienta como una persona.</p>
    </div>
  );
}

// «Pedir que me siga»: explica el paso a paso y deja cambiar los tres textos (vacío = texto por defecto).
export function Seguir({ d, cambiar }) {
  const sg = d.seguir ?? {};
  const poner = (campo, v) => { const x = { ...sg, [campo]: v }; if (!v) delete x[campo]; cambiar("seguir", Object.keys(x).length ? x : undefined); };
  const boton = sg.boton || SEGUIR_DEF.boton;
  return (
    <div className="pk-entrega pk-seguir">
      <b>Así funciona «Pedir que me siga»</b>
      <ol className="pk-pasos-flujo">
        <li>Le llega tu mensaje para seguir con el botón <b>«{boton}»</b>.</li>
        <li>Al tocarlo, revisamos en Instagram si ya sigue tu cuenta.</li>
        <li>Si te sigue, recibe {d.entrega ? "el contenido (botón, imagen o menú)" : "tu Mensaje del DM con el link"}. Si todavía no, le llega el recordatorio y puede volver a tocar el botón durante 24 horas.</li>
      </ol>
      <Campo etiqueta="Mensaje para seguir" contador={<Contador n={bytes(sg.mensaje ?? "")} max={900} titulo="Límite de Instagram: 1000 bytes (dejamos espacio para la instrucción de respaldo)." />}>
        <textarea className="pk-input" rows={2} placeholder={SEGUIR_DEF.mensaje} value={sg.mensaje ?? ""} onChange={(ev) => poner("mensaje", ev.target.value)} />
      </Campo>
      <Campo etiqueta="Texto del botón" contador={<Contador n={(sg.boton ?? "").length} max={MAX_TITULO} titulo="Instagram corta los botones de más de 20 caracteres." />}>
        <input maxLength={MAX_TITULO} className="pk-input" placeholder={SEGUIR_DEF.boton} value={sg.boton ?? ""} onChange={(ev) => poner("boton", ev.target.value)} />
      </Campo>
      <Campo etiqueta="Recordatorio si aún no te sigue" contador={<Contador n={bytes(sg.recordatorio ?? "")} max={1000} titulo="Límite de Instagram: 1000 bytes." />}>
        <textarea className="pk-input" rows={2} placeholder={SEGUIR_DEF.recordatorio} value={sg.recordatorio ?? ""} onChange={(ev) => poner("recordatorio", ev.target.value)} />
      </Campo>
      <p className="pk-ayuda">Si dejas un campo vacío, usamos el texto gris de ejemplo.</p>
    </div>
  );
}
