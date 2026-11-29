# Finanzas, rebanada 2: perfil, calendario de caja y panel: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que el dueño cargue un archivo de perfil con un clic y vea en `finanzas.elmetacho.com` un panel con sus cifras clave, una proyección de caja a 60 días con cobros que puede activar y mover, sus próximos pagos, la retención por mes y consejos con color.

**Architecture:** Un motor puro en `src/app/finanzas/lib/` (perfil, fechas, proyección, consejos y geometría de gráficos), probado con `node --test` y sin leer reloj ni red. El perfil (JSON en pesos) se valida, se normaliza a centavos y se guarda en IndexedDB junto a los movimientos. La interfaz son componentes de React con gráficos SVG propios (sin dependencias nuevas) que solo pintan lo que calcula el motor.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, IndexedDB, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-29-finanzas-panel-design.md` (amplía `2026-11-28-finanzas-design.md`)

## Global Constraints

- **El repo es público.** Ningún dato personal del dueño (saldos, montos, nombres de cobros, fechas de sus pagos) entra a un commit, un test ni este plan: los ejemplos son inventados. El perfil real vive en `docs/finanzas/perfil.local.json`, ignorado por git (`*.local.json`).
- Se habla de tú al dueño, colombiano, nunca de vos.
- Dinero en **centavos enteros** dentro del código; el JSON del perfil usa pesos enteros. USD se convierte a COP con `tasaUsd` del perfil (centavos de dólar × `tasaUsd` = centavos de peso).
- El motor de `lib/` es JavaScript puro: **nunca** llama a `Date.now()` ni a `new Date()` sin argumentos; «hoy» llega como parámetro `AAAA-MM-DD`.
- **Sin dependencias nuevas.** Gráficos en SVG propio.
- Todo `/finanzas` sigue exigiendo sesión y cada página llama a `haySesion()` (`src/app/finanzas/sesion-servidor.js`).
- Ningún dato financiero llega al servidor: el perfil y los extractos se leen en el navegador y se guardan en IndexedDB.
- Rama `feat/finanzas-panel` desde `main`; commits pequeños en español; el dueño aprueba el merge (merge = publicación). Se puede hacer push de la rama y abrir el PR; el merge lo aprueba él.
- Pruebas primero con `node --test`; antes de dar algo por listo: `npm run lint` (sin errores nuevos respecto de `main`) y `npm run build` sin errores.
- Los comandos se corren desde `C:\Users\delga\Documents\elmetacho-web-finanzas` (worktree de este repo).

## Review Focus

Entradas que la spec implica pero ninguna tarea nombra, de la más probable a la menos:

1. **Un perfil roto, enorme o con valores raros** (JSON inválido, más de 1 MB, fechas imposibles, ids repetidos, números negativos donde no toca): no debe guardarse ni romper la pantalla; debe listar los errores con su ruta. Pruebas: `perfil.test.js`, `perfil-archivo.test.js` (Tareas 2).
2. **Texto con HTML o código dentro del perfil** (un nombre como `<img onerror=…>`): se muestra como texto. Prueba: `perfil-archivo.test.js` (Tarea 2); React escapa en la interfaz (verificación manual de la Tarea 7).
3. **Calendario con bordes:** día 31 en un mes corto, 29 de febrero, cruce de año, una obligación el mismo día de hoy, pagos bimestrales. Pruebas: `proyeccion.test.js` (Tarea 3).
4. **Perfil desactualizado:** un perfil de hace semanas da cifras viejas. El panel muestra «Perfil del {fecha}» y avisa si tiene más de 7 días (verificación manual de la Tarea 8).
5. **Estados vacíos:** sin perfil, sin extractos, sin cobros, sin cobros con fecha. Pruebas: `consejos.test.js` (Tarea 4) y verificación manual de las Tareas 6 a 8.

---

### Task 1: Fechas, formatos de dinero, perfil de ejemplo y `.gitignore`

**Files:**
- Create: `src/app/finanzas/lib/fechas.js`, `src/app/finanzas/lib/fechas.test.js`
- Create: `src/app/finanzas/lib/dinero-formato.test.js`
- Modify: `src/app/finanzas/lib/dinero.js` (agregar dos funciones al final)
- Create: `docs/finanzas/perfil.ejemplo.json`
- Create: `src/app/finanzas/lib/pruebas/perfil-ejemplo.js`
- Modify: `.gitignore`

**Interfaces:**
- Produces: `esFechaISO(s)`, `diasEntre(a, b)`, `sumarDias(s, n)`, `ultimoDiaDelMes(anio, mes)`, `fechaDeMes(anio, mes, dia)`, `fechaCorta(s)`, `nombreMes("AAAA-MM")` en `fechas.js`; `formatoMillones(centavos)` y `formatoUSD(centavosUSD)` en `dinero.js`; `perfilEjemplo()` (copia nueva del JSON de ejemplo) en `pruebas/perfil-ejemplo.js`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`src/app/finanzas/lib/fechas.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { esFechaISO, diasEntre, sumarDias, fechaDeMes, fechaCorta, nombreMes } from "./fechas.js";

test("esFechaISO acepta fechas reales y rechaza imposibles o mal escritas", () => {
  assert.equal(esFechaISO("2026-12-31"), true);
  assert.equal(esFechaISO("2028-02-29"), true);
  assert.equal(esFechaISO("2026-02-29"), false);
  assert.equal(esFechaISO("2026-13-01"), false);
  assert.equal(esFechaISO("2026-1-5"), false);
  assert.equal(esFechaISO(null), false);
  assert.equal(esFechaISO(20261231), false);
});
test("sumarDias y diasEntre cruzan meses, años y el 29 de febrero", () => {
  assert.equal(sumarDias("2026-11-28", 60), "2027-01-27");
  assert.equal(sumarDias("2028-02-28", 1), "2028-02-29");
  assert.equal(sumarDias("2026-01-01", -1), "2025-12-31");
  assert.equal(diasEntre("2026-11-28", "2027-01-27"), 60);
  assert.equal(diasEntre("2026-12-05", "2026-12-01"), -4);
});
test("fechaDeMes recorta al último día del mes", () => {
  assert.equal(fechaDeMes(2026, 4, 31), "2026-04-30");
  assert.equal(fechaDeMes(2026, 2, 30), "2026-02-28");
  assert.equal(fechaDeMes(2028, 2, 30), "2028-02-29");
  assert.equal(fechaDeMes(2026, 12, 5), "2026-12-05");
});
test("fechaCorta y nombreMes hablan español", () => {
  assert.equal(fechaCorta("2026-12-05"), "5 dic");
  assert.equal(nombreMes("2026-08"), "agosto");
});
```

`src/app/finanzas/lib/dinero-formato.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatoMillones, formatoUSD } from "./dinero.js";

test("formatoMillones abrevia desde un millón y no por debajo", () => {
  assert.equal(formatoMillones(123000000), "$1,23 M");
  assert.equal(formatoMillones(7540000000), "$75,4 M");
  assert.equal(formatoMillones(-470000000), "-$4,70 M");
  assert.equal(formatoMillones(37500000), "$375.000");
  assert.equal(formatoMillones(NaN), "—");
});
test("formatoUSD muestra dólares con dos decimales", () => {
  assert.equal(formatoUSD(123456), "US$ 1.234,56");
  assert.equal(formatoUSD(-12345), "-US$ 123,45");
  assert.equal(formatoUSD(undefined), "—");
});
```

- [ ] **Step 2: Verlas fallar**

Run: `node --test src/app/finanzas/lib/fechas.test.js src/app/finanzas/lib/dinero-formato.test.js`
Expected: FAIL con `Cannot find module './fechas.js'` y con que `formatoMillones` no está exportado.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/fechas.js`:

