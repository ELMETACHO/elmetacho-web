// acceso.js — la sesión de /finanzas. ÚNICO archivo de finanzas que importa algo del admin (sesión firmada y límite de intentos).
// La cookie es propia (finanzas_sesion, Path=/) y se firma con otra "sal": una cookie del admin no abre finanzas ni al revés.
import { claveCorrecta, firmarSesion, sesionValida, DIAS_SESION } from "../admin/lib/sesion.js";
import { MAX_INTENTOS, limpiarIntentos, registrarFallo } from "../admin/lib/intentos.js";

export const COOKIE_FINANZAS = "finanzas_sesion";
const sal = (clave) => (clave ? `finanzas:${clave}` : "");

export const sesionFinanzasValida = (valor, clave, ahoraMs) => sesionValida(valor, sal(clave), ahoraMs);

export const cookieFinanzas = (valor, seguro) =>
  `${COOKIE_FINANZAS}=${valor}; Path=/; HttpOnly;${seguro ? " Secure;" : ""} SameSite=Strict; Max-Age=${DIAS_SESION * 86400}`;

// Devuelve { status, cuerpo, cookie? }. La ruta de la API solo traduce esto a una respuesta HTTP.
export async function entrar({ almacen, ip, intento, clave, ahoraMs, seguro }) {
  // El intento se cuenta ANTES de mirar la clave y la decisión sale del contador que devuelve la suma (INCR es atómico
  // en Redis): así una ráfaga de peticiones en paralelo no se salta el límite. Acertar borra el contador.
  const intentos = await registrarFallo(almacen, ip);
  if (intentos > MAX_INTENTOS) return { status: 429, cuerpo: { error: "Demasiados intentos. Espera 15 minutos." } };
  if (!claveCorrecta(intento, clave)) return { status: 401, cuerpo: { error: "Clave incorrecta." } };
  await limpiarIntentos(almacen, ip);
  return { status: 200, cuerpo: { ok: true }, cookie: cookieFinanzas(firmarSesion(sal(clave), ahoraMs), seguro) };
}
