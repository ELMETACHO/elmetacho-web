// GET /api/mlabs/publicaciones — últimas 24 publicaciones de la marca de la sesión, para atar una palabra a una
// publicación específica. Sin ficha (desconectada) responde 401; la casa no tiene ficha.
import { conRedis } from "../../../admin/lib/instagram/conexion.js";
import { tokenDe } from "../../../admin/lib/instagram/token.js";
import { leerMarca } from "../../../mlabs/lib/automatizar/marcas.js";
import { listarPublicaciones } from "../../../mlabs/lib/automatizar/publicaciones.js";
import { cuentaDeReq } from "../../../mlabs/lib/automatizar/sesion.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req) {
  const cuenta = cuentaDeReq(req, process.env, Date.now());
  const NO = () => Response.json({ error: "Inicia sesión otra vez." }, { status: 401 });
  if (!cuenta) return NO();
  const token = await conRedis(async (r) => {
    if (cuenta !== process.env.IG_CUENTA_PALABRAS && !(await leerMarca(r, cuenta))) return undefined;
    return tokenDe(r, process.env, cuenta);
  });
  if (token === undefined) return NO();
  if (!token) return Response.json({ error: "Vuelve a conectar Instagram para ver tus publicaciones." }, { status: 409 });
  try {
    return Response.json({ publicaciones: await listarPublicaciones({ cuenta, token }) }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    console.error(`mlabs: no se pudieron leer las publicaciones de ${cuenta} (${e?.message})`);
    return Response.json({ error: "Instagram no nos dio tus publicaciones. Intenta otra vez." }, { status: 502 });
  }
}
