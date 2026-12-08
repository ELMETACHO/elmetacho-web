// perfil-ejemplo.js — carga el perfil INVENTADO de docs/finanzas/perfil.ejemplo.json (una copia nueva en cada llamada).
import { readFileSync } from "node:fs";

export const perfilEjemplo = () =>
  JSON.parse(readFileSync(new URL("../../../../../docs/finanzas/perfil.ejemplo.json", import.meta.url), "utf8"));
