# Finanzas (`finanzas.elmetacho.com`): diseño

Fecha: 2026-11-28 · Rama: `feat/finanzas` (desde `main`) · Estado: spec para revisión del dueño.

> **Este documento es público (el repo lo es) y no lleva datos financieros personales.** El perfil del dueño (saldos, metas con montos, compromisos y calendario) vive en un archivo local ignorado por git: `docs/finanzas/perfil.local.md`.

## 1. Propósito y éxito

El dueño recibe ingresos grandes y variables y retiene poco de ellos: casi todo lo que entra sale o se mueve. No tiene deudas de consumo: las tarjetas se pagan completas al corte. El problema es la **retención** y el **calendario** (los gastos fijos caen a inicio de mes y los ingresos a final).

La app recibe reportes (diarios, semanales o mensuales) de todas sus cuentas, los concilia y le dice cómo va frente a sus metas: lo corrige, lo actualiza y lo orienta.

**Éxito de la v1:** el dueño sube extractos y ve, sin hacer cuentas a mano, su ingreso real, gasto real y retención del mes; qué parte del movimiento fue fricción (GMF, comisiones, cambio) o micro-gasto; cuánto puede gastar este mes (sueldo propio) y cómo repartir un ingreso grande; y, desde la rebanada 2, qué días del próximo mes puede quedarse sin caja.

### Metas del dueño (contexto, sin montos)
- Liquidez para comprar sin temor a fin de mes.
- Compra de vivienda en pareja, con cuota mensual y, más adelante, crédito y subsidio.
- Compra de un vehículo.
- Ingreso pasivo con riesgo bajo.
- A futuro, acceso a subsidios de vivienda a su nombre (ver `docs/finanzas/subsidio-vivienda-y-aportes-2026.md`).

### Cuentas y fuentes
- **Personales**, que reciben casi todo el ingreso, incluido el de sus proyectos: cuenta de ahorros y tarjeta de crédito de Bancolombia, Global66, tarjeta Rappi, PayPal.
- **Empresarial:** solo lo que paga una empresa colombiana.
- Los extractos de algunos bancos vienen con contraseña: hay que subirlos desbloqueados.

### Hechos observados que condicionan el diseño
- El texto de los PDF de algunos bancos sale **desalineado** (montos desplazados respecto de su descripción, algunos faltantes). El parseo no puede fiarse solo del texto plano: se leen las coordenadas de cada pieza de texto y se valida con los saldos.
- Lo que entra a una cuenta incluye transferencias entre cuentas propias, así que el «ingreso» bruto de un extracto sobrestima el ingreso real.
- Hay fricción visible: GMF 4x1000, comisiones por retiro, IVA, costo de cambio, intereses y cobros coactivos de impuestos.
- Hay suscripciones en USD recurrentes.
- **Dos monedas:** algunas fuentes traen una parte en COP y otra en USD. Cada movimiento guarda su moneda original y su equivalente en COP; el cálculo mensual se hace en COP, con la tasa que cobró el banco cuando exista y, si no, una tasa de referencia marcada como estimada.
- Una compra «a 36 cuotas» en una tarjeta no es señal de deuda si el titular paga el total al corte: la app debe distinguir «pago total al corte» de «cuotas».

## 2. Ubicación y seguridad

