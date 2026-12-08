// Dominios (spec MLABS-PRODUCTOS 2026-12-07 «DMático en dmatico.com»):
//  - elmetacho.com (y pruebas.elmetacho.com, la rama pruebas en Vercel, elmetacho.localhost): la academia, solo productos.
//    "/" → /mlabs, "/recursos/…" → /mlabs/recursos/… (las páginas siguen físicamente en src/app/mlabs).
//  - dmatico.com (y dmatico.localhost): DMático, la automatización comentario → DM (src/app/dmatico).
//  - mlabs.elmetacho.com: solo redirige con 301 (productos → elmetacho.com; DMático → dmatico.com). Las rutas /api/...
//    NUNCA se redirigen: Meta (webhook, vuelta de Instagram, eliminar datos) y Mercado Pago no siguen redirecciones.
//  - Mientras DMATICO_URL no apunte a dmatico.com (Oscar la pone cuando registre la URL nueva en Meta), el inicio de
//    sesión de Instagram y el panel siguen corriendo en mlabs.elmetacho.com, ya con el diseño de DMático.
import { FINANZAS_HOST_REGEX } from "./src/app/finanzas/lib/host.mjs";

const host = (value) => [{ type: "host", value }];
const ACADEMIA_HOST = host("((www\\.)?elmetacho\\.com|elmetacho\\.localhost|pruebas\\..*|.*-git-pruebas-.*|.*-git-dmatico-.*)");
const DMATICO_HOST = host("((www\\.)?dmatico\\.com|dmatico\\.localhost)");
const MLABS_HOST = host("mlabs\\..*");
const FINANZAS_HOST = host(FINANZAS_HOST_REGEX);

const DMATICO_APP = (process.env.DMATICO_URL || "https://mlabs.elmetacho.com").replace(/\/+$/, "");
const DMATICO_LISTO = DMATICO_APP.includes("dmatico.com");
const ACADEMIA = (process.env.ACADEMIA_URL || "https://www.elmetacho.com").replace(/\/+$/, "");
const PAGINAS_DMATICO = "automatizar|panel|terminos|eliminar-datos";
const TECNICO = "_next|api|images|videos|marca|icon\\.svg|favicon\\.ico|apple-icon";

const nextConfig = {
  async redirects() {
    return [
      // El «Editor automático» pasó a ser el Kit Edita con Claude (2026-11-16): los links viejos de los DMs siguen sirviendo.
      { source: "/productos/editor-automatico", has: ACADEMIA_HOST, destination: "/productos/edita-con-claude", permanent: true },
      { source: "/mlabs/productos/editor-automatico", destination: "/mlabs/productos/edita-con-claude", permanent: true },
      // En elmetacho.com las páginas de DMático llevan a DMático.
      { source: `/:p(${PAGINAS_DMATICO})`, has: ACADEMIA_HOST, destination: `${DMATICO_APP}/:p`, statusCode: 301 },
      // mlabs.elmetacho.com: DMático → dmatico.com (solo cuando ya está listo en Meta); todo lo demás → elmetacho.com.
      ...(DMATICO_LISTO
        ? [{ source: `/:p(${PAGINAS_DMATICO}|privacidad)`, has: MLABS_HOST, destination: "https://dmatico.com/:p", statusCode: 301 }]
        : []),
      { source: "/", has: MLABS_HOST, destination: ACADEMIA, statusCode: 301 },
      {
        source: `/:path((?!${TECNICO}|dmatico${DMATICO_LISTO ? "" : `|${PAGINAS_DMATICO}|privacidad`}).*)`,
        has: MLABS_HOST,
        destination: `${ACADEMIA}/:path`,
        statusCode: 301,
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        // DMático
        { source: "/", has: DMATICO_HOST, destination: "/dmatico" },
        { source: `/:path((?!${TECNICO}|dmatico).*)`, has: DMATICO_HOST, destination: "/dmatico/:path" },
        // Transición: DMático sigue sirviéndose en mlabs.elmetacho.com hasta que DMATICO_URL apunte a dmatico.com.
        ...(DMATICO_LISTO ? [] : [{ source: `/:p(${PAGINAS_DMATICO}|privacidad)`, has: MLABS_HOST, destination: "/dmatico/:p" }]),
        // Academia (elmetacho.com). /privacidad, /admin, /fidelizacion y /finanzas siguen siendo las de siempre.
        { source: "/", has: ACADEMIA_HOST, destination: "/mlabs" },
        { source: `/:path((?!${TECNICO}|mlabs|dmatico|admin|fidelizacion|finanzas|privacidad).*)`, has: ACADEMIA_HOST, destination: "/mlabs/:path" },
        // Finanzas
        { source: "/", has: FINANZAS_HOST, destination: "/finanzas" },
        { source: "/:path((?!_next|finanzas|api|images|videos|marca|icon\\.svg|favicon\\.ico|apple-icon).*)", has: FINANZAS_HOST, destination: "/finanzas/:path" },
      ],
    };
  },
};

export default nextConfig;
