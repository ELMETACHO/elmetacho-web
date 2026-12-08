// pdf-navegador.js — lee un PDF en el navegador y devuelve los ítems de texto por página ({str, x, y}).
// Nada se sube a ningún servidor.
export async function leerPdf(archivo) {
  const { extractTextItems } = await import("unpdf");
  const datos = new Uint8Array(await archivo.arrayBuffer());
  const { items } = await extractTextItems(datos);
  return items;
}
