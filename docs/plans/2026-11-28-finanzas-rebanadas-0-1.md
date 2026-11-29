# Finanzas, rebanadas 0 y 1: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que `finanzas.localhost` abra una pantalla protegida donde Oscar sube un extracto de ahorros de Bancolombia (PDF), la app lo lee en el navegador, lo valida contra sus saldos, lo guarda en el navegador y muestra ingreso, gasto, retención y fricción por mes.

**Architecture:** Next.js (App Router) con el subdominio `finanzas.*` reescrito a `src/app/finanzas`, igual que MLABS. Toda la lógica vive en `src/app/finanzas/lib/` como JavaScript puro y probado con `node --test`; solo `acceso.js` toca el admin (sesión y límite de intentos). Los datos nunca llegan al servidor: el PDF se lee con `unpdf` en el navegador, se valida (cuadre de saldos) y se guarda en IndexedDB.

**Tech Stack:** Next.js 16, React 19, Tailwind v4, `unpdf` (ya instalado), IndexedDB, `node --test`.

**Spec:** `docs/superpowers/specs/2026-11-28-finanzas-design.md`

Este plan cubre **solo las rebanadas 0 y 1** de la spec §6. Las rebanadas siguientes (calendario de caja, otras fuentes, internos, sobres, coach, PWA) tendrán cada una su plan después de ver esta funcionando, porque lo que enseñe el primer extracto real cambia los siguientes.

## Global Constraints

- Se habla de tú al dueño, colombiano, nunca de vos (CLAUDE.md).
- **Ningún dato financiero llega al servidor** ni a git: los extractos y la declaración de renta reales nunca se commitean ni se suben; las pruebas usan solo extractos sintéticos.
- **Nunca abrir ni leer `.env*`.** La clave de acceso es la variable `ADMIN_CLAVE`: si falta en `.env.local`, se le dice al dueño que la pegue ahí o en Vercel.
- La lógica va en `src/app/finanzas/lib/` sin importar nada del resto del sitio; el único archivo que importa del admin es `src/app/finanzas/acceso.js`.
- Todo `/finanzas` exige sesión desde la Tarea 2 (falla cerrado).
- Dinero en **centavos enteros**; la interfaz lo muestra en pesos con `formatoCOP`.
- Ramas desde `main`, commits pequeños en español, **el dueño hace el push, el PR y el merge** (merge = publicación). Aquí no se hace `git push`.
- Pruebas primero con `node --test` (como el resto del repo); antes de dar algo por listo: `npm run lint` y `npm run build` sin errores.
- La rama es `feat/finanzas`, en el worktree `C:\Users\delga\Documents\elmetacho-web-finanzas`. Todos los comandos se corren desde ahí. Ese worktree no tiene `node_modules`: la Tarea 1 empieza con `npm install`.

## Review Focus

Entradas que la spec implica pero ninguna tarea nombra, de la más probable a la menos:

1. **PDF con contraseña** (algunos bancos los envían así): no debe romper la pantalla; debe decir qué hacer. Prueba: `errores-pdf.test.js` (Tarea 4).
2. **El mismo extracto dos veces, o dos extractos que comparten un día** (un extracto termina el mismo día en que empieza el siguiente): no debe duplicar movimientos. Prueba: `fusionar.test.js` (Tarea 5).
3. **Un extracto que cruza de año** (diciembre → enero): las fechas sin año deben caer en el año correcto. Prueba: `procesar.test.js` (Tarea 4).
4. **Un PDF de otra fuente** (de otro banco, una tarjeta, un recibo): debe decir "no sé leer este PDF" y no inventar movimientos. Prueba: `procesar.test.js` (Tarea 4).
5. **El pago de la tarjeta de crédito desde ahorros** y las transferencias entre cuentas propias cuentan hoy como gasto: es esperado hasta la rebanada 2, y la pantalla lo dice en un aviso fijo (Tarea 6, verificación manual).

---

### Task 1: Subdominio `finanzas.*` y candado en `.gitignore`

**Files:**
- Create: `src/app/finanzas/lib/host.mjs`
- Test: `src/app/finanzas/lib/host.test.js`
- Modify: `next.config.mjs`
- Modify: `.gitignore`

**Interfaces:**
- Produces: `FINANZAS_HOST_REGEX: string` y `esHostFinanzas(host: string): boolean` en `host.mjs`.

- [ ] **Step 1: Instalar dependencias en el worktree**

Run: `npm install`
Expected: termina sin errores (el worktree no trae `node_modules`).

- [ ] **Step 2: Escribir la prueba que falla**

Crea `src/app/finanzas/lib/host.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { esHostFinanzas } from "./host.mjs";

test("finanzas.* muestra /finanzas; el resto de hosts no", () => {
  assert.equal(esHostFinanzas("finanzas.elmetacho.com"), true);
  assert.equal(esHostFinanzas("finanzas.localhost:3000"), true);
  assert.equal(esHostFinanzas("elmetacho.com"), false);
  assert.equal(esHostFinanzas("mlabs.elmetacho.com"), false);
  assert.equal(esHostFinanzas("xfinanzas.ejemplo.com"), false);
  assert.equal(esHostFinanzas(undefined), false);
});
```

- [ ] **Step 3: Verla fallar**

Run: `node --test src/app/finanzas/lib/host.test.js`
Expected: FAIL con `Cannot find module './host.mjs'`.

- [ ] **Step 4: Escribir `host.mjs`**

```js
// host.mjs — qué hosts muestran /finanzas. Lo usan next.config.mjs y su prueba.
export const FINANZAS_HOST_REGEX = "finanzas\\..*";
export const esHostFinanzas = (host) => new RegExp(`^(${FINANZAS_HOST_REGEX})$`).test(String(host ?? ""));
```

- [ ] **Step 5: Verla pasar**

Run: `node --test src/app/finanzas/lib/host.test.js`
Expected: PASS (1 prueba).

- [ ] **Step 6: Reescritura por host en `next.config.mjs`**

Agrega el import arriba del archivo (antes del `const MLABS_HOST`) y las dos reglas de finanzas dentro de `beforeFiles`:

```js
// next.config.mjs — arriba, junto a las constantes de host
import { FINANZAS_HOST_REGEX } from "./src/app/finanzas/lib/host.mjs";

// finanzas.elmetacho.com (y finanzas.localhost en desarrollo) muestra las páginas de src/app/finanzas.
const FINANZAS_HOST = [{ type: "host", value: FINANZAS_HOST_REGEX }];
```

```js
// dentro de rewrites() → beforeFiles, después de las dos reglas de MLABS_HOST
        { source: "/", has: FINANZAS_HOST, destination: "/finanzas" },
        { source: "/:path((?!_next|finanzas|api|images|videos|marca|icon\\.svg|favicon\\.ico|apple-icon).*)", has: FINANZAS_HOST, destination: "/finanzas/:path" },
```

Importante: `api` queda excluido, así que las APIs de finanzas viven en `/api/finanzas/…` (como las de MLABS en `/api/mlabs`).

- [ ] **Step 7: Que los extractos reales nunca entren a git**

Añade al final de `.gitignore`:

```
# finanzas: los extractos y documentos reales nunca se commitean
Extracto_*.pdf
Movimientos*.pdf
*global*unlocked*.pdf
```

- [ ] **Step 8: Verificar y commitear**

Run: `node --test "src/**/*.test.js"` → todas en verde.
Run: `npm run lint` → sin errores.

```bash
git add src/app/finanzas/lib/host.mjs src/app/finanzas/lib/host.test.js next.config.mjs .gitignore
git commit -m "finanzas: subdominio finanzas.* reescrito a /finanzas y .gitignore para extractos"
```