```js
// fechas.js — fechas como texto AAAA-MM-DD. Todo en UTC y sin leer el reloj: «hoy» siempre llega de afuera.
const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const MESES_LARGOS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

export function esFechaISO(s) {
  const m = ISO.exec(String(s ?? ""));
  if (!m) return false;
  const [y, mes, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const f = new Date(Date.UTC(y, mes - 1, d));
  return f.getUTCFullYear() === y && f.getUTCMonth() === mes - 1 && f.getUTCDate() === d;
}

const ms = (s) => { const m = ISO.exec(s); return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])); };

export const diasEntre = (a, b) => Math.round((ms(b) - ms(a)) / 864e5);
export const sumarDias = (s, n) => new Date(ms(s) + n * 864e5).toISOString().slice(0, 10);
export const ultimoDiaDelMes = (anio, mes) => new Date(Date.UTC(anio, mes, 0)).getUTCDate();   // mes 1-12

// El día `dia` del mes; si el mes no lo tiene (31 de abril, 30 de febrero) cae en el último día.
export function fechaDeMes(anio, mes, dia) {
  const d = Math.min(dia, ultimoDiaDelMes(anio, mes));
  return `${anio}-${String(mes).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export const fechaCorta = (s) => { const m = ISO.exec(s); return `${Number(m[3])} ${MESES[Number(m[2]) - 1]}`; };
export const nombreMes = (aaaamm) => MESES_LARGOS[Number(aaaamm.slice(5, 7)) - 1];
```

Agrega al **final** de `src/app/finanzas/lib/dinero.js`:

```js
// Cifras grandes del panel: «$1,23 M»; por debajo de un millón, pesos completos.
export function formatoMillones(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  const m = centavos / 1e8;
  if (Math.abs(m) < 1) return formatoCOP(centavos);
  return `${m < 0 ? "-" : ""}$${Math.abs(m).toFixed(Math.abs(m) >= 10 ? 1 : 2).replace(".", ",")} M`;
}

// Saldos en dólares (centavos de dólar): «US$ 1.234,56».
export function formatoUSD(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  return `${centavos < 0 ? "-" : ""}US$ ${(Math.abs(centavos) / 100).toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
```

- [ ] **Step 4: Verlas pasar**

Run: `node --test src/app/finanzas/lib/fechas.test.js src/app/finanzas/lib/dinero-formato.test.js src/app/finanzas/lib/dinero.test.js`
Expected: PASS (4 de fechas, 2 de formatos y las 4 de dinero que ya existían).

- [ ] **Step 5: Perfil de ejemplo (inventado) y su cargador**

`docs/finanzas/perfil.ejemplo.json` (todos los datos son inventados):

```json
{
  "version": 1,
  "fecha": "2026-11-28",
  "tasaUsd": 4000,
  "cuentas": [
    {
      "id": "ahorros",
      "nombre": "Cuenta de ahorros",
      "tipo": "liquida",
      "moneda": "COP",
      "saldo": 500000
    },
    {
      "id": "dolares",
      "nombre": "Cuenta en dólares",
      "tipo": "liquida",
      "moneda": "USD",
      "saldo": 100
    },
    {
      "id": "empresa",
      "nombre": "Cuenta empresarial",
      "tipo": "empresa",
      "moneda": "COP",
      "saldo": 1000000
    }
  ],
  "tarjetas": [
    {
      "id": "tarjeta1",
      "nombre": "Tarjeta uno",
      "diaPago": 5,
      "deudaCOP": 800000,
      "deudaUSD": 20,
      "gastoMensualCOP": 600000
    }
  ],
  "obligaciones": [
    {
      "id": "alquiler",
      "nombre": "Alquiler",
      "monto": 1000000,
      "moneda": "COP",
      "dia": 1,
      "cadaMeses": 1
    },
    {
      "id": "agua",
      "nombre": "Agua",
      "monto": 150000,
      "moneda": "COP",
      "dia": 15,
      "cadaMeses": 2
    }
  ],
  "cobros": [
    {
      "id": "cobro1",
      "nombre": "Pago de una plataforma",
      "monto": 500,
      "moneda": "USD",
      "fecha": "2026-12-21",
      "fechaMin": "2026-12-20",
      "fechaMax": "2026-12-25",
      "montoMin": 400,
      "estado": "esperado",
      "nota": "Ciclo mensual; paga entre el 20 y el 25"
    },
    {
      "id": "cobro2",
      "nombre": "Préstamo a un familiar",
      "monto": 1000000,
      "moneda": "COP",
      "fecha": null,
      "estado": "esperado"
    }
  ]
}
```

`src/app/finanzas/lib/pruebas/perfil-ejemplo.js`:

```js
// perfil-ejemplo.js — carga el perfil INVENTADO de docs/finanzas/perfil.ejemplo.json (una copia nueva en cada llamada).
import { readFileSync } from "node:fs";

export const perfilEjemplo = () =>
  JSON.parse(readFileSync(new URL("../../../../../docs/finanzas/perfil.ejemplo.json", import.meta.url), "utf8"));
```

- [ ] **Step 6: Que el perfil real nunca entre a git**

Agrega al final de `.gitignore`:

```
# finanzas: los perfiles reales (con datos personales) nunca se commitean
*.local.json
```

- [ ] **Step 7: Verificar y commitear**

Run: `node --test "src/**/*.test.js"` → todo en verde. Run: `npx eslint src/app/finanzas` → sin errores.
Run: `git check-ignore -v docs/finanzas/perfil.local.json` → debe mostrar la regla `*.local.json`.

```bash
git add src/app/finanzas/lib docs/finanzas/perfil.ejemplo.json .gitignore
git commit -m "finanzas: fechas, formatos de dinero, perfil de ejemplo y .gitignore para perfiles reales"
```

---

### Task 2: Validación del perfil y lector de archivo

**Files:**
- Create: `src/app/finanzas/lib/perfil.js`, `src/app/finanzas/lib/perfil-archivo.js`
- Test: `src/app/finanzas/lib/perfil.test.js`, `src/app/finanzas/lib/perfil-archivo.test.js`

**Interfaces:**
- Consumes: `esFechaISO` (Tarea 1); `perfilEjemplo()` (Tarea 1).
- Produces: `validarPerfil(crudo): {ok, errores: string[], perfil?}` y `MAX_BYTES_PERFIL` en `perfil.js`; `leerTextoPerfil(texto): {ok, errores, perfil?, crudo?}` en `perfil-archivo.js`. El `perfil` normalizado es `{version, fecha, tasaUsd, cuentas: [{id, nombre, tipo, moneda, saldo}], tarjetas: [{id, nombre, diaPago, deudaCOP, deudaUSD, gastoMensualCOP | null}], obligaciones: [{id, nombre, monto, moneda, dia, cadaMeses, mesInicio | null}], cobros: [{id, nombre, monto, moneda, fecha | null, fechaMin | null, fechaMax | null, montoMin | null, estado, nota}]}` con todos los montos en centavos de su moneda.

- [ ] **Step 1: Escribir las pruebas que fallan**

`src/app/finanzas/lib/perfil.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";

const con = (cambio) => { const p = perfilEjemplo(); cambio(p); return validarPerfil(p); };

test("el perfil de ejemplo es válido y queda en centavos", () => {
  const r = validarPerfil(perfilEjemplo());
  assert.equal(r.ok, true);
  assert.deepEqual(r.errores, []);
  assert.equal(r.perfil.cuentas[0].saldo, 50000000);
  assert.equal(r.perfil.cuentas[1].saldo, 10000);            // 100 USD = 10.000 centavos de dólar
  assert.equal(r.perfil.cobros[0].montoMin, 40000);
  assert.equal(r.perfil.cobros[1].fecha, null);
  assert.equal(r.perfil.obligaciones[1].cadaMeses, 2);
  assert.equal(r.perfil.tarjetas[0].gastoMensualCOP, 60000000);
});
test("no es un objeto: un solo error claro", () => {
  for (const malo of [null, [], "texto", 5, undefined]) {
    const r = validarPerfil(malo);
    assert.equal(r.ok, false);
    assert.equal(r.errores.length, 1);
  }
});
test("version, fecha y tasa del dólar son obligatorias", () => {
  const r = con((p) => { p.version = 2; p.fecha = "2026-02-30"; p.tasaUsd = 0; });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /version: debe ser 1/);
  assert.match(r.errores.join("\n"), /fecha: debe ser una fecha/);
  assert.match(r.errores.join("\n"), /tasaUsd/);
});
test("cada error lleva la ruta del campo", () => {
  const r = con((p) => { p.cuentas[0].tipo = "otra"; p.obligaciones[0].dia = 32; p.cobros[0].moneda = "EUR"; });
  assert.match(r.errores.join("\n"), /cuentas\[0\]\.tipo/);
  assert.match(r.errores.join("\n"), /obligaciones\[0\]\.dia/);
  assert.match(r.errores.join("\n"), /cobros\[0\]\.moneda/);
});
test("ids repetidos dentro de una lista se rechazan", () => {
  const r = con((p) => { p.cuentas[1].id = "ahorros"; });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /cuentas\[1\]\.id: «ahorros» está repetido/);
});
test("montos: las obligaciones y cobros deben ser positivos; el saldo líquido puede ser negativo", () => {
  const mal = con((p) => { p.obligaciones[0].monto = -5; p.cobros[1].monto = 0; });
  assert.match(mal.errores.join("\n"), /obligaciones\[0\]\.monto/);
  assert.match(mal.errores.join("\n"), /cobros\[1\]\.monto/);
  const sobregiro = con((p) => { p.cuentas[0].saldo = -200000; });
  assert.equal(sobregiro.ok, true);
});
test("cobros: fechas imposibles, rango incoherente y monto mínimo mayor que el esperado", () => {
  const r = con((p) => { p.cobros[0].fecha = "2026-12-32"; p.cobros[0].fechaMin = "2026-12-26"; p.cobros[0].fechaMax = "2026-12-25"; p.cobros[0].montoMin = 900; });
  assert.match(r.errores.join("\n"), /cobros\[0\]\.fecha/);
  assert.match(r.errores.join("\n"), /fechaMin: no puede ser posterior a fechaMax/);
  assert.match(r.errores.join("\n"), /montoMin/);
});
test("cobros: la fecha debe caer dentro de su rango", () => {
  const r = con((p) => { p.cobros[0].fecha = "2026-12-30"; });
  assert.match(r.errores.join("\n"), /cobros\[0\]\.fecha: no puede ser posterior a fechaMax/);
});
test("estado inválido se rechaza y el estado ausente es 'esperado'", () => {
  assert.equal(con((p) => { p.cobros[0].estado = "pagado"; }).ok, false);
  const r = con((p) => { delete p.cobros[1].estado; });
  assert.equal(r.perfil.cobros[1].estado, "esperado");
});
test("cadaMeses solo puede ser 1 o 2 y mesInicio de 1 a 12", () => {
  assert.equal(con((p) => { p.obligaciones[1].cadaMeses = 3; }).ok, false);
  assert.equal(con((p) => { p.obligaciones[1].mesInicio = 13; }).ok, false);
  assert.equal(con((p) => { p.obligaciones[1].mesInicio = 12; }).ok, true);
});
test("las listas ausentes se toman vacías y una lista que no es lista se rechaza", () => {
  const r = con((p) => { delete p.tarjetas; delete p.cobros; });
  assert.equal(r.ok, true);
  assert.deepEqual(r.perfil.tarjetas, []);
  assert.equal(con((p) => { p.cuentas = {}; }).ok, false);
});
test("un texto de nombre vacío o larguísimo se rechaza y un campo extra se ignora", () => {
  assert.equal(con((p) => { p.cuentas[0].nombre = ""; }).ok, false);
  assert.equal(con((p) => { p.cuentas[0].nombre = "x".repeat(81); }).ok, false);
  const r = con((p) => { p.campoRaro = { malo: true }; p.cuentas[0].extra = "<script>"; });
  assert.equal(r.ok, true);
  assert.equal(r.perfil.campoRaro, undefined);
  assert.equal(r.perfil.cuentas[0].extra, undefined);
});
```

`src/app/finanzas/lib/perfil-archivo.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leerTextoPerfil } from "./perfil-archivo.js";

const EJEMPLO = readFileSync(new URL("../../../../docs/finanzas/perfil.ejemplo.json", import.meta.url), "utf8");

test("un archivo de perfil válido devuelve el perfil normalizado y el crudo en pesos", () => {
  const r = leerTextoPerfil(EJEMPLO);
  assert.equal(r.ok, true);
  assert.equal(r.perfil.cuentas[0].saldo, 50000000);
  assert.equal(r.crudo.cuentas[0].saldo, 500000);
});
test("un JSON roto o que no es un perfil da errores claros y no guarda nada", () => {
  assert.deepEqual(leerTextoPerfil("{no es json").errores, ["El archivo no es un JSON válido."]);
  assert.equal(leerTextoPerfil("[1,2]").ok, false);
  assert.equal(leerTextoPerfil("{}").ok, false);
  assert.equal(leerTextoPerfil(undefined).ok, false);
});
test("más de 1 MB se rechaza sin intentar leerlo", () => {
  const grande = JSON.stringify({ version: 1, relleno: "x".repeat(1024 * 1024 + 10) });
  assert.match(leerTextoPerfil(grande).errores[0], /pesa más de 1 MB/);
});
test("código dentro del archivo es solo texto: no se ejecuta ni se conserva", () => {
  const p = JSON.parse(EJEMPLO);
  p.cuentas[0].nombre = "<img src=x onerror=alert(1)>";
  p.cuentas[0].__proto__ = { admin: true };
  const r = leerTextoPerfil(JSON.stringify(p));
  assert.equal(r.ok, true);
  assert.equal(r.perfil.cuentas[0].nombre, "<img src=x onerror=alert(1)>");   // se muestra como texto; React lo escapa
  assert.equal({}.admin, undefined);
});
```

- [ ] **Step 2: Verlas fallar**

Run: `node --test src/app/finanzas/lib/perfil.test.js src/app/finanzas/lib/perfil-archivo.test.js`
Expected: FAIL con `Cannot find module './perfil.js'`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/perfil.js`:

```js
// perfil.js — valida el archivo de perfil (JSON en pesos) y lo normaliza a centavos enteros.
// Un perfil inválido no se guarda: se devuelven todos los errores, cada uno con la ruta del campo.
import { esFechaISO } from "./fechas.js";

export const MAX_BYTES_PERFIL = 1024 * 1024;
const TIPOS_CUENTA = ["liquida", "empresa", "inversion"];
const MONEDAS = ["COP", "USD"];
const ESTADOS = ["esperado", "confirmado", "cobrado"];

const esNum = (n) => typeof n === "number" && Number.isFinite(n);
const esEntero = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
const esTexto = (t, max) => typeof t === "string" && t.trim() !== "" && t.length <= max;
const centavos = (n) => Math.round(n * 100);

export function validarPerfil(crudo) {
  const errores = [];
  const err = (ruta, msg) => errores.push(`${ruta}: ${msg}`);
  if (!crudo || typeof crudo !== "object" || Array.isArray(crudo)) {
    return { ok: false, errores: ["El archivo no es un perfil (se esperaba un objeto JSON)."] };
  }
  if (crudo.version !== 1) err("version", "debe ser 1");
  if (!esFechaISO(crudo.fecha)) err("fecha", "debe ser una fecha AAAA-MM-DD válida");
  if (!esNum(crudo.tasaUsd) || crudo.tasaUsd <= 0) err("tasaUsd", "debe ser un número mayor que 0");

  // Recorre una lista, valida cada elemento con `f` y exige ids únicos.
  const lista = (nombre, f) => {
    const l = crudo[nombre];
    if (l === undefined) return [];
    if (!Array.isArray(l)) { err(nombre, "debe ser una lista"); return []; }
    const ids = new Set();
    const salida = [];
    l.forEach((x, i) => {
      const r = `${nombre}[${i}]`;
      if (!x || typeof x !== "object" || Array.isArray(x)) return err(r, "debe ser un objeto");
      if (!esTexto(x.id, 60)) return err(`${r}.id`, "debe ser un texto de 1 a 60 caracteres");
      if (ids.has(x.id)) return err(`${r}.id`, `«${x.id}» está repetido`);
      ids.add(x.id);
      if (!esTexto(x.nombre, 80)) return err(`${r}.nombre`, "debe ser un texto de 1 a 80 caracteres");
      const antes = errores.length;
      const item = f(x, r);
      if (errores.length === antes) salida.push(item);
    });
    return salida;
  };

  const moneda = (x, r) => { if (!MONEDAS.includes(x.moneda)) err(`${r}.moneda`, "debe ser COP o USD"); };
  const opcionalNoNegativo = (x, campo, r) => {
    if (x[campo] === undefined || x[campo] === null) return null;
    if (!esNum(x[campo]) || x[campo] < 0) { err(`${r}.${campo}`, "debe ser un número de 0 o más"); return null; }
    return centavos(x[campo]);
  };

  const cuentas = lista("cuentas", (x, r) => {
    if (!TIPOS_CUENTA.includes(x.tipo)) err(`${r}.tipo`, "debe ser liquida, empresa o inversion");
    moneda(x, r);
    if (!esNum(x.saldo)) err(`${r}.saldo`, "debe ser un número");
    return { id: x.id, nombre: x.nombre, tipo: x.tipo, moneda: x.moneda, saldo: centavos(x.saldo) };
  });

  const tarjetas = lista("tarjetas", (x, r) => {
    if (!esEntero(x.diaPago, 1, 31)) err(`${r}.diaPago`, "debe ser un entero de 1 a 31");
    return {
      id: x.id, nombre: x.nombre, diaPago: x.diaPago,
      deudaCOP: opcionalNoNegativo(x, "deudaCOP", r) ?? 0,
      deudaUSD: opcionalNoNegativo(x, "deudaUSD", r) ?? 0,
      gastoMensualCOP: opcionalNoNegativo(x, "gastoMensualCOP", r),
    };
  });

  const obligaciones = lista("obligaciones", (x, r) => {
    moneda(x, r);
    if (!esNum(x.monto) || x.monto <= 0) err(`${r}.monto`, "debe ser un número mayor que 0");
    if (!esEntero(x.dia, 1, 31)) err(`${r}.dia`, "debe ser un entero de 1 a 31");
    const cada = x.cadaMeses ?? 1;
    if (cada !== 1 && cada !== 2) err(`${r}.cadaMeses`, "debe ser 1 o 2");
    if (x.mesInicio !== undefined && x.mesInicio !== null && !esEntero(x.mesInicio, 1, 12)) err(`${r}.mesInicio`, "debe ser un entero de 1 a 12");
    return { id: x.id, nombre: x.nombre, monto: centavos(x.monto), moneda: x.moneda, dia: x.dia, cadaMeses: cada, mesInicio: x.mesInicio ?? null };
  });

  const cobros = lista("cobros", (x, r) => {
    moneda(x, r);
    if (!esNum(x.monto) || x.monto <= 0) err(`${r}.monto`, "debe ser un número mayor que 0");
    const fecha = x.fecha ?? null;
    if (fecha !== null && !esFechaISO(fecha)) err(`${r}.fecha`, "debe ser AAAA-MM-DD válida o null");
    const fMin = x.fechaMin ?? null, fMax = x.fechaMax ?? null;
    if (fMin !== null && !esFechaISO(fMin)) err(`${r}.fechaMin`, "debe ser AAAA-MM-DD válida");
    if (fMax !== null && !esFechaISO(fMax)) err(`${r}.fechaMax`, "debe ser AAAA-MM-DD válida");
    if (fMin && fMax && esFechaISO(fMin) && esFechaISO(fMax) && fMin > fMax) err(`${r}.fechaMin`, "no puede ser posterior a fechaMax");
    if (fecha && fMin && esFechaISO(fecha) && esFechaISO(fMin) && fecha < fMin) err(`${r}.fecha`, "no puede ser anterior a fechaMin");
    if (fecha && fMax && esFechaISO(fecha) && esFechaISO(fMax) && fecha > fMax) err(`${r}.fecha`, "no puede ser posterior a fechaMax");
    const montoMin = x.montoMin ?? null;
    if (montoMin !== null && (!esNum(montoMin) || montoMin <= 0 || (esNum(x.monto) && montoMin > x.monto))) err(`${r}.montoMin`, "debe ser mayor que 0 y no mayor que monto");
    const estado = x.estado ?? "esperado";
    if (!ESTADOS.includes(estado)) err(`${r}.estado`, "debe ser esperado, confirmado o cobrado");
    if (x.nota !== undefined && (typeof x.nota !== "string" || x.nota.length > 200)) err(`${r}.nota`, "debe ser un texto de hasta 200 caracteres");
    return {
      id: x.id, nombre: x.nombre, monto: centavos(x.monto), moneda: x.moneda, fecha,
      fechaMin: fMin, fechaMax: fMax, montoMin: montoMin === null ? null : centavos(montoMin),
      estado, nota: typeof x.nota === "string" ? x.nota : "",
    };
  });

  if (errores.length) return { ok: false, errores };
  return { ok: true, errores: [], perfil: { version: 1, fecha: crudo.fecha, tasaUsd: crudo.tasaUsd, cuentas, tarjetas, obligaciones, cobros } };
}
```

`src/app/finanzas/lib/perfil-archivo.js`:

```js
// perfil-archivo.js — del texto de un archivo a un perfil validado. Solo JSON.parse y validación: nunca se ejecuta nada del archivo.
import { MAX_BYTES_PERFIL, validarPerfil } from "./perfil.js";

// Devuelve { ok, errores, perfil?, crudo? }: `perfil` normalizado a centavos para calcular y `crudo` (en pesos) para guardar y descargar.
export function leerTextoPerfil(texto) {
  if (typeof texto !== "string") return { ok: false, errores: ["No pude leer el archivo."] };
  if (new TextEncoder().encode(texto).length > MAX_BYTES_PERFIL) return { ok: false, errores: ["El archivo pesa más de 1 MB: no parece un perfil."] };
  let crudo;
  try { crudo = JSON.parse(texto); } catch { return { ok: false, errores: ["El archivo no es un JSON válido."] }; }
  const r = validarPerfil(crudo);
  return r.ok ? { ok: true, errores: [], perfil: r.perfil, crudo } : r;
}
```

- [ ] **Step 4: Verlas pasar**

Run: `node --test src/app/finanzas/lib/perfil.test.js src/app/finanzas/lib/perfil-archivo.test.js`
Expected: PASS (12 de perfil y 4 de archivo), incluidas las que rechazan un JSON roto, más de 1 MB, fechas imposibles, ids repetidos y un nombre con HTML que se conserva como texto.

- [ ] **Step 5: Commit**

```bash
git add src/app/finanzas/lib/perfil.js src/app/finanzas/lib/perfil.test.js src/app/finanzas/lib/perfil-archivo.js src/app/finanzas/lib/perfil-archivo.test.js
git commit -m "finanzas: validación del perfil (centavos, rutas de error, 1 MB) y lector de archivo"
```

---

### Task 3: Motor de proyección

**Files:**
- Create: `src/app/finanzas/lib/proyeccion.js`
- Test: `src/app/finanzas/lib/proyeccion.test.js`

**Interfaces:**
- Consumes: el perfil normalizado (Tarea 2) y `fechaDeMes`, `sumarDias` (Tarea 1).
- Produces: `saldoLiquido(perfil)`, `kpis(perfil): {liquido, tarjetas, porCobrar}` (centavos de COP), `proyectar(perfil, hoy, opciones): {saldoInicial, dias: [{fecha, saldo, eventos}], eventos, peorDia: {fecha, saldo, eventos, indice}, diasEnRojo, primerDiaRojo | null, sinFecha, vencidos, sinEstimar}` y `proximosPagos(proy, dias = 30)`. `opciones`: `{dias = 60, cobros: {[id]: {activo?, fecha?}}, prudente?}`. Un evento es `{fecha, tipo: "salida" | "entrada", fuente: "obligacion" | "tarjeta" | "cobro", id, nombre, monto}`.

Reglas que fija esta tarea: el saldo inicial son las cuentas `liquida` (la empresa y las inversiones no cuentan); un cobro sin fecha va a `sinFecha`, uno con fecha pasada a `vencidos` y uno `cobrado` se ignora; la tarjeta paga su deuda actual (COP más USD convertidos) la primera vez y, si no hay `gastoMensualCOP`, las siguientes no se proyectan y la tarjeta queda en `sinEstimar`; una obligación bimestral sin `mesInicio` cae la primera vez que toque y luego una de cada dos.

- [ ] **Step 1: Escribir la prueba que falla**

`src/app/finanzas/lib/proyeccion.test.js` (los saldos esperados están calculados a mano con el perfil de ejemplo):

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";
import { proyectar, kpis, saldoLiquido, proximosPagos } from "./proyeccion.js";

const HOY = "2026-11-28";
const P = (cambio) => { const c = perfilEjemplo(); if (cambio) cambio(c); const r = validarPerfil(c); assert.equal(r.ok, true, r.errores?.join("\n")); return r.perfil; };
const pesos = (centavos) => centavos / 100;

test("el saldo líquido suma las cuentas líquidas (USD convertidos) y deja fuera la empresa", () => {
  assert.equal(pesos(saldoLiquido(P())), 900000);                // 500.000 + 100 USD × 4.000
});
test("las cuatro cifras: líquido, tarjetas por pagar y por cobrar", () => {
  const k = kpis(P());
  assert.equal(pesos(k.liquido), 900000);
  assert.equal(pesos(k.tarjetas), 880000);                        // 800.000 + 20 USD × 4.000
  assert.equal(pesos(k.porCobrar), 3000000);                      // 500 USD × 4.000 + 1.000.000
});
test("proyección completa del perfil de ejemplo, calculada a mano", () => {
  const p = proyectar(P(), HOY);
  assert.equal(p.dias.length, 61);
  assert.equal(p.dias[0].fecha, HOY);
  assert.equal(p.dias[60].fecha, "2027-01-27");
  const saldo = (f) => pesos(p.dias.find((d) => d.fecha === f).saldo);
  assert.equal(saldo("2026-11-30"), 900000);
  assert.equal(saldo("2026-12-01"), -100000);                     // alquiler
  assert.equal(saldo("2026-12-05"), -980000);                     // tarjeta: 800.000 + 20 USD
  assert.equal(saldo("2026-12-15"), -1130000);                    // agua (bimestral, primera vez)
  assert.equal(saldo("2026-12-21"), 870000);                      // cobro de 500 USD
  assert.equal(saldo("2027-01-01"), -130000);                     // alquiler
  assert.equal(saldo("2027-01-05"), -730000);                     // tarjeta: gasto mensual estimado
  assert.equal(p.peorDia.fecha, "2026-12-15");                    // el primer día con el saldo más bajo
  assert.equal(pesos(p.peorDia.saldo), -1130000);
  assert.equal(p.diasEnRojo, 47);
  assert.equal(p.primerDiaRojo, "2026-12-01");
  assert.deepEqual(p.sinFecha.map((c) => c.id), ["cobro2"]);
});
test("el agua bimestral cae una sola vez en 60 días, y con mesInicio cae en los meses que toca", () => {
  const sola = proyectar(P(), HOY).eventos.filter((e) => e.id === "agua");
  assert.deepEqual(sola.map((e) => e.fecha), ["2026-12-15"]);
  const impares = proyectar(P((p) => { p.obligaciones[1].mesInicio = 1; }), HOY).eventos.filter((e) => e.id === "agua");
  assert.deepEqual(impares.map((e) => e.fecha), ["2027-01-15"]);
});
test("día 31 en un mes corto cae en el último día", () => {
  const p = proyectar(P((x) => { x.obligaciones.push({ id: "luz", nombre: "Luz", monto: 100000, moneda: "COP", dia: 31, cadaMeses: 1 }); }), "2026-01-30", { dias: 40 });
  assert.deepEqual(p.eventos.filter((e) => e.id === "luz").map((e) => e.fecha), ["2026-01-31", "2026-02-28"]);
});
test("la tarjeta sin gasto mensual estimado no se inventa: queda en sinEstimar", () => {
  const p = proyectar(P((x) => { delete x.tarjetas[0].gastoMensualCOP; }), HOY);
  assert.equal(p.eventos.filter((e) => e.fuente === "tarjeta").length, 1);
  assert.deepEqual(p.sinEstimar, ["Tarjeta uno"]);
});
test("varios eventos el mismo día se suman en el cierre", () => {
  const p = proyectar(P((x) => { x.obligaciones.push({ id: "otro", nombre: "Otro", monto: 50000, moneda: "COP", dia: 1, cadaMeses: 1 }); }), HOY);
  assert.equal(pesos(p.dias.find((d) => d.fecha === "2026-12-01").saldo), -150000);
});
test("un cobro desactivado no entra, y mover su fecha mueve el saldo", () => {
  const sin = proyectar(P(), HOY, { cobros: { cobro1: { activo: false } } });
  assert.equal(pesos(sin.dias.find((d) => d.fecha === "2026-12-21").saldo), -1130000);
  const tarde = proyectar(P(), HOY, { cobros: { cobro1: { fecha: "2026-12-25" } } });
  assert.equal(pesos(tarde.dias.find((d) => d.fecha === "2026-12-24").saldo), -1130000);
  assert.equal(pesos(tarde.dias.find((d) => d.fecha === "2026-12-25").saldo), 870000);
});
test("modo prudente usa el monto mínimo del cobro", () => {
  const p = proyectar(P(), HOY, { prudente: true });
  assert.equal(pesos(p.dias.find((d) => d.fecha === "2026-12-21").saldo), 470000);   // 400 USD × 4.000
});
test("un cobro con fecha pasada es vencido y no entra; los cobrados tampoco", () => {
  const v = proyectar(P((x) => { x.cobros[0].fecha = "2026-11-10"; delete x.cobros[0].fechaMin; delete x.cobros[0].fechaMax; }), HOY);
  assert.deepEqual(v.vencidos.map((c) => c.id), ["cobro1"]);
  assert.equal(v.eventos.filter((e) => e.tipo === "entrada").length, 0);
  const c = proyectar(P((x) => { x.cobros[0].estado = "cobrado"; }), HOY);
  assert.equal(c.eventos.filter((e) => e.tipo === "entrada").length, 0);
  assert.equal(c.vencidos.length, 0);
});
test("un cobro después del horizonte no entra", () => {
  const p = proyectar(P(), HOY, { dias: 10 });
  assert.equal(p.eventos.filter((e) => e.tipo === "entrada").length, 0);
  assert.equal(p.dias.length, 11);
});
test("sin días en rojo: primerDiaRojo es null", () => {
  const p = proyectar(P((x) => { x.cuentas[0].saldo = 9000000; }), HOY);
  assert.equal(p.diasEnRojo, 0);
  assert.equal(p.primerDiaRojo, null);
  assert.ok(p.peorDia.saldo > 0);
});
test("una obligación el mismo día de hoy cuenta hoy; cruza año bisiesto sin errores", () => {
  const p = proyectar(P((x) => { x.obligaciones[0].dia = 28; }), "2028-02-28", { dias: 3 });
  assert.equal(p.dias[0].eventos.length, 1);
  assert.deepEqual(p.dias.map((d) => d.fecha), ["2028-02-28", "2028-02-29", "2028-03-01", "2028-03-02"]);
});
test("próximos pagos: solo salidas dentro de la ventana, en orden", () => {
  const pp = proximosPagos(proyectar(P(), HOY), 30);
  assert.deepEqual(pp.map((e) => e.id), ["alquiler", "tarjeta1", "agua"]);
});
```

- [ ] **Step 2: Verla fallar**

Run: `node --test src/app/finanzas/lib/proyeccion.test.js`
Expected: FAIL con `Cannot find module './proyeccion.js'`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/proyeccion.js`:

```js
// proyeccion.js — saldo líquido día a día a partir del perfil (ya normalizado a centavos por perfil.js).
// Puro: «hoy» llega de afuera y nada se lee del reloj ni de la red.
import { fechaDeMes, sumarDias } from "./fechas.js";

const aCOP = (monto, moneda, tasa) => (moneda === "USD" ? monto * tasa : monto);

export function saldoLiquido(perfil) {
  return perfil.cuentas.filter((c) => c.tipo === "liquida").reduce((s, c) => s + aCOP(c.saldo, c.moneda, perfil.tasaUsd), 0);
}

export function kpis(perfil) {
  const t = perfil.tasaUsd;
  return {
    liquido: saldoLiquido(perfil),
    tarjetas: perfil.tarjetas.reduce((s, x) => s + x.deudaCOP + x.deudaUSD * t, 0),
    porCobrar: perfil.cobros.filter((c) => c.estado !== "cobrado").reduce((s, c) => s + aCOP(c.monto, c.moneda, t), 0),
  };
}

// Fechas del día `dia` de cada mes entre hoy y fin (inclusive). Si es bimestral y no trae mesInicio,
// la primera cae en el primer mes que toque y luego una de cada dos.
function ocurrencias(hoy, fin, dia, cadaMeses, mesInicio) {
  let [y, m] = hoy.split("-").map(Number);
  const todas = [];
  for (let k = 0; k < 40; k++) {
    const f = fechaDeMes(y, m, dia);
    if (f > fin) break;
    if (f >= hoy) todas.push({ f, mes: m });
    m++;
    if (m > 12) { m = 1; y++; }
  }
  if (cadaMeses !== 2) return todas;
  if (mesInicio) return todas.filter((o) => (((o.mes - mesInicio) % 2) + 2) % 2 === 0);
  return todas.filter((_, i) => i % 2 === 0);
}

export function proyectar(perfil, hoy, opciones = {}) {
  const N = opciones.dias ?? 60;
  const fin = sumarDias(hoy, N);
  const ajustes = opciones.cobros ?? {};
  const tasa = perfil.tasaUsd;
  const eventos = [];
  const sinFecha = [], vencidos = [], sinEstimar = [];

  for (const o of perfil.obligaciones) {
    for (const { f } of ocurrencias(hoy, fin, o.dia, o.cadaMeses, o.mesInicio)) {
      eventos.push({ fecha: f, tipo: "salida", fuente: "obligacion", id: o.id, nombre: o.nombre, monto: aCOP(o.monto, o.moneda, tasa) });
    }
  }
  for (const t of perfil.tarjetas) {
    ocurrencias(hoy, fin, t.diaPago, 1, null).forEach(({ f }, i) => {
      const monto = i === 0 ? t.deudaCOP + t.deudaUSD * tasa : t.gastoMensualCOP;
      if (monto === null) { if (!sinEstimar.includes(t.nombre)) sinEstimar.push(t.nombre); return; }
      if (monto > 0) eventos.push({ fecha: f, tipo: "salida", fuente: "tarjeta", id: t.id, nombre: t.nombre, monto });
    });
  }
  for (const c of perfil.cobros) {
    if (c.estado === "cobrado") continue;
    const aj = ajustes[c.id] ?? {};
    if (aj.activo === false) continue;
    const fecha = aj.fecha ?? c.fecha;
    const monto = aCOP(opciones.prudente && c.montoMin !== null ? c.montoMin : c.monto, c.moneda, tasa);
    if (!fecha) { sinFecha.push({ id: c.id, nombre: c.nombre, monto }); continue; }
    if (fecha < hoy) { vencidos.push({ id: c.id, nombre: c.nombre, monto, fecha }); continue; }
    if (fecha <= fin) eventos.push({ fecha, tipo: "entrada", fuente: "cobro", id: c.id, nombre: c.nombre, monto });
  }

  eventos.sort((a, b) => a.fecha.localeCompare(b.fecha));
  const porDia = new Map();
  for (const e of eventos) porDia.set(e.fecha, [...(porDia.get(e.fecha) ?? []), e]);

  const saldoInicial = saldoLiquido(perfil);
  let saldo = saldoInicial;
  const dias = [];
  for (let i = 0; i <= N; i++) {
    const fecha = sumarDias(hoy, i);
    const ev = porDia.get(fecha) ?? [];
    for (const e of ev) saldo += e.tipo === "entrada" ? e.monto : -e.monto;
    dias.push({ fecha, saldo, eventos: ev });
  }
  let peor = { ...dias[0], indice: 0 };
  dias.forEach((d, i) => { if (d.saldo < peor.saldo) peor = { fecha: d.fecha, saldo: d.saldo, eventos: d.eventos, indice: i }; });
  const rojos = dias.filter((d) => d.saldo < 0);
  return { saldoInicial, dias, eventos, peorDia: peor, diasEnRojo: rojos.length, primerDiaRojo: rojos[0]?.fecha ?? null, sinFecha, vencidos, sinEstimar };
}

export function proximosPagos(proy, dias = 30) {
  const limite = sumarDias(proy.dias[0].fecha, dias);
  return proy.eventos.filter((e) => e.tipo === "salida" && e.fecha <= limite);
}
```

- [ ] **Step 4: Verla pasar**

Run: `node --test src/app/finanzas/lib/proyeccion.test.js`
Expected: PASS (14 pruebas): saldos del 1, 5, 15 y 21 de diciembre y del 1 y 5 de enero; peor día el 15 de diciembre (−$1.130.000); 47 días en rojo; el cobro desactivado y el movido de fecha; modo prudente; día 31 en mes corto; año bisiesto.

- [ ] **Step 5: Commit**

```bash
git add src/app/finanzas/lib/proyeccion.js src/app/finanzas/lib/proyeccion.test.js
git commit -m "finanzas: motor de proyección de caja a 60 días con cobros activables"
```

---

### Task 4: Consejos

**Files:**
- Create: `src/app/finanzas/lib/consejos.js`
- Test: `src/app/finanzas/lib/consejos.test.js`

**Interfaces:**
- Consumes: `proyectar` y el perfil normalizado (Tareas 2 y 3); `formatoCOP` (existente); `fechaCorta`, `nombreMes` (Tarea 1).
- Produces: `consejos(proy, perfil, retenciones = []): [{tipo: "ojo" | "hacer" | "bien", texto}]`, con `retenciones` = `[{mes: "AAAA-MM", retencion: número | null}]`.

- [ ] **Step 1: Escribir la prueba que falla**

`src/app/finanzas/lib/consejos.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { validarPerfil } from "./perfil.js";
import { perfilEjemplo } from "./pruebas/perfil-ejemplo.js";
import { proyectar } from "./proyeccion.js";
import { consejos } from "./consejos.js";

const HOY = "2026-11-28";
const P = (cambio) => { const c = perfilEjemplo(); if (cambio) cambio(c); const r = validarPerfil(c); assert.equal(r.ok, true, r.errores?.join("\n")); return r.perfil; };
const de = (perfil, ret = []) => consejos(proyectar(perfil, HOY), perfil, ret);
const tipos = (c) => c.map((x) => x.tipo);

test("con hueco: avisa del peor día y propone el menor cobro que lo cubre solo", () => {
  const c = de(P(), []);
  assert.equal(c[0].tipo, "ojo");
  assert.match(c[0].texto, /El 15 dic tu saldo cae a -\$1\.130\.000/);
  assert.match(c[0].texto, /salen \$2\.030\.000 y hoy tienes \$900\.000/);
  assert.equal(c[1].tipo, "hacer");
  assert.match(c[1].texto, /Si cobras Pago de una plataforma \(\$2\.000\.000\) antes del 1 dic, cubres el hueco de \$1\.130\.000/);   // el préstamo de $1.000.000 no alcanza solo
});
test("si ningún cobro alcanza solo, suma los más grandes y los nombra", () => {
  const p = P((x) => { x.cobros[0].monto = 250; delete x.cobros[0].montoMin; x.cobros[1].monto = 800000; });   // hueco de $1.730.000; ninguno alcanza solo
  const c = de(p, []);
  assert.match(c[1].texto, /^Con .+ y .+ \(\$/);
});
test("si ni cobrando todo alcanza, dice cuánto falta", () => {
  const p = P((x) => { x.cobros[1].monto = 100000; x.cobros[0].monto = 10; delete x.cobros[0].montoMin; });
  const c = de(p, []);
  assert.match(c[1].texto, /Aun cobrando todo lo pendiente te faltan \$/);
});
test("sin cobros pendientes: falta todo el hueco", () => {
  const c = de(P((x) => { x.cobros = []; }), []);
  assert.match(c[1].texto, /te faltan \$2\.730\.000/);                       // sin cobros, enero también suma al hueco
});
test("sin hueco: aviso verde con el saldo más bajo y ningún 'ojo'", () => {
  const c = de(P((x) => { x.cuentas[0].saldo = 9000000; }), []);
  assert.equal(tipos(c)[0], "bien");
  assert.ok(!tipos(c).includes("ojo"));
  assert.match(c[0].texto, /aguanta los próximos 60 días/);
});
test("sin extractos pide subir uno; con extractos celebra el mejor mes solo si fue positivo", () => {
  assert.match(de(P(), []).at(-1).texto, /Sube un extracto/);
  const bien = de(P(), [{ mes: "2026-07", retencion: -0.17 }, { mes: "2026-08", retencion: 0.2 }, { mes: "2026-09", retencion: 0.01 }]);
  assert.match(bien.at(-1).texto, /En agosto retuviste 20 %: es tu mejor mes de los 3 que cargaste\./);
  const mal = de(P(), [{ mes: "2026-07", retencion: -0.17 }, { mes: "2026-09", retencion: 0 }]);
  assert.ok(!mal.some((x) => x.tipo === "bien"));
});
test("meses sin ingreso (retención null) no cuentan ni rompen", () => {
  const c = de(P(), [{ mes: "2026-07", retencion: null }, { mes: "2026-08", retencion: 0.1 }]);
  assert.match(c.at(-1).texto, /de los 1 que cargaste/);
});
```

- [ ] **Step 2: Verla fallar**

Run: `node --test src/app/finanzas/lib/consejos.test.js`
Expected: FAIL con `Cannot find module './consejos.js'`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/consejos.js`:

```js
// consejos.js — tres tipos de aviso con las cifras del dueño: ojo (rojo), hacer (ámbar) y bien (verde).
// Reglas deterministas: no recomienda productos financieros, solo dice qué pasa con su caja y qué cobro o monto la cubre.
import { formatoCOP } from "./dinero.js";
import { fechaCorta, nombreMes } from "./fechas.js";

const lista = (nombres) => (nombres.length <= 1 ? nombres.join("") : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`);

// retenciones: [{ mes: "AAAA-MM", retencion: número | null }] de los meses con extractos cargados.
export function consejos(proy, perfil, retenciones = []) {
  const out = [];
  const peor = proy.peorDia;
  const cop = (c) => (c.moneda === "USD" ? c.monto * perfil.tasaUsd : c.monto);

  if (peor.saldo < 0) {
    const salidas = proy.dias.slice(0, peor.indice + 1).flatMap((d) => d.eventos).filter((e) => e.tipo === "salida").reduce((s, e) => s + e.monto, 0);
    out.push({
      tipo: "ojo",
      texto: `El ${fechaCorta(peor.fecha)} tu saldo cae a ${formatoCOP(peor.saldo)}: hasta ese día salen ${formatoCOP(salidas)} y hoy tienes ${formatoCOP(proy.saldoInicial)}.`,
    });
    const hueco = -peor.saldo;
    const antes = fechaCorta(proy.primerDiaRojo);
    // Cobros que todavía no ayudan: sin fecha, o con fecha posterior al primer día en rojo.
    const candidatos = perfil.cobros
      .filter((c) => c.estado !== "cobrado" && (!c.fecha || c.fecha > proy.primerDiaRojo))
      .map((c) => ({ nombre: c.nombre, monto: cop(c) }));
    const unico = [...candidatos].sort((a, b) => a.monto - b.monto).find((c) => c.monto >= hueco);
    if (unico) {
      out.push({ tipo: "hacer", texto: `Si cobras ${unico.nombre} (${formatoCOP(unico.monto)}) antes del ${antes}, cubres el hueco de ${formatoCOP(hueco)}.` });
    } else {
      const orden = [...candidatos].sort((a, b) => b.monto - a.monto);
      const usados = [];
      let suma = 0;
      for (const c of orden) { usados.push(c); suma += c.monto; if (suma >= hueco) break; }
      if (suma >= hueco) {
        out.push({ tipo: "hacer", texto: `Con ${lista(usados.map((c) => c.nombre))} (${formatoCOP(suma)}) antes del ${antes} cubres el hueco de ${formatoCOP(hueco)}.` });
      } else {
        out.push({ tipo: "hacer", texto: `Aun cobrando todo lo pendiente te faltan ${formatoCOP(hueco - suma)} para cubrir el hueco: mueve pagos o reduce gastos.` });
      }
    }
  } else {
    out.push({ tipo: "bien", texto: `Tu caja aguanta los próximos ${proy.dias.length - 1} días sin números rojos. El saldo más bajo es ${formatoCOP(peor.saldo)} el ${fechaCorta(peor.fecha)}.` });
  }

  const medidas = retenciones.filter((r) => r.retencion !== null);
  if (retenciones.length === 0) {
    out.push({ tipo: "hacer", texto: "Sube un extracto para ver cuánto retienes cada mes." });
  } else {
    const mejor = medidas.reduce((m, r) => (m === null || r.retencion > m.retencion ? r : m), null);
    if (mejor && mejor.retencion > 0) {
      out.push({ tipo: "bien", texto: `En ${nombreMes(mejor.mes)} retuviste ${Math.round(mejor.retencion * 100)} %: es tu mejor mes de los ${medidas.length} que cargaste.` });
    }
  }
  return out;
}
```

- [ ] **Step 4: Verla pasar**

Run: `node --test src/app/finanzas/lib/consejos.test.js`
Expected: PASS (7 pruebas): con hueco, hueco cubierto por un cobro, por dos, sin cobros que alcancen, sin hueco, sin extractos y con extractos (nunca celebra una retención negativa).

- [ ] **Step 5: Commit**

```bash
git add src/app/finanzas/lib/consejos.js src/app/finanzas/lib/consejos.test.js
git commit -m "finanzas: consejos con cifras propias (ojo, qué hacer y bien)"
```

---

### Task 5: Geometría de los gráficos

**Files:**
- Create: `src/app/finanzas/lib/grafico.js`
- Test: `src/app/finanzas/lib/grafico.test.js`

**Interfaces:**
- Produces: `marcas(min, max, n = 4): number[]`; `lineaCaja(dias, {ancho = 640, alto = 240, margen}): {ancho, alto, margen: {t, r, b, l}, y0, puntos: [{x, y, saldo, fecha}], segmentos: [{negativo, linea, area}], ejeY: [{y, valor}], ejeX: [{x, fecha}], indiceEn(px)}`; `barras(items: [{etiqueta, valor}], {ancho = 320, alto = 170, margen}): {ancho, alto, y0, ejeY, barras: [{etiqueta, valor, negativo, x, y, ancho, alto, centro}]}`.

- [ ] **Step 1: Escribir la prueba que falla**

`src/app/finanzas/lib/grafico.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { marcas, lineaCaja, barras } from "./grafico.js";

const dias = (saldos) => saldos.map((s, i) => ({ fecha: `2026-12-${String(i + 1).padStart(2, "0")}`, saldo: s }));

test("las marcas del eje siempre incluyen el cero y son múltiplos redondos", () => {
  assert.deepEqual(marcas(-4700000, 900000), [-6000000, -4000000, -2000000, 0, 2000000]);
  assert.ok(marcas(500, 900).includes(0));
  assert.deepEqual(marcas(0, 0), [0, 1]);
});
test("todo positivo: un solo tramo, azul, sobre el cero", () => {
  const g = lineaCaja(dias([100, 200, 300]));
  assert.equal(g.segmentos.length, 1);
  assert.equal(g.segmentos[0].negativo, false);
  assert.ok(g.puntos.every((p) => p.y <= g.y0));
});
test("cruza el cero: dos tramos de signo distinto y el cruce cae justo en y0", () => {
  const g = lineaCaja(dias([100, -100, -300, 200]));
  assert.deepEqual(g.segmentos.map((s) => s.negativo), [false, true, false]);
  assert.match(g.segmentos[0].linea, new RegExp(`${Math.round(g.y0 * 10) / 10}$`));
  assert.ok(g.segmentos[1].area.endsWith("Z"));
});
test("todo negativo: un tramo rojo por debajo del cero", () => {
  const g = lineaCaja(dias([-100, -200, -50]));
  assert.equal(g.segmentos.length, 1);
  assert.equal(g.segmentos[0].negativo, true);
  assert.ok(g.puntos.every((p) => p.y >= g.y0));
});
test("saldo exactamente cero no rompe ni deja tramos vacíos", () => {
  const g = lineaCaja(dias([100, 0, -100]));
  assert.ok(g.segmentos.every((s) => s.linea.startsWith("M")));
  assert.deepEqual(g.segmentos.map((s) => s.negativo), [false, true]);
});
test("un solo día y la serie constante no producen NaN", () => {
  for (const d of [dias([500]), dias([0, 0, 0])]) {
    const g = lineaCaja(d);
    assert.ok(g.puntos.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)));
    assert.ok(!g.segmentos[0].linea.includes("NaN"));
  }
});
test("indiceEn devuelve el día más cercano al cursor y se queda dentro del rango", () => {
  const g = lineaCaja(dias([1, 2, 3, 4, 5]));
  assert.equal(g.indiceEn(g.puntos[2].x), 2);
  assert.equal(g.indiceEn(-500), 0);
  assert.equal(g.indiceEn(99999), 4);
});
test("el eje X trae fechas en orden y el primer día", () => {
  const g = lineaCaja(dias(Array.from({ length: 30 }, (_, i) => i)));
  assert.equal(g.ejeX[0].fecha, "2026-12-01");
  assert.ok(g.ejeX.length >= 5 && g.ejeX.length <= 8);
});
test("barras: las positivas suben y las negativas bajan desde el cero", () => {
  const b = barras([{ etiqueta: "abr", valor: -13 }, { etiqueta: "may", valor: 11 }, { etiqueta: "ago", valor: 20 }]);
  assert.equal(b.barras.length, 3);
  assert.equal(b.barras[0].negativo, true);
  assert.equal(b.barras[0].y, Math.round(b.y0 * 10) / 10);                     // empieza en el cero y baja
  assert.ok(b.barras[2].y < b.barras[1].y);                                    // 20 es más alta que 11
  assert.ok(b.barras.every((x) => x.ancho <= 24 && x.alto >= 0));
});
test("barras: sin datos o con un solo valor no revienta", () => {
  assert.deepEqual(barras([]).barras, []);
  assert.equal(barras([{ etiqueta: "x", valor: 5 }]).barras.length, 1);
});
```

- [ ] **Step 2: Verla fallar**

Run: `node --test src/app/finanzas/lib/grafico.test.js`
Expected: FAIL con `Cannot find module './grafico.js'`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/grafico.js`:

