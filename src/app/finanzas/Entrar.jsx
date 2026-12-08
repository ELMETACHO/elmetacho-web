"use client";
import { useState } from "react";

export default function Entrar() {
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      const r = await fetch("/api/finanzas/entrar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (r.ok) return location.reload();
      const d = await r.json().catch(() => ({}));
      setError(d.error || "No se pudo entrar.");
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
    }
    setCargando(false);
  }

  return (
    <form onSubmit={enviar} className="mx-auto mt-10 flex max-w-sm flex-col gap-3 rounded-lg border border-black/20 bg-white p-5">
      <h1 className="text-2xl font-bold">Finanzas</h1>
      <input
        type="password" value={clave} onChange={(e) => setClave(e.target.value)}
        placeholder="Clave" autoComplete="current-password"
        className="rounded border border-black/30 p-3 text-lg"
      />
      {error && <p className="text-sm text-[#E10600]">{error}</p>}
      <button disabled={cargando || !clave} className="rounded bg-[#E10600] p-3 text-lg font-bold text-white disabled:opacity-50">
        {cargando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
