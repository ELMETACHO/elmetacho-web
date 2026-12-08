// sitios.js — dominios públicos (spec MLABS-PRODUCTOS 2026-12-07 «DMático en dmatico.com»).
// ACADEMIA: elmetacho.com, solo productos (cursos, recursos, Ahorra, compras).
// DMATICO_PUBLICO: dónde vive la marca DMático (canónicas, textos legales, links).
// DMATICO_APP: dónde corre el inicio de sesión con Instagram, la sesión de la marca y la vuelta de Mercado Pago.
//   Sigue en mlabs.elmetacho.com hasta que Oscar registre la URL nueva en Meta y ponga DMATICO_URL=https://dmatico.com
//   en Vercel; así la migración no rompe el inicio de sesión ni los cobros.
const limpio = (u) => String(u).replace(/\/+$/, "");

export const VIEJO = "https://mlabs.elmetacho.com";
export const ACADEMIA = limpio(process.env.ACADEMIA_URL || "https://www.elmetacho.com");
export const DMATICO_PUBLICO = "https://dmatico.com";
export const DMATICO_APP = limpio(process.env.DMATICO_URL || VIEJO);
export const CORREO_MARCAS = "contacto@elmetacho.com";
export const CORREO_DMATICO = "hola@dmatico.com";