---

### Task 2: Candado de sesión y pantalla vacía

**Files:**
- Create: `src/app/finanzas/acceso.js`
- Test: `src/app/finanzas/acceso.test.js`
- Create: `src/app/api/finanzas/entrar/route.js`
- Create: `src/app/finanzas/layout.jsx`
- Create: `src/app/finanzas/Entrar.jsx`
- Create: `src/app/finanzas/page.jsx`

**Interfaces:**
- Consumes (del admin, solo desde `acceso.js`): `firmarSesion(clave, ahoraMs)`, `sesionValida(valor, clave, ahoraMs)`, `claveCorrecta(intento, clave)`, `DIAS_SESION` de `../admin/lib/sesion.js`; `estaBloqueado`, `registrarFallo`, `limpiarIntentos` de `../admin/lib/intentos.js`.
- Produces: `COOKIE_FINANZAS: "finanzas_sesion"`, `sesionFinanzasValida(valor, clave, ahoraMs): boolean`, `cookieFinanzas(valor, seguro): string`, `entrar({almacen, ip, intento, clave, ahoraMs, seguro}): Promise<{status, cuerpo, cookie?}>`.

- [ ] **Step 1: Escribir la prueba que falla**

Crea `src/app/finanzas/acceso.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { almacenMemoria } from "../admin/lib/almacen-memoria.js";
import { firmarSesion } from "../admin/lib/sesion.js";
import { entrar, sesionFinanzasValida, cookieFinanzas } from "./acceso.js";

const T0 = Date.UTC(2026, 10, 28);
const base = (almacen, intento) => ({ almacen, ip: "1.1.1.1", intento, clave: "clave-buena", ahoraMs: T0, seguro: true });
const valorDe = (cookie) => cookie.split(";")[0].split("=")[1];

test("con la clave correcta abre sesión y la cookie vale en finanzas", async () => {
  const r = await entrar(base(almacenMemoria(), "clave-buena"));
  assert.equal(r.status, 200);
  assert.match(r.cookie, /^finanzas_sesion=.+; Path=\/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000$/);
  assert.equal(sesionFinanzasValida(valorDe(r.cookie), "clave-buena", T0 + 864e5), true);
});
test("clave mala: 401 sin cookie; a los 5 fallos bloquea 15 minutos aunque luego acierte", async () => {
  const almacen = almacenMemoria();
  for (let i = 0; i < 5; i++) assert.equal((await entrar(base(almacen, "mala"))).status, 401);
  const r = await entrar(base(almacen, "clave-buena"));
  assert.equal(r.status, 429);
  assert.equal(r.cookie, undefined);
});
test("acertar limpia los intentos fallidos", async () => {
  const almacen = almacenMemoria();
  for (let i = 0; i < 4; i++) await entrar(base(almacen, "mala"));
  assert.equal((await entrar(base(almacen, "clave-buena"))).status, 200);
  for (let i = 0; i < 4; i++) assert.equal((await entrar(base(almacen, "mala"))).status, 401);
});
test("la cookie del admin NO abre finanzas", () => {
  const delAdmin = firmarSesion("clave-buena", T0);
  assert.equal(sesionFinanzasValida(delAdmin, "clave-buena", T0), false);
});
test("falla cerrado: sin clave configurada, sin cookie o con basura no entra nadie", async () => {
  assert.equal(sesionFinanzasValida("x.y", "", T0), false);
  assert.equal(sesionFinanzasValida(undefined, "clave-buena", T0), false);
  const r = await entrar({ ...base(almacenMemoria(), "cualquiera"), clave: undefined });
  assert.equal(r.status, 401);
});
test("en desarrollo local la cookie no lleva Secure (http://finanzas.localhost)", () => {
  assert.doesNotMatch(cookieFinanzas("v", false), /Secure/);
});
```

- [ ] **Step 2: Verla fallar**

Run: `node --test src/app/finanzas/acceso.test.js`
Expected: FAIL con `Cannot find module './acceso.js'`.

- [ ] **Step 3: Escribir `acceso.js`**

```js
// acceso.js — la sesión de /finanzas. ÚNICO archivo de finanzas que importa algo del admin (sesión firmada y límite de intentos).
// La cookie es propia (finanzas_sesion, Path=/) y se firma con otra "sal": una cookie del admin no abre finanzas ni al revés.
import { claveCorrecta, firmarSesion, sesionValida, DIAS_SESION } from "../admin/lib/sesion.js";
import { estaBloqueado, limpiarIntentos, registrarFallo } from "../admin/lib/intentos.js";

export const COOKIE_FINANZAS = "finanzas_sesion";
const sal = (clave) => (clave ? `finanzas:${clave}` : "");

export const sesionFinanzasValida = (valor, clave, ahoraMs) => sesionValida(valor, sal(clave), ahoraMs);

export const cookieFinanzas = (valor, seguro) =>
  `${COOKIE_FINANZAS}=${valor}; Path=/; HttpOnly;${seguro ? " Secure;" : ""} SameSite=Strict; Max-Age=${DIAS_SESION * 86400}`;

// Devuelve { status, cuerpo, cookie? }. La ruta de la API solo traduce esto a una respuesta HTTP.
export async function entrar({ almacen, ip, intento, clave, ahoraMs, seguro }) {
  if (await estaBloqueado(almacen, ip)) return { status: 429, cuerpo: { error: "Demasiados intentos. Espera 15 minutos." } };
  if (!claveCorrecta(intento, clave)) {
    await registrarFallo(almacen, ip);
    return { status: 401, cuerpo: { error: "Clave incorrecta." } };
  }
  await limpiarIntentos(almacen, ip);
  return { status: 200, cuerpo: { ok: true }, cookie: cookieFinanzas(firmarSesion(sal(clave), ahoraMs), seguro) };
}
```

- [ ] **Step 4: Verla pasar**

Run: `node --test src/app/finanzas/acceso.test.js`
Expected: PASS (6 pruebas).

- [ ] **Step 5: Ruta de entrada** `src/app/api/finanzas/entrar/route.js`

Usa Redis si hay URL; en desarrollo sin Redis usa memoria; en producción sin Redis falla cerrado (503).

```js
import { entrar } from "../../../finanzas/acceso.js";
import { almacenRedis } from "../../../admin/lib/almacen.js";
import { almacenMemoria } from "../../../admin/lib/almacen-memoria.js";
import { urlRedisDirecta } from "../../lead/config.js";

export const runtime = "nodejs";

let almacenPromesa;
let memoriaDev;
function almacen() {
  const url = urlRedisDirecta(process.env);
  if (url) return (almacenPromesa ??= almacenRedis(url));
  if (process.env.NODE_ENV === "production") return null;     // sin Redis en producción: no se entra
  return (memoriaDev ??= almacenMemoria());
}

const ip = (req) => (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "sin-ip";

export async function POST(req) {
  const a = await almacen();
  if (!a) return Response.json({ error: "Falta configurar el almacén de intentos." }, { status: 503 });
  let cuerpo = {};
  try { cuerpo = await req.json(); } catch {}
  const r = await entrar({
    almacen: a, ip: ip(req), intento: cuerpo?.clave, clave: process.env.ADMIN_CLAVE,
    ahoraMs: Date.now(), seguro: process.env.NODE_ENV === "production",
  });
  return Response.json(r.cuerpo, { status: r.status, headers: r.cookie ? { "set-cookie": r.cookie } : {} });
}
```

- [ ] **Step 6: Layout que cierra la puerta** `src/app/finanzas/layout.jsx`

