// sesion-servidor.js — ¿hay sesión de finanzas en esta petición? La usan el layout y cada página:
// en Next el layout y la página se generan en paralelo, así que solo el layout no basta para no enviar la página sin sesión.
import { cookies } from "next/headers";
import { COOKIE_FINANZAS, sesionFinanzasValida } from "./acceso.js";

export async function haySesion() {
  const valor = (await cookies()).get(COOKIE_FINANZAS)?.value;
  return sesionFinanzasValida(valor, process.env.ADMIN_CLAVE, Date.now());
}