```js
// grafico.js — geometría de los gráficos SVG. Funciones puras: calculan coordenadas y rutas; el componente solo las pinta.
const r1 = (n) => Math.round(n * 10) / 10;

function paso(rango) {
  const e = Math.pow(10, Math.floor(Math.log10(rango)));
  const f = rango / e;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * e;
}

// Marcas «bonitas» del eje vertical que siempre incluyen el cero.
export function marcas(min, max, n = 4) {
  const lo = Math.min(0, min), hi = Math.max(0, max);
  if (lo === hi) return [0, 1];
  const p = paso((hi - lo) / n);
  const out = [];
  for (let v = Math.floor(lo / p) * p; v <= Math.ceil(hi / p) * p + p / 2; v += p) out.push(Math.round(v));
  return out;
}

const MARGEN = { t: 12, r: 12, b: 24, l: 64 };

// dias: [{ fecha, saldo }] en centavos. Devuelve tramos separados por signo (con el cruce por cero interpolado).
export function lineaCaja(dias, { ancho = 640, alto = 240, margen = MARGEN } = {}) {
  const w = ancho - margen.l - margen.r, h = alto - margen.t - margen.b;
  const tk = marcas(Math.min(...dias.map((d) => d.saldo)), Math.max(...dias.map((d) => d.saldo)));
  const lo = tk[0], hi = tk[tk.length - 1];
  const x = (i) => margen.l + (dias.length <= 1 ? 0 : (i * w) / (dias.length - 1));
  const y = (v) => margen.t + ((hi - v) * h) / (hi - lo || 1);
  const y0 = y(0);
  const puntos = dias.map((d, i) => ({ x: x(i), y: y(d.saldo), saldo: d.saldo, fecha: d.fecha }));

  const tramos = [];
  let actual = null;
  const abrir = (negativo, p) => { actual = { negativo, puntos: [p] }; tramos.push(actual); };
  puntos.forEach((p, i) => {
    const neg = p.saldo < 0;
    if (i === 0) return abrir(neg, p);
    const prev = puntos[i - 1];
    if ((prev.saldo < 0) !== neg) {
      const t = prev.saldo / (prev.saldo - p.saldo);
      const cruce = { x: prev.x + t * (p.x - prev.x), y: y0 };
      actual.puntos.push(cruce);
      abrir(neg, cruce);
    }
    actual.puntos.push(p);
  });
  const segmentos = tramos.map((t) => {
    const linea = t.puntos.map((p, i) => `${i ? "L" : "M"}${r1(p.x)} ${r1(p.y)}`).join(" ");
    const a = t.puntos[0], b = t.puntos[t.puntos.length - 1];
    return { negativo: t.negativo, linea, area: `${linea} L${r1(b.x)} ${r1(y0)} L${r1(a.x)} ${r1(y0)} Z` };
  });

  const n = dias.length;
  const cada = Math.max(1, Math.round((n - 1) / 6));
  const ejeX = [];
  for (let i = 0; i < n; i += cada) ejeX.push({ x: x(i), fecha: dias[i].fecha });
  return {
    ancho, alto, margen, y0, puntos, segmentos,
    ejeY: tk.map((v) => ({ y: y(v), valor: v })),
    ejeX,
    indiceEn: (px) => Math.min(n - 1, Math.max(0, Math.round(((px - margen.l) / w) * (n - 1)))),
  };
}

// items: [{ etiqueta, valor }]. Barras hacia arriba si son positivas y hacia abajo si son negativas.
export function barras(items, { ancho = 320, alto = 170, margen = { t: 12, r: 8, b: 24, l: 40 } } = {}) {
  const w = ancho - margen.l - margen.r, h = alto - margen.t - margen.b;
  const vals = items.map((i) => i.valor);
  const tk = marcas(Math.min(0, ...vals), Math.max(0, ...vals), 3);
  const lo = tk[0], hi = tk[tk.length - 1];
  const y = (v) => margen.t + ((hi - v) * h) / (hi - lo || 1);
  const y0 = y(0);
  const banda = items.length ? w / items.length : w;
  const grosor = Math.min(24, banda * 0.6);
  return {
    ancho, alto, y0,
    ejeY: tk.map((v) => ({ y: y(v), valor: v })),
    barras: items.map((it, i) => {
      const yv = y(it.valor);
      return { etiqueta: it.etiqueta, valor: it.valor, negativo: it.valor < 0, x: r1(margen.l + banda * i + (banda - grosor) / 2), y: r1(Math.min(yv, y0)), ancho: r1(grosor), alto: r1(Math.abs(yv - y0)), centro: r1(margen.l + banda * (i + 0.5)) };
    }),
  };
}
```

