// Marca DMático (spec 2026-12-07): logo (ícono + «DMático» en Archivo 900 al 125 %), menú y pie.
// Los enlaces usan `base`: "" en dmatico.com y "/dmatico" en la vista previa (pruebas.elmetacho.com/dmatico).
import Link from "next/link";
import { headers } from "next/headers";
import { CORREO_DMATICO } from "../mlabs/lib/sitios.js";

export async function base() {
  const host = (await headers()).get("host") || "";
  // dmatico.com sirve DMático en la raíz; mlabs.elmetacho.com también mientras dura la transición (next.config.mjs).
  return /(^|\.)dmatico\.(com|localhost)|^mlabs\./.test(host) ? "" : "/dmatico";
}

export function Icono({ size = 34, fondo = "#d0101f" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
      <g transform="translate(256 256) scale(0.92) translate(-267 -249)">
        <g fill={fondo}><rect x="56" y="56" width="400" height="360" rx="104" /><path d="M118 372 L96 468 L214 398 Z" /></g>
        <g fill="none" stroke="#fff" strokeWidth="48" strokeLinecap="round" strokeLinejoin="round">
          <path d="M118 160 V312 H170 A76 76 0 0 0 170 160 Z" /><path d="M314 312 V160 L358 236 L402 160 V312" />
        </g>
        <path d="M432 30 Q438 70 478 76 Q438 82 432 122 Q426 82 386 76 Q426 70 432 30 Z" fill={fondo} stroke="#fff" strokeWidth="18" strokeLinejoin="round" paintOrder="stroke" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/", claro = false }) {
  return (
    <Link href={href} className={`d-logo ${claro ? "d-logo-claro" : ""}`} aria-label="DMático, inicio">
      <Icono />
      <span><b>DM</b>ático</span>
    </Link>
  );
}

export async function DmaticoHeader() {
  const b = await base();
  return (
    <header className="d-nav">
      <div className="d-ancho">
        <Logo href={b || "/"} />
        <nav aria-label="Principal" className="d-nav-links">
          <Link href={`${b}/#como`}>Cómo funciona</Link>
          <Link href={`${b}/#precio`}>Precio</Link>
          <Link href={`${b}/panel`}>Mi panel</Link>
        </nav>
        <Link href={`${b}/automatizar`} className="d-btn d-btn-rojo d-btn-chico">Prueba 7 días gratis</Link>
      </div>
    </header>
  );
}

export async function DmaticoFooter() {
  const b = await base();
  return (
    <footer className="d-pie">
      <div className="d-ancho">
        <div className="d-pie-cols">
          <div>
            <Logo href={b || "/"} claro />
            <p>Respuestas automáticas a los comentarios de Instagram: cada palabra clave recibe tu respuesta pública y tu link por DM.</p>
          </div>
          <div>
            <h4>DMático</h4>
            <Link href={`${b}/automatizar`}>Empezar</Link>
            <Link href={`${b}/panel`}>Mi panel</Link>
            <a href={`mailto:${CORREO_DMATICO}`}>{CORREO_DMATICO}</a>
          </div>
          <div>
            <h4>Legal</h4>
            <Link href={`${b}/terminos`}>Términos</Link>
            <Link href={`${b}/privacidad`}>Privacidad</Link>
            <Link href={`${b}/eliminar-datos`}>Eliminar mis datos</Link>
          </div>
        </div>
        <p className="d-legal">© {new Date().getFullYear()} DMático · un producto de EL METACHO S.A.S., NIT 901.938.947-4, Bogotá D.C., Colombia</p>
      </div>
    </footer>
  );
}
