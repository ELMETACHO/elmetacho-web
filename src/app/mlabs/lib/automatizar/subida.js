// subida.js — qué puede subir una marca a Blob para sus DMs (DMático entrega 2). Sin dependencias: se prueba aparte.
import { MAX_BYTES, TIPOS_MIME, tipoArchivo } from "../../../admin/lib/instagram/entrega.js";

export const carpeta = (cuenta) => `dmatico/${cuenta}/`;

export function permisoSubida(cuenta, pathname) {
  const tipo = tipoArchivo(pathname);
  if (!cuenta || !String(pathname).startsWith(carpeta(cuenta)) || String(pathname).includes("..") || !tipo) return null;
  return { allowedContentTypes: TIPOS_MIME[tipo], maximumSizeInBytes: MAX_BYTES[tipo], addRandomSuffix: true };
}