```jsx
import { cookies } from "next/headers";
import { COOKIE_FINANZAS, sesionFinanzasValida } from "./acceso.js";
import Entrar from "./Entrar.jsx";

export const metadata = { title: "Finanzas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function FinanzasLayout({ children }) {
  const valor = (await cookies()).get(COOKIE_FINANZAS)?.value;
  const dentro = sesionFinanzasValida(valor, process.env.ADMIN_CLAVE, Date.now());
  return <main className="mx-auto max-w-[480px] p-4">{dentro ? children : <Entrar />}</main>;
}
```

- [ ] **Step 7: Formulario de entrada** `src/app/finanzas/Entrar.jsx`

```jsx
"use client";
import { useState } from "react";

export default function Entrar() {
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setCargando(true);
    setError("");
    try {
      const r = await fetch("/api/finanzas/entrar", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (r.ok) return location.reload();
      const d = await r.json().catch(() => ({}));
      setError(d.error || "No se pudo entrar.");
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
    }
    setCargando(false);
  }

  return (
    <form onSubmit={enviar} className="mt-10 flex flex-col gap-3 rounded-lg border border-black/20 bg-white p-5">
      <h1 className="text-2xl font-bold">Finanzas</h1>
      <input
        type="password" value={clave} onChange={(e) => setClave(e.target.value)}
        placeholder="Clave" autoComplete="current-password"
        className="rounded border border-black/30 p-3 text-lg"
      />
      {error && <p className="text-sm text-[#E10600]">{error}</p>}
      <button disabled={cargando || !clave} className="rounded bg-[#E10600] p-3 text-lg font-bold text-white disabled:opacity-50">
        {cargando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
```

- [ ] **Step 8: Página provisional** `src/app/finanzas/page.jsx`

```jsx
export default function Page() {
  return <h1 className="text-2xl font-bold">Finanzas: adentro</h1>;
}
```

- [ ] **Step 9: Verificación manual (evidencia de que el candado funciona)**

Si `ADMIN_CLAVE` no está en `.env.local`, pídele al dueño que la pegue ahí (no abras el archivo). Luego:

Run: `npm run dev`
- Abre `http://finanzas.localhost:3000` → debe verse **el formulario de clave**, no «adentro».
- Escribe una clave mala → «Clave incorrecta.»; con la buena → «Finanzas: adentro».
- Abre `http://localhost:3000/finanzas` en otra ventana sin sesión → también pide clave (la ruta directa está protegida igual).
- Abre `http://localhost:3000/` → el sitio normal, sin cambios.

- [ ] **Step 10: Lint, pruebas y commit**

Run: `npm run lint` y `node --test "src/**/*.test.js"` → sin errores.

```bash
git add src/app/finanzas src/app/api/finanzas
git commit -m "finanzas: candado de sesión propio y pantalla vacía en finanzas.*"
```

---

### Task 3: Dinero en centavos y filas del PDF

**Files:**
- Create: `src/app/finanzas/lib/dinero.js`, `src/app/finanzas/lib/filas.js`
- Test: `src/app/finanzas/lib/dinero.test.js`, `src/app/finanzas/lib/filas.test.js`

**Interfaces:**
- Produces: `esMonto(s): boolean`, `aCentavos(texto): number | null`, `formatoCOP(centavos): string` en `dinero.js`; `agruparFilas(paginas: {str,x,y}[][], tolerancia = 2): {x, str}[][]` y `textoFila(fila): string` en `filas.js`.

- [ ] **Step 1: Escribir las dos pruebas**

`src/app/finanzas/lib/dinero.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { aCentavos, esMonto, formatoCOP } from "./dinero.js";

test("aCentavos entiende los montos del extracto", () => {
  assert.equal(aCentavos("1,234,567.89"), 123456789);
  assert.equal(aCentavos("-12,345.67"), -1234567);
  assert.equal(aCentavos(".96"), 96);
  assert.equal(aCentavos("-0.50"), -50);
  assert.equal(aCentavos("9,876,543.21"), 987654321);
});
test("aCentavos rechaza lo que no es un monto", () => {
  assert.equal(aCentavos(""), null);
  assert.equal(aCentavos("-"), null);
  assert.equal(aCentavos("abc"), null);
  assert.equal(aCentavos(null), null);
});
test("esMonto exige dos decimales (así no confunde '66' ni '1,055,283')", () => {
  assert.equal(esMonto(".96"), true);
  assert.equal(esMonto("-12,345.67"), true);
  assert.equal(esMonto("66"), false);
  assert.equal(esMonto("1,055,283"), false);
  assert.equal(esMonto("2026/09/30"), false);
});
test("formatoCOP muestra pesos enteros con puntos", () => {
  assert.equal(formatoCOP(-1234567), "-$12.346");           // $12.345,67 se redondea al peso
  assert.equal(formatoCOP(987654321), "$9.876.543");
  assert.equal(formatoCOP(0), "$0");
  assert.equal(formatoCOP(NaN), "—");
});
```

`src/app/finanzas/lib/filas.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparFilas, textoFila } from "./filas.js";

test("junta por altura (con tolerancia), ordena por x y de arriba abajo", () => {
  const pagina = [
    { str: "-12,345.67", x: 453, y: 386 }, { str: "1/07", x: 37, y: 386 }, { str: "COMPRA", x: 79, y: 385 },
    { str: "ABONO", x: 79, y: 396 }, { str: "1/07", x: 37, y: 396 },
    { str: "  ", x: 10, y: 396 },
  ];
  const filas = agruparFilas([pagina]);
  assert.equal(filas.length, 2);
  assert.equal(textoFila(filas[0]), "1/07 ABONO");
  assert.equal(textoFila(filas[1]), "1/07 COMPRA -12,345.67");
});
test("cada página va aparte y se concatenan en orden", () => {
  const filas = agruparFilas([[{ str: "A", x: 1, y: 10 }], [{ str: "B", x: 1, y: 900 }]]);
  assert.deepEqual(filas.map(textoFila), ["A", "B"]);
});
```

- [ ] **Step 2: Verlas fallar**

Run: `node --test src/app/finanzas/lib/dinero.test.js src/app/finanzas/lib/filas.test.js`
Expected: FAIL con `Cannot find module`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/dinero.js`:

```js
// dinero.js — el dinero se guarda en centavos (enteros) para no arrastrar errores de decimales.
export const esMonto = (s) => /^-?[\d,]*\.\d{2}$/.test(String(s ?? ""));

export function aCentavos(texto) {
  const s = String(texto ?? "").trim();
  if (!/^-?[\d,]*\.?\d*$/.test(s) || !/\d/.test(s)) return null;
  const [entero, decimales = ""] = s.replace(/[-,]/g, "").split(".");
  const v = Number(entero || 0) * 100 + Number((decimales + "00").slice(0, 2));
  return s.startsWith("-") ? -v : v;
}