- [ ] **Step 4: Verla pasar**

Run: `node --test src/app/finanzas/lib/grafico.test.js`
Expected: PASS (10 pruebas): tramos por signo con el cruce en el cero, todo positivo, todo negativo, saldo cero, serie constante o de un día sin `NaN`, `indiceEn` y barras hacia arriba y hacia abajo.

- [ ] **Step 5: Todo el motor junto y commit**

Run: `node --test "src/**/*.test.js"` → todas en verde (las de la rebanada 1 y las nuevas).

```bash
git add src/app/finanzas/lib/grafico.js src/app/finanzas/lib/grafico.test.js
git commit -m "finanzas: geometría pura de los gráficos SVG (línea de caja y barras)"
```

---

### Task 6: Perfil en IndexedDB y barra de datos

**Files:**
- Modify: `src/app/finanzas/lib/almacen-idb.js` (reemplazar todo el archivo)
- Create: `src/app/finanzas/panel/Datos.jsx`

**Interfaces:**
- Consumes: `leerTextoPerfil` (Tarea 2); `procesarExtracto`, `fusionar`, `mensajeErrorPdf`, `leerPdf` (rebanada 1).
- Produces: `leerPerfil(): Promise<objeto | null>` (el perfil crudo, en pesos), `guardarPerfil(crudo)`, `borrarPerfil()`, además de `leerMovimientos`, `guardarMovimientos`, `borrarTodo` (movimientos) que ya existían; `<Datos crudo movs alPerfil alMovs />`.

