"use client";
import { useEffect, useState } from "react";

const vacio = () => ({ palabra: "", respuesta_publica: "¡Enviado! Revisa tu DM 📩", mensaje_dm: "", link: "", pedir_seguir: false, activa: true });

// Límites (los mismos que valida palabras.js). Meta solo publica el del DM: «1000 bytes or less» (texto + link);
// palabra y respuesta pública son límites propios. Tildes y emojis ocupan más de un byte.
const LIM = { palabra: 40, respuesta: 300, dm: 1000 };
const bytes = (s) => new TextEncoder().encode(s ?? "").length;
const bytesDm = (d) => bytes(`${d.mensaje_dm}
${d.link}`);
function Contador({ n, max, titulo }) {
  const cerca = n > max * 0.9;
  return <span title={titulo} className={`float-right text-xs tabular-nums ${n > max ? "font-bold text-red-700" : cerca ? "text-amber-700" : "opacity-50"}`}>{n}/{max}</span>;
}

const ERROR_CARGA = "No se pudo cargar (¿venció la sesión o falló el servidor?)";
const ERROR_GUARDAR = "No se pudo guardar (¿venció la sesión o falló el servidor?)";

export default function Palabras({ Titulo = "h1", api = "/admin/api/palabras", titulo = "Palabras clave · metacholabs", volver = { href: "/admin", texto: "← Admin" }, avisoPausa = "En pausa: el token no sirve o falta. Pega uno nuevo en Vercel (IG_TOKEN_LABS)." }) {
  const [lista, setLista] = useState(null);
  const [pausa, setPausa] = useState(false);
  const [msg, setMsg] = useState("");
  const [aviso, setAviso] = useState(null);   // { ok, texto }: confirmación grande y visible al guardar
  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(api);
        const d = await r.json();
        if (!r.ok || d.error) return setMsg(d.error || ERROR_CARGA);
        setLista(d.disparadores);
        setPausa(d.pausa);
      } catch {
        setMsg(ERROR_CARGA);
      }
    })();
  }, []);
  const cambiar = (k, campo, valor) => { setMsg(""); setLista(lista.map((d, i) => (i === k ? { ...d, [campo]: valor } : d))); };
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
  if (!lista) return <p>{msg || "Cargando…"}</p>;
  return (
    <section>
      {volver && <a href={volver.href} className="text-sm underline">{volver.texto}</a>}
      <Titulo className="mt-2 text-2xl font-black">{titulo}</Titulo>
      {pausa && avisoPausa && <p className="mt-2 rounded bg-red-100 p-2 text-sm text-red-800">{avisoPausa}</p>}
      <p className="mt-1 text-sm opacity-70">Si un comentario contiene la palabra (sin importar mayúsculas ni tildes), se responde en público y le llega el DM con el link. La primera de la lista gana.</p>
      {lista.map((d, k) => (
        <div key={d.id || k} className="mt-4 space-y-2 rounded-lg border p-3 text-sm">
          <label className="block">Palabra <Contador n={d.palabra.length} max={LIM.palabra} /><input maxLength={LIM.palabra} className="w-full rounded border p-1" value={d.palabra} onChange={(e) => cambiar(k, "palabra", e.target.value)} /></label>
          <label className="block">Respuesta en el comentario <Contador n={d.respuesta_publica.length} max={LIM.respuesta} /><input maxLength={LIM.respuesta} className="w-full rounded border p-1" value={d.respuesta_publica} onChange={(e) => cambiar(k, "respuesta_publica", e.target.value)} /></label>
          {(d.variaciones ?? []).map((v, j) => (
            <label key={j} className="block">Variación {j + 2} de la respuesta (opcional) <Contador n={v.length} max={LIM.respuesta} />
              <span className="flex gap-2">
                <input maxLength={LIM.respuesta} className="w-full rounded border p-1" value={v} onChange={(e) => variar(k, (vs) => vs.map((x, i) => (i === j ? e.target.value : x)))} />
                <button type="button" className="text-red-700 underline" onClick={() => variar(k, (vs) => vs.filter((_, i) => i !== j))}>Quitar</button>
              </span>
            </label>
          ))}
          {(d.variaciones ?? []).length < 2 && (
            <button type="button" className="underline" onClick={() => variar(k, (vs) => [...vs, ""])}>+ Variación de la respuesta</button>
          )}
          {(d.variaciones ?? []).length > 0 && <p className="opacity-70">Cada comentario recibe una de las respuestas al azar.</p>}
          <label className="block">Mensaje del DM <Contador n={bytesDm(d)} max={LIM.dm} titulo="Límite de Instagram para el mensaje con el link. Tildes y emojis cuentan más de uno." /><textarea className="w-full rounded border p-1" rows={3} value={d.mensaje_dm} onChange={(e) => cambiar(k, "mensaje_dm", e.target.value)} /></label>
          <label className="block">Link <input className="w-full rounded border p-1" value={d.link} onChange={(e) => cambiar(k, "link", e.target.value)} /></label>
          <label className="mr-4"><input type="checkbox" checked={d.pedir_seguir} onChange={(e) => cambiar(k, "pedir_seguir", e.target.checked)} /> Pedir que me siga</label>
          <label className="mr-4"><input type="checkbox" checked={d.activa} onChange={(e) => cambiar(k, "activa", e.target.checked)} /> Activa</label>
          <button className="text-red-700 underline" onClick={() => { setMsg(""); setLista(lista.filter((_, i) => i !== k)); }}>Quitar</button>
        </div>
      ))}
      <div className="mt-4 flex gap-3">
        <button className="rounded border px-3 py-1" onClick={() => { setMsg(""); setLista([...lista, vacio()]); }}>+ Palabra</button>
        <button className="rounded bg-black px-3 py-1 text-white disabled:opacity-60" disabled={msg === "Guardando…"} onClick={guardar}>{msg === "Guardando…" ? "Guardando…" : "Guardar"}</button>
      </div>
      {msg && <p className="mt-2 text-sm">{msg}</p>}
      {aviso && (
        <div role="status" aria-live="polite" onClick={() => setAviso(null)}
          className={`fixed inset-x-4 bottom-6 z-50 mx-auto flex max-w-md cursor-pointer items-center gap-3 rounded-2xl px-5 py-4 text-base font-bold text-white shadow-2xl ${aviso.ok ? "bg-green-600" : "bg-red-700"}`}
          style={{ animation: "dmatico-aviso 0.35s cubic-bezier(.2,1.4,.4,1)" }}>
          <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-white/25 text-xl">{aviso.ok ? "✓" : "!"}</span>
          <span>{aviso.texto}</span>
          <style>{"@keyframes dmatico-aviso{from{opacity:0;transform:translateY(24px) scale(.9)}to{opacity:1;transform:none}}"}</style>
        </div>
      )}
    </section>
  );
}
