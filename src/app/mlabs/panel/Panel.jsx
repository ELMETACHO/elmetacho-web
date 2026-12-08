"use client";
// Panel.jsx — estado de la cuenta (se amplía en las Tareas 8, 10 y 11).
import { useEffect, useState } from "react";
import Palabras from "../../admin/palabras/Palabras.jsx";
import "../../admin/palabras/palabras.css";
import UltimoDm from "./UltimoDm.jsx";

export default function Panel() {
  const [e, setE] = useState(null);
  const [msg, setMsg] = useState("Cargando…");
  const [enviando, setEnviando] = useState(false);
  useEffect(() => {
    fetch("/api/mlabs/estado").then(async (r) => { const d = await r.json(); if (!r.ok) return setMsg(d.error); setE(d); }).catch(() => setMsg("No se pudo cargar."));
  }, []);
  if (!e) return <p className="pk pk-meta">{msg}</p>;
  const dia = (ms) => new Date(ms).toLocaleDateString("es-CO", { day: "numeric", month: "short" });
  const s = e.suscripcion;
  async function enviar(ruta, cuerpo) {
    if (enviando) return;
    setEnviando(true);
    setMsg("…");
    try {
      const r = await fetch(ruta, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cuerpo ?? {}) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setEnviando(false); return setMsg(d.error || "No se pudo."); }
      if (d.ir) window.location.href = d.ir; else window.location.reload();
    } catch {
      setEnviando(false);
      setMsg("No se pudo conectar. Revisa tu internet e intenta otra vez.");
    }
  }
  const ESTADO = { activa: "Activa", gratis: "Prueba gratis", pago_fallido: "Pago pendiente", cancelada: "Cancelada", sin_pago: "Sin activar" };
  const alerta = ["sin_pago", "cancelada", "pago_fallido"].includes(e.estado);
  return (
    <section className="pk">
      <div className="pk-cuenta">
        <h1 className="pk-usuario">@{e.usuario}</h1>
        <span className={`pk-estado${alerta ? " pk-estado-alerta" : ""}`}>{ESTADO[e.estado] ?? e.estado}</span>
      </div>
      {e.reconectar && <p className="pk-alerta">Instagram ya no nos deja responder por ti. <a href="/api/mlabs/instagram/entrar"><b>Vuelve a conectar Instagram</b></a>.</p>}
      {!e.casa && (e.estado === "sin_pago" || e.estado === "cancelada") && (
        <form className="pk-tarjeta" onSubmit={(ev) => { ev.preventDefault(); const f = new FormData(ev.currentTarget); enviar("/api/mlabs/activar", { correo: f.get("correo"), codigo: f.get("codigo") }); }}>
          <b>{e.uso_gratis ? "Activa tu automatización: mensualidad con Mercado Pago; el cobro empieza hoy (ya usaste tus 7 días gratis)." : "Activa tu automatización: 7 días gratis, luego mensualidad con Mercado Pago."}</b>
          <Campo etiqueta="Tu correo"><input name="correo" type="email" className="pk-input" /></Campo>
          <details><summary>Tengo un código de acceso</summary><input name="codigo" className="pk-input" style={{ marginTop: 8 }} /></details>
          <button disabled={enviando} className="pk-btn pk-btn-rojo">Activar</button>
        </form>
      )}
      {!e.casa && e.estado !== "sin_pago" && e.estado !== "cancelada" && (
        <div className="pk-tarjeta">
          {e.estado === "pago_fallido" && <p className="pk-alerta">Tu último pago no pasó. Mercado Pago lo reintentará; revisa tu tarjeta.</p>}
          {s?.fin_servicio ? <p>Cancelada: funciona hasta el {dia(s.fin_servicio)}.</p>
            : s?.fin_gratis && Date.now() < s.fin_gratis ? <p>Gratis hasta el {dia(s.fin_gratis)}.</p>
            : s?.proximo_cobro ? <p>Próximo cobro: {dia(s.proximo_cobro)}.</p> : <p>Tu automatización está activa.</p>}
          {s?.id_mp && !s.fin_servicio && <button disabled={enviando} className="pk-quitar" style={{ justifySelf: "start" }} onClick={() => confirm("¿Cancelar tu suscripción?") && enviar("/api/mlabs/cancelar")}>Cancelar suscripción</button>}
        </div>
      )}
      {msg !== "Cargando…" && msg && <p className="pk-meta">{msg}</p>}
      <div className="pk-seccion">
        <Palabras publicaciones="/api/mlabs/publicaciones" usuario={e.usuario} subida="/api/mlabs/archivo" Titulo="h2" api="/api/mlabs/palabras" titulo="Tus automatizaciones" volver={null} avisoPausa="" />
      </div>
      <UltimoDm />
      {!e.casa && (
        <button disabled={enviando} className="pk-peligro" onClick={() => confirm("Se borran tu conexión, tus palabras clave y tus datos, y se cancela tu suscripción. ¿Seguir?") && enviar("/api/mlabs/desconectar")}>
          Desconectar Instagram y borrar mis datos
        </button>
      )}
    </section>
  );
}

function Campo({ etiqueta, children }) {
  return <label className="pk-campo"><span className="pk-etiqueta"><span>{etiqueta}</span></span>{children}</label>;
}
