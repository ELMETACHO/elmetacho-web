// POST /api/mlabs/archivo — token de subida directa a Vercel Blob PRIVADO para las imágenes y videos de los DMs
// (DMático entrega 2). Solo con sesión, solo dentro de dmatico/<cuenta>/ y con los tipos y topes que acepta Meta.
import { handleUpload } from "@vercel/blob/client";
import { conRedis } from "../../../admin/lib/instagram/conexion.js";
import { permisoSubida } from "../../../mlabs/lib/automatizar/subida.js";
import { leerMarca } from "../../../mlabs/lib/automatizar/marcas.js";
import { cuentaDeReq } from "../../../mlabs/lib/automatizar/sesion.js";

export const runtime = "nodejs";

export async function POST(req) {
  const cuenta = cuentaDeReq(req, process.env, Date.now());
  if (!cuenta) return Response.json({ error: "Inicia sesión otra vez." }, { status: 401 });
  try {
    const body = await req.json();
    const r = await handleUpload({
      body, request: req,
      onBeforeGenerateToken: async (pathname) => {
        const p = permisoSubida(cuenta, pathname);
        if (!p) throw new Error("Sube una imagen PNG/JPG (hasta 8 MB) o un video MP4/MOV/WEBM (hasta 25 MB).");
        const casa = cuenta === process.env.IG_CUENTA_PALABRAS;
        if (!casa && !(await conRedis((x) => leerMarca(x, cuenta)))) throw new Error("Inicia sesión otra vez.");
        return p;
      },
      onUploadCompleted: async () => {},
    });
    return Response.json(r);
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
}