Estos archivos usan APIs del navegador (IndexedDB, archivos), así que se verifican a mano en el navegador, no con `node --test`.

- [ ] **Step 1: Almacén con la tabla del perfil (versión 2 de la base)**

Reemplaza `src/app/finanzas/lib/almacen-idb.js` por:

```js
// almacen-idb.js — movimientos y perfil viven en IndexedDB del navegador del dueño; el servidor nunca los ve.
const NOMBRE = "finanzas", VERSION = 2, MOV = "movimientos", PER = "perfil";

function abrir() {
  return new Promise((resolver, rechazar) => {
    const q = indexedDB.open(NOMBRE, VERSION);
    q.onupgradeneeded = () => {
      const db = q.result;
      if (!db.objectStoreNames.contains(MOV)) db.createObjectStore(MOV, { keyPath: "clave" });
      if (!db.objectStoreNames.contains(PER)) db.createObjectStore(PER, { keyPath: "id" });
    };
    q.onsuccess = () => resolver(q.result);
    q.onerror = () => rechazar(q.error);
    q.onblocked = () => rechazar(new Error("La base está abierta en otra pestaña: ciérrala y recarga."));
  });
}
const promesa = (req) => new Promise((resolver, rechazar) => { req.onsuccess = () => resolver(req.result); req.onerror = () => rechazar(req.error); });
const terminar = (tx) => new Promise((resolver, rechazar) => { tx.oncomplete = resolver; tx.onerror = tx.onabort = () => rechazar(tx.error); });

async function con(fn) {
  const db = await abrir();
  try { return await fn(db); } finally { db.close(); }
}

export const leerMovimientos = () => con((db) => promesa(db.transaction(MOV).objectStore(MOV).getAll()));
export const guardarMovimientos = (lista) => con(async (db) => {
  const tx = db.transaction(MOV, "readwrite");
  for (const m of lista) tx.objectStore(MOV).put(m);
  await terminar(tx);
});
export const borrarTodo = () => con(async (db) => {
  const tx = db.transaction(MOV, "readwrite");
  tx.objectStore(MOV).clear();
  await terminar(tx);
});

export const leerPerfil = () => con(async (db) => (await promesa(db.transaction(PER).objectStore(PER).get("actual")))?.crudo ?? null);
export const guardarPerfil = (crudo) => con(async (db) => {
  const tx = db.transaction(PER, "readwrite");
  tx.objectStore(PER).put({ id: "actual", crudo });
  await terminar(tx);
});
export const borrarPerfil = () => con(async (db) => {
  const tx = db.transaction(PER, "readwrite");
  tx.objectStore(PER).delete("actual");
  await terminar(tx);
});
```