- Rama `feat/finanzas` desde `main`. Commits pequeños en español; el dueño hace el PR y el merge (merge = publicación).
- Páginas en `src/app/finanzas/`, servidas en `finanzas.elmetacho.com` y `finanzas.localhost` (desarrollo) con reescritura por host en `next.config.mjs`, igual que MLABS. Las rutas internas son relativas a la raíz del subdominio.
- Lógica en `src/app/finanzas/lib/`, JavaScript puro sin importar nada del resto del sitio, para poder extraerla luego a un repo propio.
- **Acceso:** todo `/finanzas` exige sesión. La cookie del admin no sirve (es de otro host y de otra ruta), así que finanzas tiene su propia cookie `finanzas_sesion`, firmada con otra "sal", que reutiliza la clave `ADMIN_CLAVE`, la firma de `src/app/admin/lib/sesion.js` y el límite de intentos del admin (5 intentos por IP bloquean 15 minutos). El candado se pone en la rebanada 0, antes de cualquier otra cosa. Cada página debe comprobar la sesión por su cuenta, porque en Next el layout y la página se generan en paralelo.
- **Datos:** ningún dato financiero llega al servidor. Los extractos se leen en el navegador (`unpdf`, `exceljs`, ya en el proyecto) y se guardan en IndexedDB. Copia de seguridad: archivo cifrado que el dueño descarga.
- **Git (el repo es público):** los extractos, la declaración de renta y el perfil del dueño nunca entran al repo. Las pruebas usan extractos sintéticos con la misma forma, con cifras inventadas.
- **Sin modelos de lenguaje en la v1.** Si más adelante se usa un LLM para redactar, será con permiso explícito y solo con cifras agregadas.

## 3. Arquitectura (cinco capas)

1. **Ingesta.** Un lector por fuente (Bancolombia ahorros; luego Amex, Global66, Rappi, PayPal y la cuenta empresarial). Todos entregan movimientos con la misma forma: fecha, monto, cuenta, descripción y saldo cuando exista. Se prefiere CSV/Excel donde la fuente lo permita.
2. **Validación.** Saldo inicial + movimientos = saldo final, y los totales del encabezado deben coincidir. Si no cuadra, el extracto se rechaza y no entra al cálculo.
3. **Almacén.** IndexedDB. Cargar dos veces el mismo periodo no duplica. La clave de cada movimiento es cuenta + fecha + monto + saldo posterior + descripción + número de orden entre idénticos (el PDF no trae número de referencia).
4. **Motor.** Etiquetas (tipo y categoría) y cálculos de la sección 4.
5. **Coach.** Reglas deterministas que producen avisos (sección 5).

