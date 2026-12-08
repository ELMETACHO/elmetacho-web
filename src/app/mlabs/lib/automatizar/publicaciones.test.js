import { test } from "node:test";
import assert from "node:assert/strict";
import { listarPublicaciones, resumirPublicaciones } from "./publicaciones.js";

test("resumir publicaciones: tipo, miniatura (thumbnail si es video) y permalink", () => {
  const r = resumirPublicaciones({ data: [
    { id: "1", media_type: "VIDEO", thumbnail_url: "https://t/1.jpg", media_url: "https://v/1.mp4", permalink: "https://www.instagram.com/reel/a/", timestamp: "2026-12-01T10:00:00+0000" },
    { id: "2", media_type: "CAROUSEL_ALBUM", media_url: "https://i/2.jpg", permalink: "https://www.instagram.com/p/b/" },
    { id: "3", media_type: "IMAGE" },
    { media_type: "IMAGE" },
  ] });
  assert.deepEqual(r.map((x) => [x.id, x.tipo, x.miniatura]), [["1", "video", "https://t/1.jpg"], ["2", "carrusel", "https://i/2.jpg"], ["3", "imagen", null]]);
  assert.deepEqual(resumirPublicaciones(null), []);
});

test("listar publicaciones: pide los campos con el token de la cuenta", async () => {
  let url, auth;
  const f = async (u, o) => { url = u; auth = o.headers.Authorization; return new Response(JSON.stringify({ data: [{ id: "9", media_type: "IMAGE" }] }), { status: 200 }); };
  const r = await listarPublicaciones({ cuenta: "222", token: "T", f });
  assert.match(url, /\/222\/media\?fields=id,media_type,media_url,thumbnail_url,permalink,timestamp&limit=24$/);
  assert.equal(auth, "Bearer T");
  assert.equal(r[0].id, "9");
});
