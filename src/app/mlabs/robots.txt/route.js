export const dynamic = "force-static";

export function GET() {
  return new Response("User-agent: *\nAllow: /\n\nSitemap: https://www.elmetacho.com/sitemap.xml\n", { headers: { "Content-Type": "text/plain" } });
}