export function formatoCOP(centavos) {
  if (!Number.isFinite(centavos)) return "—";
  const pesos = Math.round(Math.abs(centavos) / 100);
  return `${centavos < 0 && pesos > 0 ? "-" : ""}$${pesos.toLocaleString("es-CO")}`;
}
```

`src/app/finanzas/lib/filas.js`:

```js
// filas.js — convierte los ítems de texto de un PDF ({str, x, y} por página) en filas de celdas.
// El texto "plano" de estos PDF sale desalineado; con las coordenadas cada fila queda entera.
export function agruparFilas(paginas, tolerancia = 2) {
  const filas = [];
  for (const pagina of paginas) {
    const grupos = [];
    for (const it of pagina) {
      const str = String(it.str ?? "").trim();
      if (!str) continue;
      const g = grupos.find((g) => Math.abs(g.y - it.y) <= tolerancia);
      if (g) g.celdas.push({ x: it.x, str });
      else grupos.push({ y: it.y, celdas: [{ x: it.x, str }] });
    }
    grupos.sort((a, b) => b.y - a.y);                       // de arriba hacia abajo
    for (const g of grupos) filas.push(g.celdas.sort((a, b) => a.x - b.x));
  }
  return filas;
}
export const textoFila = (fila) => fila.map((c) => c.str).join(" ");
```

- [ ] **Step 4: Verlas pasar**

Run: `node --test src/app/finanzas/lib/dinero.test.js src/app/finanzas/lib/filas.test.js`
Expected: PASS (6 pruebas).

- [ ] **Step 5: Commit**

```bash
git add src/app/finanzas/lib/dinero.js src/app/finanzas/lib/dinero.test.js src/app/finanzas/lib/filas.js src/app/finanzas/lib/filas.test.js
git commit -m "finanzas: dinero en centavos y filas a partir de las coordenadas del PDF"
```

---

### Task 4: Leer y validar el extracto de ahorros de Bancolombia

**Files:**
- Create: `src/app/finanzas/lib/pruebas/extracto-sintetico.js`, `src/app/finanzas/lib/bancolombia-ahorros.js`, `src/app/finanzas/lib/validar.js`, `src/app/finanzas/lib/procesar.js`, `src/app/finanzas/lib/errores-pdf.js`
- Test: `src/app/finanzas/lib/procesar.test.js`, `src/app/finanzas/lib/errores-pdf.test.js`

**Interfaces:**
- Consumes: `aCentavos`, `esMonto`, `formatoCOP` (Tarea 3); `agruparFilas`, `textoFila` (Tarea 3).
- Produces: `procesarExtracto(paginas): {estado: "ok"|"rechazado"|"desconocido", extracto?, errores: string[]}`. Un `extracto` es `{id, fuente, cuenta, desde, hasta, saldoInicial, saldoFinal, totalAbonos, totalCargos, movimientos}` y cada movimiento `{clave, cuenta, fecha: "AAAA-MM-DD", descripcion, monto, saldo, moneda: "COP"}` con montos en centavos (cargo negativo). `mensajeErrorPdf(err): string`.

Por qué así: el texto plano de estos PDF sale desalineado, pero con las coordenadas de cada pieza de texto cada fila queda completa. Y el cuadre de saldos (`saldo anterior + valor = saldo`) comprueba que no se perdió ni se corrió ninguna cifra. Con extractos reales de ahorros probados en local (que nunca se commitean) esto da cero filas rotas y totales exactos.

- [ ] **Step 1: Fixture sintético** `src/app/finanzas/lib/pruebas/extracto-sintetico.js` (datos ficticios con la misma disposición del real)

```js
// extracto-sintetico.js — ítems de texto de un extracto FICTICIO de ahorros con la misma disposición que el real
// (fecha x=37, descripción desde x=79, valor ~x=450, saldo ~x=549). Solo para pruebas: nunca datos reales.
const fmt = (c) => {
  const n = Math.abs(c);
  const entero = Math.floor(n / 100);
  const dec = String(n % 100).padStart(2, "0");
  return `${c < 0 ? "-" : ""}${entero === 0 ? "" : entero.toLocaleString("en-US")}.${dec}`;
};

// movs: [["1/01", "ABONO INTERESES AHORROS", 96], ...] con montos en centavos (negativo = cargo).
export function extractoSintetico({ desde = "2026/01/01", hasta = "2026/03/31", saldoInicial = 100000, movs, cuenta = "99900001234" }) {
  const it = (str, x, y) => ({ str, x, y });
  let saldo = saldoInicial, abonos = 0, cargos = 0;
  const filas = movs.map(([fecha, desc, monto]) => {
    saldo += monto;
    if (monto > 0) abonos += monto; else cargos -= monto;
    return { fecha, desc, monto, saldo };
  });
  const p1 = [
    it("ESTADO DE CUENTA", 407, 715),
    it("DESDE:", 332, 699), it(desde, 390, 699), it("HASTA:", 450, 699), it(hasta, 490, 699),
    it("CUENTA DE AHORROS", 332, 682),
    it("NÚMERO", 332, 665), it(cuenta, 400, 665),
    it("SALDO", 45, 473), it("ANTERIOR", 90, 473), it("$", 140, 473), it(fmt(saldoInicial), 232, 473), it("SALDO", 330, 473), it("PROMEDIO", 359, 473),
    it("TOTAL", 45, 458), it("ABONOS", 90, 458), it("$", 140, 458), it(fmt(abonos), 218, 458), it("CUENTAS", 330, 458),
    it("TOTAL", 45, 443), it("CARGOS", 90, 443), it("$", 140, 443), it(fmt(cargos), 218, 443), it("VALOR", 330, 443),
    it("SALDO", 45, 428), it("ACTUAL", 90, 428), it("$", 140, 428), it(fmt(saldo), 222, 428), it("RETEFUENTE", 330, 428),
    it("FECHA", 32, 410), it("DESCRIPCIÓN", 132, 410), it("SUCURSAL", 270, 410), it("DCTO.", 355, 410), it("VALOR", 434, 410), it("SALDO", 534, 410),
  ];
  // Mitad de las filas en la página 1 y el resto en la 2, como en el PDF real (con encabezado repetido).
  const corte = Math.ceil(filas.length / 2);
  const dibujar = (lista, yIni) => lista.flatMap((f, i) => {
    const y = yIni - i * 10;
    const palabras = f.desc.split(" ").map((w, k) => it(w, 79 + k * 55, y));
    return [it(f.fecha, 37, y), ...palabras, it(fmt(f.monto), 450, y), it(fmt(f.saldo), 549, y)];
  });
  const p2 = [it("FECHA", 32, 700), it("DESCRIPCIÓN", 132, 700), ...dibujar(filas.slice(corte), 680)];
  return { paginas: [[...p1, ...dibujar(filas.slice(0, corte), 396)], p2], saldoFinal: saldo, abonos, cargos };
}
```

- [ ] **Step 2: Escribir las pruebas**

`src/app/finanzas/lib/procesar.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { extractoSintetico } from "./pruebas/extracto-sintetico.js";
import { procesarExtracto } from "./procesar.js";
import { validarCuadre } from "./validar.js";
import { agruparFilas } from "./filas.js";
import { leerBancolombiaAhorros } from "./bancolombia-ahorros.js";

const MOVS = [
  ["2/01", "ABONO INTERESES AHORROS", 96],
  ["2/01", "COMPRA INTL SERVICIO UNO", -1234567],
  ["3/01", "TRANSF DE PERSONA UNO", 50000000],
  ["3/01", "PAGO DE TERC EMPRESA 66", -1500000],
  ["15/02", "COMPRA EN TIENDA UNO", -1000000],
  ["28/03", "COMISION RETIRO CAJERO/CB", -190000],
];
const sintetico = (extra = {}) => extractoSintetico({ saldoInicial: 50000000, movs: MOVS, ...extra });