- [ ] **Step 2: Barra de datos** `src/app/finanzas/panel/Datos.jsx`

Cargar y descargar el perfil, subir extractos (lo que antes hacía `Panel.jsx`) y borrar todo.

```jsx
"use client";
import { useState } from "react";
import { leerPdf } from "../lib/pdf-navegador.js";
import { procesarExtracto } from "../lib/procesar.js";
import { fusionar } from "../lib/fusionar.js";
import { mensajeErrorPdf } from "../lib/errores-pdf.js";
import { leerTextoPerfil } from "../lib/perfil-archivo.js";
import { borrarPerfil, borrarTodo, guardarMovimientos, guardarPerfil } from "../lib/almacen-idb.js";

function descargar(crudo) {
  const blob = new Blob([JSON.stringify(crudo, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `perfil-finanzas-${crudo.fecha}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Datos({ crudo, movs, alPerfil, alMovs }) {
  const [avisos, setAvisos] = useState([]);
  const [leyendo, setLeyendo] = useState(false);

  async function subirPerfil(e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    const r = leerTextoPerfil(await archivo.text().catch(() => null));
    if (!r.ok) return setAvisos([{ tipo: "error", texto: `${archivo.name}: no lo guardé.`, detalle: r.errores.slice(0, 8) }]);
    try {
      await guardarPerfil(r.crudo);
      alPerfil(r.crudo);
      setAvisos([{ tipo: "ok", texto: `Perfil cargado (del ${r.crudo.fecha}).` }]);
    } catch {
      alPerfil(r.crudo);
      setAvisos([{ tipo: "error", texto: "No pude guardar el perfil en este navegador (¿ventana privada?). Se ve, pero no queda." }]);
    }
  }

  async function subirExtractos(e) {
    const archivos = [...e.target.files];
    e.target.value = "";
    if (!archivos.length) return;
    setLeyendo(true);
    let actuales = movs ?? [];
    const nuevos = [];
    for (const archivo of archivos) {
      try {
        const r = procesarExtracto(await leerPdf(archivo));
        if (r.estado === "ok") {
          const f = fusionar(actuales, r.extracto.movimientos);
          actuales = f.movimientos;
          nuevos.push({ tipo: "ok", texto: `${archivo.name}: ${f.agregados} movimientos nuevos, ${f.repetidos} ya estaban.` });
        } else {
          const rechazado = r.estado === "rechazado";
          nuevos.push({ tipo: r.estado, texto: `${archivo.name}: ${rechazado ? "no cuadra con sus saldos, no lo guardé." : "no sé leer este PDF."}`, detalle: r.errores.slice(0, 5) });
        }
      } catch (err) {
        nuevos.push({ tipo: "error", texto: `${archivo.name}: ${mensajeErrorPdf(err)}` });
      }
    }
    try {
      await guardarMovimientos(actuales);
    } catch {
      nuevos.push({ tipo: "error", texto: "No pude guardar en este navegador (¿ventana privada?). Los números se ven, pero no quedan." });
    }
    alMovs(actuales);
    setAvisos(nuevos);
    setLeyendo(false);
  }

  async function borrar() {
    if (!confirm("¿Borrar el perfil y los movimientos guardados en este navegador?")) return;
    await borrarPerfil();
    await borrarTodo();
    alPerfil(null);
    alMovs([]);
    setAvisos([]);
  }

  const boton = "cursor-pointer rounded border border-black/30 px-3 py-2 text-sm font-medium";
  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <h2 className="font-bold">Perfil y extractos</h2>
      <p className="mt-1 text-xs opacity-70">Todo se lee aquí, en tu navegador. No se sube a ningún servidor.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <label className={boton}>
          Cargar perfil (.json)
          <input type="file" accept="application/json,.json" onChange={subirPerfil} className="hidden" />
        </label>
        {crudo && <button onClick={() => descargar(crudo)} className={boton}>Descargar perfil</button>}
        <label className={boton}>
          {leyendo ? "Leyendo…" : "Subir extractos (PDF)"}
          <input id="subir-extractos" type="file" accept="application/pdf" multiple onChange={subirExtractos} disabled={leyendo} className="hidden" />
        </label>
        <button onClick={borrar} className="text-sm underline opacity-60">Borrar todo</button>
      </div>
      {avisos.map((a, i) => (
        <div key={i} className={`mt-2 rounded p-3 text-sm ${a.tipo === "ok" ? "bg-green-100" : "bg-red-100"}`}>
          <p>{a.texto}</p>
          {a.detalle?.map((d, j) => <p key={j} className="mt-1 opacity-80">· {d}</p>)}
        </div>
      ))}
    </section>
  );
}
```

- [ ] **Step 3: Lint y commit**

Run: `npx eslint src/app/finanzas` → sin errores. Run: `node --test "src/**/*.test.js"` → todo en verde.

```bash
git add src/app/finanzas/lib/almacen-idb.js src/app/finanzas/panel/Datos.jsx
git commit -m "finanzas: perfil en IndexedDB (v2) y barra para cargar, descargar y borrar perfil y extractos"
```

---

### Task 7: Cifras clave, gráfico de caja y próximos pagos

**Files:**
- Create: `src/app/finanzas/panel/Kpis.jsx`, `src/app/finanzas/panel/GraficoCaja.jsx`, `src/app/finanzas/panel/ProximosPagos.jsx`

**Interfaces:**
- Consumes: `kpis`, `proyectar`, `proximosPagos` (Tarea 3); `lineaCaja` (Tarea 5); `formatoCOP`, `formatoMillones` (Tarea 1); `fechaCorta`, `diasEntre`, `sumarDias` (Tarea 1).
- Produces: `<Kpis k proy />`, `<GraficoCaja proy perfil ajustes alCambiar prudente alPrudente />` (`alCambiar(id, parche)` mezcla `{activo?, fecha?}` en `ajustes[id]`) y `<ProximosPagos proy />`.

- [ ] **Step 1: `Kpis.jsx`**

```jsx
import { formatoMillones } from "../lib/dinero.js";
import { fechaCorta } from "../lib/fechas.js";

function Cifra({ titulo, valor, rojo }) {
  return (
    <div className={`rounded-lg p-3 ${rojo ? "bg-red-50 text-red-800" : "bg-black/5"}`}>
      <p className="text-xs opacity-70">{titulo}</p>
      <p className="text-2xl font-semibold tabular-nums">{valor}</p>
    </div>
  );
}

export default function Kpis({ k, proy }) {
  const peor = proy.peorDia;
  return (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <Cifra titulo="Líquido hoy" valor={formatoMillones(k.liquido)} />
      <Cifra titulo="Tarjetas por pagar" valor={formatoMillones(k.tarjetas)} />
      <Cifra titulo="Por cobrar" valor={formatoMillones(k.porCobrar)} />
      <Cifra titulo={`Peor día · ${fechaCorta(peor.fecha)}`} valor={formatoMillones(peor.saldo)} rojo={peor.saldo < 0} />
    </div>
  );
}
```

- [ ] **Step 2: `GraficoCaja.jsx`**

```jsx
"use client";
import { useMemo, useState } from "react";
import { lineaCaja } from "../lib/grafico.js";
import { formatoCOP, formatoMillones } from "../lib/dinero.js";
import { diasEntre, fechaCorta, sumarDias } from "../lib/fechas.js";

const AZUL = "#2a78d6", ROJO = "#e34948";

