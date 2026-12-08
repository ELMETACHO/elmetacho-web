// src/app/api/mlabs/instagram/desautorizar/route.js — Meta avisa que la marca quitó la app de su Instagram (spec 2026-10-26 §6).
// Llega como POST de formulario con `signed_request`. Firma inválida: 400 y no se borra nada.
import { avisar } from "../../../../admin/lib/deps.js";
import { conRedis } from "../../../../admin/lib/instagram/conexion.js";
import { atenderBorradoMeta } from "../../../../mlabs/lib/automatizar/desautorizacion.js";
import { archivos, ig, mp } from "../../../../mlabs/lib/automatizar/deps.js";

export const runtime = "nodejs";

export async function POST(req) {
  let signed = null;
  try { signed = (await req.formData()).get("signed_request"); } catch { /* sin formulario: se rechaza abajo */ }
  const res = await conRedis((r) => atenderBorradoMeta({ r, env: process.env, ig: ig(), mp: mp(), avisar, archivos: archivos() }, signed));
  if (!res.ok) return Response.json({ error: "Solicitud inválida." }, { status: 400 });
  return Response.json({ ok: true });
}