test("lee un extracto bien formado: periodo, cuenta, saldos y movimientos", () => {
  const { extracto } = leerBancolombiaAhorros(agruparFilas(sintetico().paginas));
  assert.equal(extracto.cuenta, "bancolombia-ahorros-1234");
  assert.equal(extracto.desde, "2026-01-01");
  assert.equal(extracto.hasta, "2026-03-31");
  assert.equal(extracto.saldoInicial, 50000000);
  assert.equal(extracto.movimientos.length, 6);
  assert.deepEqual(extracto.movimientos[1], {
    clave: "bancolombia-ahorros-1234|2026-01-02|-1234567|48765529|COMPRA INTL SERVICIO UNO",
    cuenta: "bancolombia-ahorros-1234", fecha: "2026-01-02", descripcion: "COMPRA INTL SERVICIO UNO",
    monto: -1234567, saldo: 48765529, moneda: "COP",
  });
});

test("un extracto que cuadra queda 'ok'", () => {
  const r = procesarExtracto(sintetico().paginas);
  assert.equal(r.estado, "ok");
  assert.deepEqual(r.errores, []);
});

test("si falta una fila el extracto se rechaza y dice dónde se rompe", () => {
  const { paginas } = sintetico();
  // Quita del PDF la fila de las 3/01 "TRANSF DE PERSONA UNO" (cualquier celda cuyo y coincida con ella).
  const fila = paginas[0].find((c) => c.str === "PERSONA");
  const y = fila.y;
  paginas[0] = paginas[0].filter((c) => c.y !== y);
  const r = procesarExtracto(paginas);
  assert.equal(r.estado, "rechazado");
  assert.match(r.errores.join("\n"), /Fila 3 \(2026-01-03 PAGO DE TERC EMPRESA 66\)/);
  assert.match(r.errores.join("\n"), /abonos suman/);
});

test("no confunde 'EMPRESA 66' con un monto (el 66 de la descripción no cuenta)", () => {
  const { extracto } = leerBancolombiaAhorros(agruparFilas(sintetico().paginas));
  assert.equal(extracto.movimientos[3].descripcion, "PAGO DE TERC EMPRESA 66");
  assert.equal(extracto.movimientos[3].monto, -1500000);
});

test("el año sale del periodo, también si el extracto cruza de diciembre a enero", () => {
  const e = extractoSintetico({ desde: "2026/12/31", hasta: "2027/03/31", saldoInicial: 1000000, movs: [["31/12", "COMPRA UNO", -100], ["5/01", "COMPRA DOS", -200]] });
  const { extracto } = leerBancolombiaAhorros(agruparFilas(e.paginas));
  assert.deepEqual(extracto.movimientos.map((m) => m.fecha), ["2026-12-31", "2027-01-05"]);
  assert.equal(procesarExtracto(e.paginas).estado, "ok");
});

test("un extracto sin movimientos pero con saldos iguales es válido", () => {
  const e = extractoSintetico({ saldoInicial: 500, movs: [] });
  assert.equal(procesarExtracto(e.paginas).estado, "ok");
});

test("un PDF que no es de ahorros de Bancolombia queda 'desconocido', sin romper", () => {
  const r = procesarExtracto([[{ str: "Otra cosa", x: 1, y: 1 }]]);
  assert.equal(r.estado, "desconocido");
  assert.match(r.errores[0], /CUENTA DE AHORROS/);
  assert.equal(procesarExtracto([]).estado, "desconocido");
});

test("validarCuadre exige los cuatro números del encabezado", () => {
  const r = validarCuadre({ saldoInicial: null, saldoFinal: 1, totalAbonos: 0, totalCargos: 0, movimientos: [] });
  assert.equal(r.ok, false);
  assert.match(r.errores[0], /saldoInicial/);
});

test("validarCuadre detecta un saldo final que no es el del último movimiento", () => {
  const r = validarCuadre({ saldoInicial: 100, saldoFinal: 999, totalAbonos: 0, totalCargos: 50, movimientos: [{ fecha: "2026-01-01", descripcion: "X", monto: -50, saldo: 50 }] });
  assert.equal(r.ok, false);
  assert.match(r.errores.join("\n"), /no es el saldo final/);
});
```

`src/app/finanzas/lib/errores-pdf.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { mensajeErrorPdf } from "./errores-pdf.js";

test("PDF con contraseña: mensaje que dice qué hacer", () => {
  assert.match(mensajeErrorPdf({ name: "PasswordException" }), /contraseña/);
});
test("archivo que no es PDF", () => {
  assert.match(mensajeErrorPdf({ name: "InvalidPDFException" }), /no es un PDF/);
});
test("cualquier otro error (o ninguno) da un mensaje genérico, sin romper", () => {
  assert.equal(mensajeErrorPdf(new Error("x")), "No pude leer este PDF.");
  assert.equal(mensajeErrorPdf(undefined), "No pude leer este PDF.");
});
```

- [ ] **Step 3: Verlas fallar**

Run: `node --test src/app/finanzas/lib/procesar.test.js src/app/finanzas/lib/errores-pdf.test.js`
Expected: FAIL con `Cannot find module`.

- [ ] **Step 4: Implementar los cuatro módulos**

`src/app/finanzas/lib/bancolombia-ahorros.js`:

```js
// bancolombia-ahorros.js — lee el extracto de la cuenta de ahorros de Bancolombia a partir de sus filas (filas.js).
// Cada movimiento tiene valor y saldo al final de la fila; el cuadre de saldos (validar.js) confirma que no se perdió nada.
import { aCentavos, esMonto } from "./dinero.js";
import { textoFila } from "./filas.js";

const X_MONTOS = 400;   // desde esta x empiezan las columnas VALOR y SALDO
const X_DESCRIPCION = 60;

const iso = (a, m, d) => `${a}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

function primerMontoDe(filas, etiqueta) {
  const fila = filas.find((f) => textoFila(f).startsWith(etiqueta));
  const celda = fila?.find((c) => esMonto(c.str));
  return celda ? aCentavos(celda.str) : null;
}

// Las fechas del extracto vienen sin año ("1/07"): el año es el del periodo en que cae el día.
function fechaConAnio(dia, mes, desde, hasta) {
  for (let a = Number(desde.slice(0, 4)); a <= Number(hasta.slice(0, 4)); a++) {
    const f = iso(a, mes, dia);
    if (f >= desde && f <= hasta) return f;
  }
  return iso(hasta.slice(0, 4), mes, dia);
}

export function leerBancolombiaAhorros(filas) {
  const textos = filas.map(textoFila);
  if (!textos.some((t) => t.includes("CUENTA DE AHORROS"))) {
    return { ok: false, error: "No parece un extracto de ahorros de Bancolombia (no dice «CUENTA DE AHORROS»)." };
  }
  const p = textos.map((t) => t.match(/DESDE:\s*(\d{4})\/(\d{2})\/(\d{2})\s*HASTA:\s*(\d{4})\/(\d{2})\/(\d{2})/)).find(Boolean);
  if (!p) return { ok: false, error: "No encontré el periodo del extracto (DESDE / HASTA)." };
  const desde = `${p[1]}-${p[2]}-${p[3]}`, hasta = `${p[4]}-${p[5]}-${p[6]}`;
  const numero = textos.map((t) => t.match(/N[ÚU]MERO\s+(\d{6,})/)).find(Boolean)?.[1];
  const cuenta = `bancolombia-ahorros-${numero ? numero.slice(-4) : "sin-numero"}`;

  const movimientos = [];
  for (const fila of filas) {
    const f = fila[0]?.str.match(/^(\d{1,2})\/(\d{2})$/);
    if (!f) continue;
    const montos = fila.filter((c) => c.x >= X_MONTOS && esMonto(c.str));
    if (montos.length < 2) continue;                       // sin valor y saldo no es un movimiento
    const monto = aCentavos(montos.at(-2).str), saldo = aCentavos(montos.at(-1).str);
    const descripcion = fila.filter((c) => c.x > X_DESCRIPCION && c.x < X_MONTOS).map((c) => c.str).join(" ");
    const fecha = fechaConAnio(Number(f[1]), Number(f[2]), desde, hasta);
    movimientos.push({ clave: `${cuenta}|${fecha}|${monto}|${saldo}|${descripcion}`, cuenta, fecha, descripcion, monto, saldo, moneda: "COP" });
  }

  return {
    ok: true,
    extracto: {
      id: `${cuenta}|${desde}|${hasta}`,
      fuente: "bancolombia-ahorros", cuenta, desde, hasta,
      saldoInicial: primerMontoDe(filas, "SALDO ANTERIOR"),
      saldoFinal: primerMontoDe(filas, "SALDO ACTUAL"),
      totalAbonos: primerMontoDe(filas, "TOTAL ABONOS"),
      totalCargos: primerMontoDe(filas, "TOTAL CARGOS"),
      movimientos,
    },
  };
}
```

