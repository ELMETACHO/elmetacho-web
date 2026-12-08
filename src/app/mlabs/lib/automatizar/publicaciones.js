// publicaciones.js — últimas publicaciones de la marca para elegir «una publicación específica» (como ManyChat).
// GET /<IG_ID>/media en graph.instagram.com con instagram_business_basic (doc de Meta, 7 dic 2026). caption no está
// disponible con Instagram Login, así que se muestra la miniatura y la fecha. media_url puede faltar: se usa
// thumbnail_url o, si no hay, el permalink.
import { BASE, PLAZO, leer } from "../../../admin/lib/instagram/graph.js";

const CAMPOS = "id,media_type,media_url,thumbnail_url,permalink,timestamp";

export function resumirPublicaciones(json) {
  return (json?.data ?? []).filter((m) => m?.id).map((m) => ({
    id: String(m.id),
    tipo: m.media_type === "VIDEO" ? "video" : m.media_type === "CAROUSEL_ALBUM" ? "carrusel" : "imagen",
    miniatura: m.thumbnail_url || m.media_url || null,
    permalink: m.permalink || null,
    fecha: m.timestamp || null,
  }));
}

export async function listarPublicaciones({ cuenta, token, f = fetch }) {
  const r = await f(`${BASE}/${cuenta}/media?fields=${CAMPOS}&limit=24`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(PLAZO) });
  return resumirPublicaciones(await leer(r));
}