La interfaz es primero para teléfono, con el diseño del sitio (rojo #E10600, papel cuadriculado) y tuteo en español colombiano.

## 4. Motor financiero

### Modelo
Cada movimiento tiene fecha, monto, cuenta y comerciante, más dos etiquetas: **tipo** (`personal`, `negocio`, `interno`) y **categoría**.

### Etiquetado
- **Internos:** se detectan por pareja (sale de una cuenta propia y entra a otra con el mismo monto, con tolerancia por comisión o cambio, en ±2 días). Los pagos de la tarjeta desde la cuenta de ahorros también son internos. No cuentan como ingreso ni gasto.
- **Comerciantes:** reglas por nombre. Lo desconocido se pregunta una vez y se aprende la respuesta.
- **Fricción:** GMF, comisiones, IVA, costo de cambio, intereses e impuestos cobrados por mora, en una categoría propia.

### Números del mes
| Número | Cálculo |
|---|---|
| Ingreso real | Entradas de terceros, sin internos |
| Gasto real | Salidas personales y de negocio, sin internos |
| Retención | (ingreso real − gasto real) ÷ ingreso real |
| Costo de vida | Gasto personal de los últimos 3 meses, promediado |
| Sueldo propio | Mediana del ingreso de los últimos 6 meses (no se dispara por un mes bueno); editable |

La retención se mide por separado para lo personal y para el negocio.

### Sobres (cascada al llegar un ingreso)
1. Impuestos: porcentaje del ingreso en dólares (**parámetro a confirmar con un contador; la app no inventa la cifra**).
2. Colchón: hasta N meses de costo de vida (empieza en 3, objetivo 6).
3. Vivienda: cuota mensual y ahorro para la cuota inicial.
4. Vehículo: aporte mensual hacia la meta.
5. Inversión: lo que quede.
6. Vida diaria: el sueldo propio se paga de aquí, no del último ingreso.

### Detecciones
- **Suscripciones:** por recurrencia mensual (USD o COP).
- **Micro-gastos:** el goteo (compras pequeñas y frecuentes) se suma por mes.
- **Ingreso atípico:** un mes sobre 2× la mediana se marca extraordinario y activa la cascada.

### Calendario de caja (rebanada 2)
Obligaciones recurrentes (con día del mes) e ingresos esperados (con fecha estimada), cargados a mano. La app proyecta el saldo líquido día a día durante 60 días y marca los días en que quedaría por debajo de cero o de un mínimo configurable.

## 5. Coach

Reglas con las cifras del dueño; el texto sale en español, de tú y directo. Cada aviso dice qué pasó, cuánto es y qué hacer.

| Ritmo | Qué revisa |
|---|---|
| Diario | Gasto del día contra tope diario |
| Semanal | Ritmo del mes, suscripciones nuevas, fricción |
| Mensual | Retención, sobres y metas |

**Tipos de aviso:** regaño (tope superado, gasto evitable repetido, ingreso extraordinario sin repartir), actualización (progreso por meta), orientación (qué hacer ahora) y celebración (meta cumplida).

**Metas:** monto, fecha y aporte mensual necesario (colchón, cuota inicial, vehículo, inversión). Si el ritmo no alcanza la fecha, lo dice sin adornos.

**Inversión: solo educación.** Simula escenarios con los números del dueño (aporte, plazo, tasa), compara tipos de instrumento (CDT, fondos, ETF, dólares) con riesgos y costos, y muestra cuánto crece su inversión actual frente a la inflación. **No recomienda productos ni «qué comprar»**; para decisiones grandes sugiere un asesor autorizado.

**Umbrales** (retención objetivo, meses de colchón, tasas de referencia) salen de `docs/finanzas/` con fuente y fecha, verificados a noviembre de 2026. Lo que no se pueda verificar se dice.

## 6. Orden de construcción (rebanadas verticales)

| # | Rebanada | Resultado |
|---|---|---|
| 0 | Rama, reescritura por host, sesión | `finanzas.localhost` abre una pantalla vacía y protegida |
| 1 | Bancolombia ahorros: cargar, validar, guardar, calcular | Sube un extracto y ve ingreso, gasto y retención |
| 2 | Calendario de caja y proyección a 60 días (a mano) | Ve qué días del próximo mes se queda sin caja |
| 3 | Global66 y Amex, parejas internas, etiquetas | Los números descuentan lo que mueve entre sus cuentas |
| 4 | Sueldo propio, sobres y metas | Sabe cuánto gastar y cómo repartir |
| 5 | Coach diario, semanal y mensual | Avisos con sus cifras |
| 6 | Rappi, PayPal y cuenta empresarial | Panorama completo |
| 7 | Copia cifrada y PWA | Respaldo propio y app en el celular |

El orden de las rebanadas 2 y 3 se confirma con el dueño. La base de conocimiento (`docs/finanzas/`) se arma en paralelo.

## 7. Pruebas y verificación

- Pruebas primero, con `node --test` como el resto del repo.
- Cada lector con extractos sintéticos; el cuadre de saldos (incluido un extracto roto que debe rechazarse); detección de internos; cada fórmula con casos de resultado conocido.
- Antes de publicar: `npm run lint` y `npm run build` sin errores, y comprobar la URL en vivo.

## 8. Fuera de la v1

Conexión bancaria automática, ejecutar operaciones o mover dinero, tiendas de apps, y llamadas a modelos de lenguaje.

## 9. Riesgos

- **Parseo de PDF:** punto más frágil. Mitigación: lectura por coordenadas, validación de saldos y, si una fuente exporta CSV/Excel, usar eso.
- **Publicación accidental:** un error de configuración expondría datos. Mitigación: sesión desde la rebanada 0 y datos solo en el navegador.
- **Datos reales en un repo público:** prohibido; fixtures sintéticos y perfil local ignorado por git.
- **Cifras de impuestos y tasas:** parámetros editables y marcados «por verificar» hasta confirmarlos.

## 10. Pendientes del dueño (no bloquean la rebanada 1)

- Extractos de las demás cuentas (desbloqueados).
- Qué reutilizar de sus otros proyectos (carpetas o repos).
- Porcentaje de impuestos confirmado con su contador.