`src/app/finanzas/lib/validar.js`:

```js
// validar.js — el cuadre de saldos: un extracto solo entra al cálculo si cada fila encadena con la anterior
// y los totales del encabezado coinciden. Si se perdió o se corrió una cifra, se rechaza y se dice dónde.
import { formatoCOP } from "./dinero.js";

export function validarCuadre(e) {
  const errores = [];
  for (const campo of ["saldoInicial", "saldoFinal", "totalAbonos", "totalCargos"]) {
    if (!Number.isInteger(e[campo])) errores.push(`No encontré ${campo} en el encabezado del extracto.`);
  }
  if (errores.length) return { ok: false, errores };

  let anterior = e.saldoInicial, abonos = 0, cargos = 0;
  e.movimientos.forEach((m, i) => {
    if (anterior + m.monto !== m.saldo) {
      errores.push(`Fila ${i + 1} (${m.fecha} ${m.descripcion}): el saldo debía ser ${formatoCOP(anterior + m.monto)} y el extracto dice ${formatoCOP(m.saldo)}.`);
    }
    anterior = m.saldo;
    if (m.monto > 0) abonos += m.monto; else cargos -= m.monto;
  });
  if (anterior !== e.saldoFinal) errores.push(`El último saldo (${formatoCOP(anterior)}) no es el saldo final del extracto (${formatoCOP(e.saldoFinal)}).`);
  if (abonos !== e.totalAbonos) errores.push(`Los abonos suman ${formatoCOP(abonos)} y el extracto dice ${formatoCOP(e.totalAbonos)}.`);
  if (cargos !== e.totalCargos) errores.push(`Los cargos suman ${formatoCOP(cargos)} y el extracto dice ${formatoCOP(e.totalCargos)}.`);
  return { ok: errores.length === 0, errores };
}
```

`src/app/finanzas/lib/procesar.js`:

```js
// procesar.js — de los ítems de texto de un PDF a un extracto validado. Un solo punto de entrada para la interfaz.
import { agruparFilas } from "./filas.js";
import { leerBancolombiaAhorros } from "./bancolombia-ahorros.js";
import { validarCuadre } from "./validar.js";

// estado: "ok" (se puede guardar) · "rechazado" (no cuadra; trae los errores) · "desconocido" (no es un formato que sepamos leer)
export function procesarExtracto(paginas) {
  const lectura = leerBancolombiaAhorros(agruparFilas(paginas));
  if (!lectura.ok) return { estado: "desconocido", errores: [lectura.error] };
  const cuadre = validarCuadre(lectura.extracto);
  if (!cuadre.ok) return { estado: "rechazado", extracto: lectura.extracto, errores: cuadre.errores };
  return { estado: "ok", extracto: lectura.extracto, errores: [] };
}
```

`src/app/finanzas/lib/errores-pdf.js`:

```js
// errores-pdf.js — mensajes claros para los fallos al abrir un PDF (los extractos de Global66 vienen con contraseña).
export function mensajeErrorPdf(err) {
  const nombre = err?.name ?? "";
  if (nombre === "PasswordException") return "Este PDF tiene contraseña. Quítasela (o abre uno «unlocked») y vuelve a subirlo.";
  if (nombre === "InvalidPDFException") return "Este archivo no es un PDF válido.";
  return "No pude leer este PDF.";
}
```

- [ ] **Step 5: Verlas pasar**

Run: `node --test src/app/finanzas/lib/procesar.test.js src/app/finanzas/lib/errores-pdf.test.js`
Expected: PASS (12 pruebas), incluidas: extracto roto rechazado con la fila exacta, cruce de año, PDF desconocido y PDF con contraseña.

- [ ] **Step 6: Commit**

```bash
git add src/app/finanzas/lib
git commit -m "finanzas: lector de ahorros Bancolombia con cuadre de saldos y extracto sintético"
```

---

### Task 5: Números del mes y mezcla sin duplicados

**Files:**
- Create: `src/app/finanzas/lib/resumen.js`, `src/app/finanzas/lib/fusionar.js`
- Test: `src/app/finanzas/lib/resumen.test.js`, `src/app/finanzas/lib/fusionar.test.js`

**Interfaces:**
- Consumes: movimientos de la Tarea 4 (`fecha`, `monto`, `descripcion`, `clave`).
- Produces: `resumenPorMes(movimientos): {mes: "AAAA-MM", ingreso, gasto, friccion, movimientos, retencion: number | null}[]` (más reciente primero; montos en centavos positivos) y `esFriccion(descripcion): boolean`; `fusionar(existentes, nuevos): {movimientos, agregados, repetidos}`.

- [ ] **Step 1: Escribir las pruebas**

`src/app/finanzas/lib/resumen.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { resumenPorMes, esFriccion } from "./resumen.js";

const m = (fecha, monto, descripcion = "X") => ({ fecha, monto, descripcion });

test("suma ingreso y gasto por mes y calcula la retención", () => {
  const r = resumenPorMes([m("2026-01-03", 2000000), m("2026-01-10", -1800000), m("2026-02-01", 100)]);
  assert.equal(r.length, 2);
  assert.equal(r[0].mes, "2026-02");                         // el más reciente primero
  const enero = r.find((x) => x.mes === "2026-01");
  assert.equal(enero.ingreso, 2000000);
  assert.equal(enero.gasto, 1800000);
  assert.equal(enero.retencion, 0.1);
});
test("sin ingreso no hay retención (null, no NaN ni infinito)", () => {
  const [feb] = resumenPorMes([m("2026-02-01", -500)]);
  assert.equal(feb.retencion, null);
});
test("gastar más de lo que entra da retención negativa", () => {
  const [r] = resumenPorMes([m("2026-03-01", 1000), m("2026-03-02", -1500)]);
  assert.equal(r.retencion, -0.5);
});
test("la fricción se separa del gasto: GMF, comisiones, IVA, cambio", () => {
  assert.equal(esFriccion("GMF (4X1.000)"), true);           // así lo llama Global66
  assert.equal(esFriccion("IMPTO GOBIERNO 4X1000"), true);
  assert.equal(esFriccion("COMISION RETIRO CAJERO/CB"), true);
  assert.equal(esFriccion("Comisión por Retiro"), true);
  assert.equal(esFriccion("Costo Tipo Cambio"), true);
  assert.equal(esFriccion("ABONO INTERESES AHORROS"), false); // el interés que te pagan no es fricción
  const [r] = resumenPorMes([m("2026-03-01", 1000), m("2026-03-02", -300, "COMISION RETIRO CAJERO/CB"), m("2026-03-03", -200, "COMPRA EN TIENDA UNO")]);
  assert.equal(r.friccion, 300);
  assert.equal(r.gasto, 500);
});
test("lista vacía: sin meses", () => {
  assert.deepEqual(resumenPorMes([]), []);
});
```