export default function GraficoCaja({ proy, perfil, ajustes, alCambiar, prudente, alPrudente }) {
  const g = useMemo(() => lineaCaja(proy.dias), [proy]);
  const [sel, setSel] = useState(null);
  const dia = sel === null ? proy.peorDia : proy.dias[sel];
  const mover = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setSel(g.indiceEn(((e.clientX - r.left) / r.width) * g.ancho));
  };
  const pendientes = perfil.cobros.filter((c) => c.estado !== "cobrado");
  const hoy = proy.dias[0].fecha;
  const montoCOP = (c) => (c.moneda === "USD" ? c.monto * perfil.tasaUsd : c.monto);
  const resumen = proy.diasEnRojo
    ? `Peor día: ${fechaCorta(proy.peorDia.fecha)} (${formatoCOP(proy.peorDia.saldo)}) · ${proy.diasEnRojo} días en rojo`
    : "Sin días en rojo";

  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="font-bold">Tu caja en {proy.dias.length - 1} días</h2>
        <p className="text-xs opacity-70">{resumen}</p>
      </div>

      <svg
        viewBox={`0 0 ${g.ancho} ${g.alto}`} className="mt-2 w-full touch-pan-y" role="img"
        aria-label={`Saldo líquido diario proyectado. ${resumen}.`}
        onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}
      >
        {g.ejeY.map((t) => (
          <g key={t.valor}>
            <line x1={g.margen.l} x2={g.ancho - g.margen.r} y1={t.y} y2={t.y} stroke={t.valor === 0 ? "#888" : "#ddd"} strokeWidth={t.valor === 0 ? 1.2 : 1} />
            <text x={g.margen.l - 6} y={t.y + 4} textAnchor="end" fontSize="11" fill="#666">{formatoMillones(t.valor)}</text>
          </g>
        ))}
        {g.segmentos.map((s, i) => (
          <g key={i}>
            <path d={s.area} fill={s.negativo ? ROJO : AZUL} opacity="0.12" />
            <path d={s.linea} fill="none" stroke={s.negativo ? ROJO : AZUL} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          </g>
        ))}
        {g.ejeX.map((t) => (
          <text key={t.fecha} x={t.x} y={g.alto - 6} textAnchor="middle" fontSize="11" fill="#666">{fechaCorta(t.fecha)}</text>
        ))}
        {sel !== null && (
          <g>
            <line x1={g.puntos[sel].x} x2={g.puntos[sel].x} y1={g.margen.t} y2={g.alto - g.margen.b} stroke="#999" strokeDasharray="3 3" />
            <circle cx={g.puntos[sel].x} cy={g.puntos[sel].y} r="4" fill={g.puntos[sel].saldo < 0 ? ROJO : AZUL} stroke="#fff" strokeWidth="2" />
          </g>
        )}
      </svg>

      <p className="min-h-5 text-sm">
        {fechaCorta(dia.fecha)}: <b className={dia.saldo < 0 ? "text-red-700" : ""}>{formatoCOP(dia.saldo)}</b>
        {dia.eventos.length > 0 && <span className="opacity-70"> · {dia.eventos.map((e) => `${e.tipo === "entrada" ? "+" : "−"} ${e.nombre}`).join(", ")}</span>}
      </p>
      <div className="mt-1 flex gap-4 text-xs opacity-70">
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: AZUL }} /> Saldo positivo</span>
        <span><span className="inline-block h-2.5 w-2.5 rounded-sm align-middle" style={{ background: ROJO }} /> Saldo negativo</span>
      </div>

      <div className="mt-3 flex flex-col gap-2 border-t border-black/10 pt-3">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={prudente} onChange={(e) => alPrudente(e.target.checked)} />
          Ser prudente (usar el monto mínimo de cada cobro)
        </label>
        {pendientes.length === 0 && <p className="text-sm opacity-70">No tienes cobros pendientes en el perfil.</p>}
        {pendientes.map((c) => {
          const aj = ajustes[c.id] ?? {};
          const fecha = aj.fecha ?? c.fecha;
          const rango = c.fechaMin && c.fechaMax;
          const monto = prudente && c.montoMin !== null ? (c.moneda === "USD" ? c.montoMin * perfil.tasaUsd : c.montoMin) : montoCOP(c);
          return (
            <div key={c.id} className="rounded bg-black/5 p-2 text-sm">
              <label className="flex flex-wrap items-center gap-2">
                <input type="checkbox" checked={aj.activo !== false} onChange={(e) => alCambiar(c.id, { activo: e.target.checked })} />
                <span className="font-medium">{c.nombre}</span>
                <span className="opacity-70">{formatoMillones(monto)}</span>
              </label>
              {c.nota && <p className="ml-6 text-xs opacity-60">{c.nota}</p>}
              <div className="ml-6 mt-1 flex items-center gap-2 text-xs">
                {rango ? (
                  <>
                    <span className="opacity-70">Llega el</span>
                    <input
                      type="range" min="0" max={diasEntre(c.fechaMin, c.fechaMax)} step="1" className="flex-1"
                      value={diasEntre(c.fechaMin, fecha ?? c.fechaMin)}
                      onChange={(e) => alCambiar(c.id, { fecha: sumarDias(c.fechaMin, Number(e.target.value)) })}
                    />
                    <b className="min-w-12">{fecha ? fechaCorta(fecha) : "—"}</b>
                  </>
                ) : (
                  <>
                    <span className="opacity-70">{fecha && fecha < hoy ? "Fecha vencida:" : "Llega el"}</span>
                    <input type="date" value={fecha ?? ""} onChange={(e) => alCambiar(c.id, { fecha: e.target.value || null })} className="rounded border border-black/30 px-1" />
                    {!fecha && <span className="opacity-60">sin fecha: no entra a la proyección</span>}
                  </>
                )}
              </div>
            </div>
          );
        })}
        {proy.sinEstimar.length > 0 && <p className="text-xs opacity-70">Sin estimar el gasto del próximo mes de: {proy.sinEstimar.join(", ")}. Agrega «gastoMensualCOP» en el perfil.</p>}
      </div>
    </section>
  );
}
```

- [ ] **Step 3: `ProximosPagos.jsx`**

```jsx
import { formatoCOP } from "../lib/dinero.js";
import { fechaCorta } from "../lib/fechas.js";
import { proximosPagos } from "../lib/proyeccion.js";

