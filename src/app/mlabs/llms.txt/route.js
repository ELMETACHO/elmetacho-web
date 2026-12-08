// llms.txt: resumen en texto plano para buscadores con IA (ChatGPT, Perplexity, Claude…). Se arma solo desde el contenido.
import { productos, publicos, novedadesRecientes } from "../contenido/index.js";
import { contenidoGuias } from "../contenido/recursos.js";

export const revalidate = 300;

export async function GET() {
  const { guias } = await contenidoGuias();
  const base = "https://www.elmetacho.com";
  const txt = `# El Metacho

> El Metacho (EL METACHO S.A.S., Bogotá, Colombia): cursos, herramientas y recursos gratis para usar la IA (Claude, ChatGPT, Gemini y más) en tu contenido y tu negocio. La automatización de DMs de Instagram es DMático (https://dmatico.com).

Contacto: WhatsApp +57 320 264 6716 · contacto@elmetacho.com

## Páginas
- [Inicio](${base}/): cursos, herramientas y recursos gratis
- [Guías gratis](${base}/recursos): material de los videos de Metacho Labs
- [Novedades de IA](${base}/novedades): lo nuevo de la semana, con fuente oficial

## Guías
${guias.map((g) => `- [${g.titulo}](${base}/recursos/${g.slug}): ${g.resumen}`).join("\n")}

## Productos (muy pronto)
${productos.filter((p) => !p.soloPruebas && !p.oculto).map((p) => `- [${p.nombre}](${base}/productos/${p.slug}): ${p.promesa}`).join("\n")}

## Por público
${publicos.map((p) => `- [${p.titulo}](${base}/para/${p.slug}): ${p.intro}`).join("\n")}

## Novedades recientes
${novedadesRecientes.slice(0, 10).map((n) => `- ${n.titulo} (${n.fecha}): ${n.queEs}${n.aclaracion ? ` Ojo: ${n.aclaracion.texto}` : ""} Fuente: ${n.fuente.url}`).join("\n")}
`;
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
