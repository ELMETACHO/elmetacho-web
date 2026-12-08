// archivos.js — imágenes y videos que las marcas suben para sus DMs (plan DMático entrega 2). Viven en Vercel Blob
// PRIVADO bajo dmatico/<cuenta>/; al enviar se firma una URL de lectura de 1 h para que Meta la descargue.
import { del, issueSignedToken, list, presignUrl } from "@vercel/blob";
import { carpeta } from "./subida.js";

export { carpeta };

export async function enlaceArchivo(pathname) {
  const validUntil = Date.now() + 3600e3;
  const token = await issueSignedToken({ pathname, operations: ["get"], validUntil });
  return (await presignUrl(token, { operation: "get", pathname, access: "private", validUntil })).presignedUrl;
}

// Borra todo lo de la cuenta (al desconectar). Devuelve cuántos archivos borró.
export async function borrarArchivos(cuenta) {
  let cursor, n = 0;
  do {
    const r = await list({ prefix: carpeta(cuenta), cursor });
    if (r.blobs.length) { await del(r.blobs.map((b) => b.url)); n += r.blobs.length; }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return n;
}