export default function ProximosPagos({ proy }) {
  const pagos = proximosPagos(proy, 30);
  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <h2 className="font-bold">Próximos pagos</h2>
      {pagos.length === 0 && <p className="mt-2 text-sm opacity-70">No hay pagos en los próximos 30 días.</p>}
      <ul className="mt-2">
        {pagos.map((e, i) => (
          <li key={`${e.id}-${e.fecha}-${i}`} className="flex justify-between gap-2 border-t border-black/10 py-1.5 text-sm first:border-0">
            <span><b className="font-medium">{fechaCorta(e.fecha)}</b> · {e.nombre}</span>
            <span className="tabular-nums">{formatoCOP(e.monto)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
```

- [ ] **Step 4: Lint y commit**

Run: `npx eslint src/app/finanzas` → sin errores.

```bash
git add src/app/finanzas/panel
git commit -m "finanzas: cifras clave, gráfico de caja con cobros activables y próximos pagos"
```

---

### Task 8: Cuentas, retención, consejos y el panel completo

**Files:**
- Create: `src/app/finanzas/panel/Cuentas.jsx`, `src/app/finanzas/panel/Retencion.jsx`, `src/app/finanzas/panel/Consejos.jsx`
- Modify: `src/app/finanzas/Panel.jsx` (reemplazar todo el archivo)

**Interfaces:**
- Consumes: todo lo anterior; `resumenPorMes` (rebanada 1); `barras` (Tarea 5); `formatoUSD` (Tarea 1); `nombreMes` (Tarea 1).
- Produces: `<Cuentas perfil hoy />`, `<Retencion retenciones />`, `<Consejos lista />` y el nuevo `<Panel />`.

- [ ] **Step 1: `Cuentas.jsx`**

```jsx
import { formatoCOP, formatoMillones, formatoUSD } from "../lib/dinero.js";
import { fechaCorta } from "../lib/fechas.js";

const TIPOS = { liquida: "Líquida", empresa: "Empresa", inversion: "Inversión" };

const enOrigen = (monto, moneda) => (moneda === "USD" ? formatoUSD(monto) : formatoCOP(monto));

function Fila({ izquierda, derecha, nota }) {
  return (
    <li className="border-t border-black/10 py-1.5 text-sm first:border-0">
      <div className="flex justify-between gap-2"><span>{izquierda}</span><span className="tabular-nums">{derecha}</span></div>
      {nota && <p className="text-xs opacity-60">{nota}</p>}
    </li>
  );
}

function Etiqueta({ texto, tono }) {
  const colores = { rojo: "bg-red-100 text-red-800", ambar: "bg-amber-100 text-amber-900", gris: "bg-black/10" };
  return <span className={`ml-1 rounded px-1.5 py-0.5 text-[11px] ${colores[tono]}`}>{texto}</span>;
}

export default function Cuentas({ perfil, hoy }) {
  const t = perfil.tasaUsd;
  return (
    <section className="grid gap-3 md:grid-cols-3">
      <div className="rounded-lg border border-black/20 bg-white p-3">
        <h2 className="font-bold">Cuentas</h2>
        <ul className="mt-1">
          {perfil.cuentas.map((c) => (
            <Fila
              key={c.id}
              izquierda={<>{c.nombre}<Etiqueta texto={TIPOS[c.tipo]} tono="gris" /></>}
              derecha={c.moneda === "USD" ? `${formatoUSD(c.saldo)} ≈ ${formatoMillones(c.saldo * t)}` : formatoCOP(c.saldo)}
            />
          ))}
          {perfil.cuentas.length === 0 && <li className="text-sm opacity-70">Sin cuentas en el perfil.</li>}
        </ul>
        <p className="mt-2 text-xs opacity-60">Dólar de referencia: {formatoCOP(t * 100)}</p>
      </div>
      <div className="rounded-lg border border-black/20 bg-white p-3">
        <h2 className="font-bold">Tarjetas</h2>
        <ul className="mt-1">
          {perfil.tarjetas.map((x) => (
            <Fila
              key={x.id} izquierda={x.nombre}
              derecha={x.deudaUSD ? `${formatoCOP(x.deudaCOP)} + ${formatoUSD(x.deudaUSD)}` : formatoCOP(x.deudaCOP)}
              nota={`Pagas el día ${x.diaPago}`}
            />
          ))}
          {perfil.tarjetas.length === 0 && <li className="text-sm opacity-70">Sin tarjetas en el perfil.</li>}
        </ul>
      </div>
      <div className="rounded-lg border border-black/20 bg-white p-3">
        <h2 className="font-bold">Por cobrar</h2>
        <ul className="mt-1">
          {perfil.cobros.map((c) => {
            const estado = c.estado === "cobrado" ? <Etiqueta texto="cobrado" tono="gris" />
              : !c.fecha ? <Etiqueta texto="sin fecha" tono="ambar" />
              : c.fecha < hoy ? <Etiqueta texto="vencido" tono="rojo" />
              : <Etiqueta texto={`${c.estado} · ${fechaCorta(c.fecha)}`} tono="gris" />;
            return <Fila key={c.id} izquierda={<>{c.nombre}{estado}</>} derecha={enOrigen(c.monto, c.moneda)} nota={c.nota || undefined} />;
          })}
          {perfil.cobros.length === 0 && <li className="text-sm opacity-70">Sin cobros en el perfil.</li>}
        </ul>
      </div>
    </section>
  );
}
```

- [ ] **Step 2: `Retencion.jsx`**

```jsx
import { barras } from "../lib/grafico.js";
import { nombreMes } from "../lib/fechas.js";

const AZUL = "#2a78d6", ROJO = "#e34948";

export default function Retencion({ retenciones }) {
  const medidas = retenciones.filter((r) => r.retencion !== null);
  const items = medidas.map((r) => ({ etiqueta: nombreMes(r.mes).slice(0, 3), valor: Math.round(r.retencion * 100) }));
  const g = barras(items);
  return (
    <section className="rounded-lg border border-black/20 bg-white p-3">
      <h2 className="font-bold">Retención por mes</h2>
      {items.length === 0 ? (
        <p className="mt-2 text-sm opacity-70">Sube un extracto para ver cuánto retienes cada mes.</p>
      ) : (
        <>
          <svg viewBox={`0 0 ${g.ancho} ${g.alto}`} className="mt-2 w-full" role="img" aria-label={`Retención por mes: ${items.map((i) => `${i.etiqueta} ${i.valor} %`).join(", ")}.`}>
            {g.ejeY.map((t) => (
              <g key={t.valor}>
                <line x1="40" x2={g.ancho - 8} y1={t.y} y2={t.y} stroke={t.valor === 0 ? "#888" : "#ddd"} />
                <text x="34" y={t.y + 4} textAnchor="end" fontSize="11" fill="#666">{t.valor} %</text>
              </g>
            ))}
            {g.barras.map((b) => (
              <g key={b.etiqueta}>
                <rect x={b.x} y={b.y} width={b.ancho} height={Math.max(b.alto, 1)} rx="3" fill={b.negativo ? ROJO : AZUL} />
                <text x={b.centro} y={g.alto - 6} textAnchor="middle" fontSize="11" fill="#666">{b.etiqueta}</text>
                <text x={b.centro} y={b.negativo ? b.y + b.alto + 12 : b.y - 4} textAnchor="middle" fontSize="11" fill="#333">{b.valor} %</text>
              </g>
            ))}
          </svg>
          <p className="mt-1 text-xs opacity-60">Todavía incluye lo que mueves entre tus propias cuentas y el pago de la tarjeta; eso se descuenta en una etapa siguiente.</p>
        </>
      )}
    </section>
  );
}
```

- [ ] **Step 3: `Consejos.jsx`**

```jsx
const ESTILOS = {
  ojo: { titulo: "Ojo", clases: "border-red-200 bg-red-50 text-red-900" },
  hacer: { titulo: "Qué hacer", clases: "border-amber-200 bg-amber-50 text-amber-900" },
  bien: { titulo: "Bien", clases: "border-green-200 bg-green-50 text-green-900" },
};

export default function Consejos({ lista }) {
  if (lista.length === 0) return null;
  return (
    <section className="grid gap-2 md:grid-cols-3" aria-label="Consejos">
      {lista.map((c, i) => (
        <div key={i} className={`rounded-lg border p-3 ${ESTILOS[c.tipo].clases}`}>
          <p className="text-xs font-bold uppercase tracking-wide">{ESTILOS[c.tipo].titulo}</p>
          <p className="mt-1 text-sm">{c.texto}</p>
        </div>
      ))}
    </section>
  );
}
```

- [ ] **Step 4: Reemplazar `Panel.jsx`** (`src/app/finanzas/Panel.jsx`)

```jsx
"use client";
import { useEffect, useMemo, useState } from "react";
import { validarPerfil } from "./lib/perfil.js";
import { kpis, proyectar } from "./lib/proyeccion.js";
import { consejos } from "./lib/consejos.js";
import { resumenPorMes } from "./lib/resumen.js";
import { diasEntre } from "./lib/fechas.js";
import { leerMovimientos, leerPerfil } from "./lib/almacen-idb.js";
import Kpis from "./panel/Kpis.jsx";
import GraficoCaja from "./panel/GraficoCaja.jsx";
import ProximosPagos from "./panel/ProximosPagos.jsx";
import Cuentas from "./panel/Cuentas.jsx";
import Retencion from "./panel/Retencion.jsx";
import Consejos from "./panel/Consejos.jsx";
import Datos from "./panel/Datos.jsx";

const hoyLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export default function Panel() {
  const [hoy, setHoy] = useState(null);
  const [crudo, setCrudo] = useState(undefined);   // undefined = cargando, null = sin perfil
  const [movs, setMovs] = useState(null);
  const [ajustes, setAjustes] = useState({});
  const [prudente, setPrudente] = useState(false);

  useEffect(() => {
    setHoy(hoyLocal());
    leerPerfil().then(setCrudo).catch(() => setCrudo(null));
    leerMovimientos().then(setMovs).catch(() => setMovs([]));
  }, []);

  const validado = useMemo(() => (crudo ? validarPerfil(crudo) : null), [crudo]);
  const perfil = validado?.ok ? validado.perfil : null;
  const proy = useMemo(() => (perfil && hoy ? proyectar(perfil, hoy, { cobros: ajustes, prudente }) : null), [perfil, hoy, ajustes, prudente]);
  const k = useMemo(() => (perfil ? kpis(perfil) : null), [perfil]);
  const retenciones = useMemo(() => (movs ? resumenPorMes(movs).map((m) => ({ mes: m.mes, retencion: m.retencion })).sort((a, b) => a.mes.localeCompare(b.mes)) : []), [movs]);
  const lista = useMemo(() => (proy ? consejos(proy, perfil, retenciones) : []), [proy, perfil, retenciones]);

  const cambiarCobro = (id, parche) => setAjustes((a) => ({ ...a, [id]: { ...a[id], ...parche } }));
  const alPerfil = (nuevo) => { setCrudo(nuevo); setAjustes({}); };
  const viejo = perfil && hoy ? diasEntre(perfil.fecha, hoy) > 7 : false;   // solo con el perfil ya validado: su fecha es válida

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-2xl font-bold">Finanzas</h1>
        {perfil && hoy && <p className="text-xs opacity-60">Perfil del {perfil.fecha} · hoy {hoy}</p>}
      </div>

      {viejo && <p className="rounded bg-amber-100 p-3 text-sm text-amber-900">Tu perfil tiene más de 7 días: los saldos pueden estar desactualizados. Cárgalo de nuevo con cifras de hoy.</p>}
      {validado && !validado.ok && (
        <div className="rounded bg-red-100 p-3 text-sm">
          <p>El perfil guardado ya no es válido:</p>
          {validado.errores.slice(0, 5).map((e, i) => <p key={i} className="mt-1 opacity-80">· {e}</p>)}
        </div>
      )}
      {crudo === null && (
        <p className="rounded bg-yellow-100 p-3 text-sm">Carga tu perfil para ver tu caja, tus pagos y tus consejos. Sin perfil solo puedes subir extractos.</p>
      )}

      {proy && (
        <>
          <Kpis k={k} proy={proy} />
          <Consejos lista={lista} />
          <GraficoCaja proy={proy} perfil={perfil} ajustes={ajustes} alCambiar={cambiarCobro} prudente={prudente} alPrudente={setPrudente} />
          <div className="grid gap-3 md:grid-cols-2">
            <ProximosPagos proy={proy} />
            <Retencion retenciones={retenciones} />
          </div>
          <Cuentas perfil={perfil} hoy={hoy} />
        </>
      )}
      {!proy && movs !== null && retenciones.length > 0 && <Retencion retenciones={retenciones} />}

      <Datos crudo={crudo} movs={movs} alPerfil={alPerfil} alMovs={setMovs} />
    </div>
  );
}
```

- [ ] **Step 5: Verificación manual en el navegador (evidencia)**

Run (PowerShell): `$env:ADMIN_CLAVE="clave-de-prueba-local"; npm run dev`, abre `http://finanzas.localhost:3000`, entra con esa clave de prueba (no uses la real) y carga **`docs/finanzas/perfil.ejemplo.json`**.
Expected (con el perfil de ejemplo y «hoy» = el día en que lo pruebes; las cifras exactas de diciembre solo coinciden si la fecha de hoy es 2026-11-28, así que compara el cálculo, no los números):
- Cuatro cifras arriba; los consejos con color (rojo, ámbar, verde según el caso); el gráfico con tramos azules y rojos; el cobro con rango tiene un deslizador y el cobro sin fecha un campo de fecha.
- Desactivar el cobro de la plataforma baja el saldo de esa fecha en adelante; mover su fecha mueve la subida; «Ser prudente» usa el monto mínimo; pasar el cursor o el dedo por el gráfico muestra el saldo de ese día.
- Cambia el nombre de una cuenta en una copia del JSON a `<img src=x onerror=alert(1)>`, cárgala: se ve como texto y no salta ninguna alerta.
- Cambia `fecha` a una de hace 10 días: aparece el aviso de perfil con más de 7 días.
- Sube un JSON roto: lista de errores y el perfil anterior sigue ahí. Sube un extracto de ahorros real: aparece «Retención por mes».
- «Borrar todo» y recargar: vuelve a pedir el perfil. Pestaña Network: ninguna petición con el perfil ni con movimientos.
- Con el ancho del navegador de teléfono (375 px) todo cabe sin scroll horizontal.

- [ ] **Step 6: Lint, pruebas y commit**

Run: `npx eslint src/app/finanzas src/app/api/finanzas` → sin errores. Run: `node --test "src/**/*.test.js"` → todo en verde.

```bash
git add src/app/finanzas
git commit -m "finanzas: panel completo (cuentas, retención, consejos) con perfil importable"
```

---

### Task 9: Perfil real del dueño, cierre y entrega

**Files:**
- Create (local, **ignorado por git**): `docs/finanzas/perfil.local.json`
- Modify: `docs/BRIEF.md` (sección «Resumen de sesiones»)

- [ ] **Step 1: Generar el perfil real, solo en el computador del dueño**

Lee `docs/finanzas/perfil.local.md` (también local e ignorado) y escribe `docs/finanzas/perfil.local.json` con el esquema de `perfil.ejemplo.json`. Reglas: `fecha` = el día en que se genera; `tasaUsd` = el dólar de referencia anotado; cuentas: las de ahorros y dólares como `liquida`, la empresarial como `empresa`, la inversión como `inversion`; tarjetas: las tarjetas de crédito con su día de pago anotado y su deuda actual en COP y USD; obligaciones: solo la parte del dueño de lo que se comparte (alquiler, alimentación, servicios, cuota del apartamento, datos móviles) en el día en que cae (los días no confirmados llevan una `nota` que lo dice); cobros: el de la plataforma de ciclo mensual con su `fecha`, `fechaMin` y `fechaMax` anotados, `montoMin` por debajo del esperado y una `nota`; los demás con su monto y `fecha: null` hasta que el dueño confirme el día. Sin `gastoMensualCOP` en las tarjetas (queda «sin estimar»).
Run: `git status --short` → **no** debe aparecer `perfil.local.json` (ignorado). Run: `git check-ignore -v docs/finanzas/perfil.local.json` → muestra `*.local.json`.

- [ ] **Step 2: Comparar el panel con el cálculo a mano**

Carga ese perfil en el panel (el dueño lo hace en su navegador; en esta sesión se prueba en local). Expected: «Líquido hoy», «Tarjetas por pagar» y «Por cobrar» coinciden con las sumas de `perfil.local.md`; el peor día y los días en rojo coinciden con el cálculo del propio archivo. Si no coinciden, se corrige el perfil o se abre un hallazgo; no se ajusta el motor para que cuadre.

- [ ] **Step 3: Todo en verde**

Run: `node --test "src/**/*.test.js"` → todas las pruebas pasan. Run: `npm run lint` → sin errores nuevos respecto de `main`. Run: `npm run build` → compila sin errores y lista `/finanzas`.

- [ ] **Step 4: Que ningún dato personal salga en lo que se sube**

Run: `git diff main...HEAD` y busca montos, saldos, nombres de cobros y de personas del perfil real (por ejemplo con `git log -p main..HEAD | grep -n -i -E "<palabras clave del perfil local>"`). No debe aparecer nada: los ejemplos son inventados.

- [ ] **Step 5: `docs/BRIEF.md`**

Agrega en «Resumen de sesiones» una entrada con fecha 2026-11-29: se construyó la rebanada 2 de Finanzas (perfil importable, proyección de caja a 60 días con cobros activables, consejos y panel), spec `docs/superpowers/specs/2026-11-29-finanzas-panel-design.md` y plan `docs/plans/2026-11-29-finanzas-panel.md`; el perfil real vive en `docs/finanzas/perfil.local.json` (ignorado por git, nunca se commitea); pendiente: fecha de pago de los cobros sin fecha, gasto mensual estimado de las tarjetas y la rebanada 3 (más fuentes de extractos, transferencias internas y etiquetas).

- [ ] **Step 6: Commit y entrega**

```bash
git add docs/BRIEF.md
git commit -m "docs: resumen de la sesión del panel de Finanzas (rebanada 2)"
```

Empuja la rama y abre el PR solo con la autorización del dueño (merge = publicación). Dile que el perfil real está en `docs/finanzas/perfil.local.json` en su PC y que lo cargue con «Cargar perfil» desde `finanzas.elmetacho.com`.

---

## Nota de ejecución (después de la revisión final)

El código de `proyeccion.js` y `consejos.js` y varias cifras de prueba que aparecen arriba **cambiaron tras la revisión independiente**; el código vigente es el del repositorio:
- `proyectar` devuelve además `cobros[]` (cómo se trató cada cobro, con el monto y la fecha realmente usados) y ancla las obligaciones bimestrales sin `mesInicio` a la `fecha` del perfil.
- `consejos` recomienda solo cobros que la proyección no cuenta (apagados, sin fecha, vencidos, fuera del horizonte) o que llegan después del peor día, con el monto y la fecha proyectados.
- Los valores de prueba de `formatoMillones` y `marcas` son arbitrarios (el repo es público).