`src/app/finanzas/lib/fusionar.test.js`:

```js
import { test } from "node:test";
import assert from "node:assert/strict";
import { fusionar } from "./fusionar.js";

const m = (clave, fecha = "2026-01-01") => ({ clave, fecha });

test("agrega solo lo nuevo y cuenta los repetidos", () => {
  const r = fusionar([m("a"), m("b")], [m("b"), m("c")]);
  assert.equal(r.agregados, 1);
  assert.equal(r.repetidos, 1);
  assert.deepEqual(r.movimientos.map((x) => x.clave), ["a", "b", "c"]);
});
test("cargar el mismo extracto dos veces no cambia nada", () => {
  const una = fusionar([], [m("a"), m("b")]);
  const dos = fusionar(una.movimientos, [m("a"), m("b")]);
  assert.equal(dos.agregados, 0);
  assert.equal(dos.repetidos, 2);
  assert.equal(dos.movimientos.length, 2);
});
test("repetidos dentro del mismo lote también se descartan", () => {
  const r = fusionar([], [m("a"), m("a")]);
  assert.equal(r.movimientos.length, 1);
  assert.equal(r.repetidos, 1);
});
test("queda ordenado por fecha", () => {
  const r = fusionar([m("b", "2026-02-01")], [m("a", "2026-01-01")]);
  assert.deepEqual(r.movimientos.map((x) => x.fecha), ["2026-01-01", "2026-02-01"]);
});
```

- [ ] **Step 2: Verlas fallar**

Run: `node --test src/app/finanzas/lib/resumen.test.js src/app/finanzas/lib/fusionar.test.js`
Expected: FAIL con `Cannot find module`.

- [ ] **Step 3: Implementar**

`src/app/finanzas/lib/resumen.js`:

```js
// resumen.js — números del mes: ingreso, gasto, retención y fricción.
// Rebanada 1: todavía NO descuenta las transferencias entre cuentas propias (llega en la rebanada 2),
// así que el ingreso y el gasto incluyen lo que mueves entre tus cuentas.
const FRICCION = /GMF|4X1000|IMPTO|\bIVA\b|COMISI[ÓO]N|COSTO TIPO CAMBIO|CUOTA (DE )?MANEJO|INTERESES (CORRIENTES|DE MORA)/i;

export const esFriccion = (descripcion) => FRICCION.test(String(descripcion ?? ""));

export function resumenPorMes(movimientos) {
  const meses = new Map();
  for (const m of movimientos) {
    const mes = m.fecha.slice(0, 7);
    const r = meses.get(mes) ?? { mes, ingreso: 0, gasto: 0, friccion: 0, movimientos: 0 };
    if (m.monto > 0) r.ingreso += m.monto;
    else {
      r.gasto -= m.monto;
      if (esFriccion(m.descripcion)) r.friccion -= m.monto;
    }
    r.movimientos++;
    meses.set(mes, r);
  }
  return [...meses.values()]
    .sort((a, b) => b.mes.localeCompare(a.mes))              // el más reciente primero
    .map((r) => ({ ...r, retencion: r.ingreso > 0 ? (r.ingreso - r.gasto) / r.ingreso : null }));
}
```

`src/app/finanzas/lib/fusionar.js`:

```js
// fusionar.js — mezcla movimientos nuevos con los guardados sin duplicar (la clave identifica el movimiento).
// Cargar dos veces el mismo extracto, o dos extractos que se solapan, no cambia nada.
export function fusionar(existentes, nuevos) {
  const vistas = new Set(existentes.map((m) => m.clave));
  const agregados = [];
  for (const m of nuevos) {
    if (vistas.has(m.clave)) continue;
    vistas.add(m.clave);
    agregados.push(m);
  }
  const movimientos = [...existentes, ...agregados].sort((a, b) => a.fecha.localeCompare(b.fecha) || a.clave.localeCompare(b.clave));
  return { movimientos, agregados: agregados.length, repetidos: nuevos.length - agregados.length };
}
```

- [ ] **Step 4: Verlas pasar**

Run: `node --test "src/**/*.test.js"`
Expected: todas las de finanzas en verde (34 en total con las de las tareas 1 a 4; las del resto del repo siguen verdes).

- [ ] **Step 5: Commit**

```bash
git add src/app/finanzas/lib/resumen.js src/app/finanzas/lib/resumen.test.js src/app/finanzas/lib/fusionar.js src/app/finanzas/lib/fusionar.test.js
git commit -m "finanzas: ingreso, gasto, retención y fricción por mes; mezcla sin duplicados"
```

---

### Task 6: Pantalla de punta a punta (leer PDF, guardar en el navegador, ver el mes)

**Files:**
- Create: `src/app/finanzas/lib/pdf-navegador.js`, `src/app/finanzas/lib/almacen-idb.js`, `src/app/finanzas/Panel.jsx`
- Modify: `src/app/finanzas/page.jsx`

**Interfaces:**
- Consumes: `procesarExtracto`, `mensajeErrorPdf`, `fusionar`, `resumenPorMes`, `formatoCOP` (tareas 3 a 5).
- Produces: `leerPdf(archivo: File): Promise<{str,x,y}[][]>` (ítems por página); `leerMovimientos(): Promise<Movimiento[]>`, `guardarMovimientos(lista): Promise<void>`, `borrarTodo(): Promise<void>`.

Estos tres archivos tocan APIs del navegador (PDF, IndexedDB), así que se verifican a mano en el navegador, no con `node --test`.

- [ ] **Step 1: Lector de PDF en el navegador** `src/app/finanzas/lib/pdf-navegador.js`

```js
// pdf-navegador.js — lee un PDF en el navegador y devuelve los ítems de texto por página ({str, x, y}).
// Nada se sube a ningún servidor.
export async function leerPdf(archivo) {
  const { extractTextItems } = await import("unpdf");
  const datos = new Uint8Array(await archivo.arrayBuffer());
  const { items } = await extractTextItems(datos);
  return items;
}
```

**Riesgo conocido:** `unpdf` está pensado para servidores; en el navegador de Next podría fallar al cargar sus decodificadores. Se comprueba en el Step 5. Si falla, el respaldo es `pdfjs-dist`: `npm install pdfjs-dist` y reemplaza el cuerpo de `leerPdf` por:

```js
export async function leerPdf(archivo) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: new Uint8Array(await archivo.arrayBuffer()) }).promise;
  const paginas = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const contenido = await (await doc.getPage(n)).getTextContent();
    paginas.push(contenido.items.map((i) => ({ str: i.str, x: i.transform[4], y: i.transform[5] })));
  }
  return paginas;
}
```

- [ ] **Step 2: Almacén en el navegador** `src/app/finanzas/lib/almacen-idb.js`

```js
// almacen-idb.js — los movimientos viven en IndexedDB del navegador del dueño; el servidor nunca los ve.
const NOMBRE = "finanzas", VERSION = 1, STORE = "movimientos";

function abrir() {
  return new Promise((resolver, rechazar) => {
    const q = indexedDB.open(NOMBRE, VERSION);
    q.onupgradeneeded = () => q.result.createObjectStore(STORE, { keyPath: "clave" });
    q.onsuccess = () => resolver(q.result);
    q.onerror = () => rechazar(q.error);
  });
}
const promesa = (req) => new Promise((resolver, rechazar) => { req.onsuccess = () => resolver(req.result); req.onerror = () => rechazar(req.error); });
const terminar = (tx) => new Promise((resolver, rechazar) => { tx.oncomplete = resolver; tx.onerror = tx.onabort = () => rechazar(tx.error); });

export async function leerMovimientos() {
  const db = await abrir();
  try { return await promesa(db.transaction(STORE).objectStore(STORE).getAll()); } finally { db.close(); }
}
export async function guardarMovimientos(lista) {
  const db = await abrir();
  try {
    const tx = db.transaction(STORE, "readwrite");
    for (const m of lista) tx.objectStore(STORE).put(m);
    await terminar(tx);
  } finally { db.close(); }
}
export async function borrarTodo() {
  const db = await abrir();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    await terminar(tx);
  } finally { db.close(); }
}
```

