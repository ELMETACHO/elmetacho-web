import { entrar } from "../../../finanzas/acceso.js";
import { almacenRedis } from "../../../admin/lib/almacen.js";
import { almacenMemoria } from "../../../admin/lib/almacen-memoria.js";
import { urlRedisDirecta } from "../../lead/config.js";

export const runtime = "nodejs";

let almacenPromesa;
let memoriaDev;
function almacen() {
  const url = urlRedisDirecta(process.env);
  if (url) return (almacenPromesa ??= almacenRedis(url));
  if (process.env.NODE_ENV === "production") return null;     // sin Redis en producción: no se entra
  return (memoriaDev ??= almacenMemoria());
}

const ip = (req) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "sin-ip";

export async function POST(req) {
  const a = await almacen();
  if (!a) return Response.json({ error: "Falta configurar el almacén de intentos." }, { status: 503 });
  let cuerpo = {};
  try { cuerpo = await req.json(); } catch {}
  const r = await entrar({
    almacen: a, ip: ip(req), intento: cuerpo?.clave, clave: process.env.ADMIN_CLAVE,
    ahoraMs: Date.now(), seguro: process.env.NODE_ENV === "production",
  });
  return Response.json(r.cuerpo, { status: r.status, headers: r.cookie ? { "set-cookie": r.cookie } : {} });
}