- [ ] **Step 3: Panel** `src/app/finanzas/Panel.jsx`

```jsx
"use client";
import { useEffect, useState } from "react";
import { leerPdf } from "./lib/pdf-navegador.js";
import { procesarExtracto } from "./lib/procesar.js";
import { fusionar } from "./lib/fusionar.js";
import { resumenPorMes } from "./lib/resumen.js";
import { formatoCOP } from "./lib/dinero.js";
import { mensajeErrorPdf } from "./lib/errores-pdf.js";
import { borrarTodo, guardarMovimientos, leerMovimientos } from "./lib/almacen-idb.js";

export default function Panel() {
  const [movs, setMovs] = useState(null);
  const [avisos, setAvisos] = useState([]);
  const [leyendo, setLeyendo] = useState(false);

  useEffect(() => { leerMovimientos().then(setMovs).catch(() => setMovs([])); }, []);

  async function subir(e) {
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
      setMovs(actuales);
    } catch {
      nuevos.push({ tipo: "error", texto: "No pude guardar en este navegador (¿ventana privada?). Los números se ven, pero no quedan." });
      setMovs(actuales);
    }
    setAvisos(nuevos);
    setLeyendo(false);
  }

  async function borrar() {
    if (!confirm("¿Borrar todos los movimientos guardados en este navegador?")) return;
    await borrarTodo();
    setMovs([]);
    setAvisos([]);
  }

  const meses = movs ? resumenPorMes(movs) : [];

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">Finanzas</h1>
      <p className="rounded bg-yellow-100 p-3 text-sm">
        Por ahora cuento como ingreso y gasto lo que mueves entre tus propias cuentas y el pago de la tarjeta. Eso se descuenta en la siguiente etapa.
      </p>
      <label className="flex cursor-pointer flex-col items-center gap-1 rounded-lg border-2 border-dashed border-black/40 p-6 text-center">
        <span className="text-lg font-bold">{leyendo ? "Leyendo…" : "Sube tus extractos de ahorros de Bancolombia (PDF)"}</span>
        <span className="text-sm opacity-70">Se leen aquí, en tu navegador. No se suben a ningún servidor.</span>
        <input type="file" accept="application/pdf" multiple onChange={subir} disabled={leyendo} className="hidden" />
      </label>

      {avisos.map((a, i) => (
        <div key={i} className={`rounded p-3 text-sm ${a.tipo === "ok" ? "bg-green-100" : "bg-red-100"}`}>
          <p>{a.texto}</p>
          {a.detalle?.map((d, j) => <p key={j} className="mt-1 opacity-80">· {d}</p>)}
        </div>
      ))}

      {movs === null ? <p>Cargando…</p> : meses.length === 0 ? <p>Todavía no hay movimientos. Sube un extracto.</p> : (
        <div className="flex flex-col gap-2">
          {meses.map((m) => (
            <div key={m.mes} className="rounded-lg border border-black/20 bg-white p-3">
              <p className="font-bold">{m.mes}</p>
              <p>Entró {formatoCOP(m.ingreso)} · Salió {formatoCOP(m.gasto)}</p>
              <p className={m.retencion !== null && m.retencion < 0 ? "font-bold text-[#E10600]" : ""}>
                Retención: {m.retencion === null ? "—" : `${(m.retencion * 100).toFixed(0)} %`}
              </p>
              <p className="text-sm opacity-70">Fricción (comisiones, impuestos): {formatoCOP(m.friccion)}</p>
            </div>
          ))}
          <button onClick={borrar} className="self-start text-sm underline opacity-60">Borrar lo guardado en este navegador</button>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Conectar la página** `src/app/finanzas/page.jsx`

```jsx
import Panel from "./Panel.jsx";

export default function Page() {
  return <Panel />;
}
```

- [ ] **Step 5: Verificación manual con un extracto real (evidencia)**

Run: `npm run dev`, entra a `http://finanzas.localhost:3000` con tu clave y sube un extracto real de ahorros de Bancolombia (el PDF se queda en tu carpeta de descargas, nunca en git).
Expected:
- Aviso verde «N movimientos nuevos, 0 ya estaban.» y una tarjeta por cada mes que cubre el extracto, con entró, salió, retención y fricción (las cifras salen del cálculo ya probado con tu extracto).
- Sube el **mismo** PDF otra vez → «0 movimientos nuevos, N ya estaban.» y los números no cambian.
- Sube también el extracto del trimestre anterior → aparecen sus meses y los días compartidos no se duplican.
- Recarga la página → los meses siguen ahí (IndexedDB).
- En las herramientas del navegador → pestaña Network: **no sale ninguna petición con el PDF ni con movimientos**.
- Sube un PDF cualquiera que no sea de ahorros → rojo «no sé leer este PDF.»; sube uno con contraseña → rojo «Este PDF tiene contraseña…».
- Si en el primer intento no carga el PDF por un error de `unpdf` en el navegador, aplica el respaldo del Step 1 (`pdfjs-dist`) y repite.

Verifica también que ningún PDF aparece en `git status`.

- [ ] **Step 6: Commit**

```bash
git add src/app/finanzas
git commit -m "finanzas: pantalla de punta a punta (PDF en el navegador, IndexedDB, resumen por mes)"
```

---

### Task 7: Cierre de las rebanadas 0 y 1

**Files:**
- Modify: `docs/BRIEF.md` (sección «Resumen de sesiones»)

- [ ] **Step 1: Todo en verde**

Run: `node --test "src/**/*.test.js"` → todas las pruebas pasan (las de finanzas y las del resto del repo).
Run: `npm run lint` → sin errores.
Run: `npm run build` → compila sin errores; revisa que `/finanzas` aparezca como ruta dinámica.

- [ ] **Step 2: Actualizar `docs/BRIEF.md`**

Agrega en «Resumen de sesiones» una entrada con fecha 2026-11-28: se decidió construir Finanzas (`finanzas.elmetacho.com`, datos solo en el navegador, spec en `docs/superpowers/specs/2026-11-28-finanzas-design.md`); hecho: rebanadas 0 y 1 (candado, lector de ahorros Bancolombia con cuadre de saldos, resumen por mes); pendiente: calendario de caja, lectura de las demás fuentes, transferencias internas y etiquetas, impuestos con un contador, y configurar el subdominio `finanzas.elmetacho.com` en Vercel (dominio y DNS) antes de publicar.

- [ ] **Step 3: Commit**

```bash
git add docs/BRIEF.md
git commit -m "docs: resumen de la sesión de Finanzas (rebanadas 0 y 1)"
```

- [ ] **Step 4: Entregar al dueño**

No hagas `git push`. Dile a Oscar: la rama `feat/finanzas` está lista para su revisión; que haga el push y el PR; que antes de aprobar el merge pegue `ADMIN_CLAVE` en Vercel si no está y agregue el dominio `finanzas.elmetacho.com` al proyecto (el merge publica).
