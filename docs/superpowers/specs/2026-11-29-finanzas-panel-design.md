# Finanzas, rebanada 2: perfil, calendario de caja y panel

Fecha: 2026-11-29 · Rama: `feat/finanzas-panel` (desde `main`) · Estado: spec para revisión del dueño · Amplía `2026-11-28-finanzas-design.md` (§4 «Calendario de caja», §5 «Coach»).

> **Este documento es público y no lleva datos personales.** Los ejemplos usan cifras inventadas. El perfil real del dueño vive en `docs/finanzas/perfil.local.json`, ignorado por git.

## 1. Propósito y éxito

El dueño quiere abrir la app y ver, ya cargado con su información, un informe fácil de leer: cuánto tiene, cuánto debe, qué le deben, qué días del próximo mes se queda sin caja y qué hacer al respecto, con colores, paneles, gráficos y consejos.

**Éxito de la rebanada 2:** el dueño importa un archivo de perfil con un clic, y en la misma pantalla ve (1) cuatro cifras clave, (2) una proyección de su saldo líquido día a día durante 60 días que marca en rojo los días negativos y le deja activar o desactivar cobros y mover la fecha de uno para ver qué cambia, (3) sus próximos pagos, (4) la retención de cada mes cuando haya extractos cargados, y (5) tres consejos con color que salen de sus propias cifras. El perfil nunca sale de su navegador ni entra a git.

## 2. Decisiones

- **Perfil importable, no código.** El repo es público; los datos personales no pueden ir en el código. Un archivo JSON local, generado en el computador del dueño, se importa con un botón y se guarda en IndexedDB. También se puede exportar de vuelta.
- **Sin dependencias nuevas.** Los gráficos son componentes SVG propios (línea con área y barras), con el diseño del sitio. Así el panel pesa poco y se controla cada detalle.
- **El panel no inventa fechas ni montos.** Un cobro sin fecha no entra a la proyección: se lista aparte como «sin fecha». Todo monto estimado se marca como estimado.
- **El dólar es un dato del perfil** (`tasaUsd`), editable a mano, y se muestra como «referencia». No hay llamadas externas.
- **Saldo líquido** = suma de las cuentas de tipo `liquida` (en COP; las de USD convertidas con `tasaUsd`). Las cuentas `empresa` e `inversion` no cuentan como líquidas por defecto (la plata de la empresa no es del dueño para gastar).
- **Dinero en centavos enteros** dentro del código (como en la rebanada 1); el JSON usa pesos enteros para que sea fácil de leer y editar.
- Esta rebanada **no** lee los PDF de Global66 ni Amex, no descuenta transferencias internas, no calcula sobres ni sueldo propio (rebanadas 3 en adelante). La retención por mes sigue avisando que incluye lo que se mueve entre cuentas propias.

## 3. Perfil (esquema v1)

```json
{
  "version": 1,
  "fecha": "2026-11-28",
  "tasaUsd": 4000,
  "cuentas": [
    { "id": "ahorros", "nombre": "Cuenta de ahorros", "tipo": "liquida", "moneda": "COP", "saldo": 500000 },
    { "id": "dolares", "nombre": "Cuenta en dólares", "tipo": "liquida", "moneda": "USD", "saldo": 100 },
    { "id": "empresa", "nombre": "Cuenta empresarial", "tipo": "empresa", "moneda": "COP", "saldo": 1000000 }
  ],
  "tarjetas": [
    { "id": "tarjeta1", "nombre": "Tarjeta uno", "diaPago": 5, "deudaCOP": 800000, "deudaUSD": 20, "gastoMensualCOP": 600000 }
  ],
  "obligaciones": [
    { "id": "alquiler", "nombre": "Alquiler", "monto": 1000000, "moneda": "COP", "dia": 1, "cadaMeses": 1 },
    { "id": "agua", "nombre": "Agua", "monto": 150000, "moneda": "COP", "dia": 15, "cadaMeses": 2 }
  ],
  "cobros": [
    { "id": "cobro1", "nombre": "Pago de una plataforma", "monto": 500, "moneda": "USD", "fecha": "2026-12-21", "fechaMin": "2026-12-20", "fechaMax": "2026-12-25", "montoMin": 400, "estado": "esperado", "nota": "Ciclo mensual; paga entre el 20 y el 25" },
    { "id": "cobro2", "nombre": "Préstamo a un familiar", "monto": 1000000, "moneda": "COP", "fecha": null, "estado": "esperado" }
  ]
}
```

Reglas de validación (`validarPerfil`, errores en español con la ruta del campo):
- `version` debe ser 1; `fecha` (día en que se escribió el perfil) es `AAAA-MM-DD` válida. Máximo 1 MB. Solo se leen los campos conocidos; lo demás se ignora. `gastoMensualCOP` de una tarjeta es opcional y, si está, no puede ser negativo.
- `tipo` de cuenta ∈ `liquida | empresa | inversion`. `moneda` ∈ `COP | USD`. Montos y saldos son números finitos; los saldos de una cuenta líquida pueden ser negativos (sobregiro), los montos de obligaciones y cobros son positivos.
- `dia` entre 1 y 31 (si el mes no tiene ese día, cae en el último). `cadaMeses` 1 o 2 (cada dos meses cae en los meses que marque `mesInicio`, opcional, 1–12; sin él, el mes se ancla a la `fecha` del perfil —la primera ocurrencia desde esa fecha y luego una de cada dos—, para que no cambie según el día en que se abra el panel).
- `fecha` en formato `AAAA-MM-DD` válido o `null`. Opcionales: `fechaMin` y `fechaMax` (rango en que el pago puede llegar; deben cumplir `fechaMin ≤ fecha ≤ fechaMax`), `montoMin` (lo mínimo que se espera cobrar si el ciclo aún no cerró; positivo y ≤ `monto`) y `nota` (texto, máximo 200 caracteres). `estado` ∈ `esperado | confirmado | cobrado`; un cobro `cobrado` no entra a la proyección (ya está en el saldo).
- `id` únicos dentro de su lista.
- Un perfil inválido **no se guarda**: se muestra la lista de errores y se conserva el perfil anterior.

Archivos: `docs/finanzas/perfil.ejemplo.json` (inventado, versionado) y `docs/finanzas/perfil.local.json` (real, ignorado por git: `*.local.json`).

## 4. Motor de proyección (`lib/proyeccion.js`, puro)

`proyectar(perfil, hoy, opciones) → { dias[], eventos[], peorDia, diasEnRojo, primerDiaRojo, sinFecha[], vencidos[], sinEstimar[], cobros[] }`, donde `cobros[]` dice cómo se trató cada cobro pendiente (`contado`, `apagado`, `sinFecha`, `vencido` o `fuera`) con el monto y la fecha realmente usados (modo prudente y fecha movida incluidos)

- `hoy` es una fecha `AAAA-MM-DD` que se pasa de afuera (nunca `Date.now()` dentro del motor). `opciones.dias` (por defecto 60), `opciones.cobros` (qué cobros están activos y su fecha, para los controles del panel) y `opciones.prudente` (si es `true`, los cobros que traen `montoMin` entran con ese monto y no con el esperado).
- **Saldo inicial:** suma de cuentas líquidas en centavos de COP.
- **Eventos de salida:** cada obligación en su día (y mes, si es bimestral); cada tarjeta en su `diaPago`: la primera vez cobra la `deuda` actual (COP más USD convertidos); las veces siguientes dentro del horizonte usan `gastoMensualCOP` de la tarjeta si el perfil lo trae y, si no, **no se proyectan** y se avisa «sin estimar» en el panel.
- **Eventos de entrada:** cada cobro activo con fecha, en esa fecha (USD convertidos con `tasaUsd`). Un cobro con fecha anterior a `hoy` y estado `esperado` o `confirmado` se trata como «vencido»: no entra a la proyección y se lista como tal.
- **Salida de cada día:** saldo al cierre. Varios eventos el mismo día se suman.
- `peorDia` = día de menor saldo; `diasEnRojo` = cuántos días tienen saldo < 0; `primerDiaRojo` o `null`.
- Los consejos de «qué hacer» salen de `cobros[]`: son candidatos los cobros que la proyección **no** cuenta (apagados, sin fecha, vencidos o fuera del horizonte) y los que llegan después del peor día. Un cobro ya contado antes del peor día está dentro del hueco y no se recomienda.

## 5. Consejos (`lib/consejos.js`, puro)

`consejos(proy, perfil, retenciones) → [{ tipo: "ojo" | "hacer" | "bien", texto }]` con el tono del sitio (de tú, directo).

- **Ojo** (rojo): si hay días en rojo: «El {fecha} tu saldo cae a {monto}: salen {X} en {n} días y tienes {Y}». Si no hay: no se muestra.
- **Qué hacer** (ámbar): si hay hueco: el menor monto de un cobro esperado, ya sea de una persona o de una marca, que lo cubre y su fecha necesaria; si ninguno alcanza solo, suma los dos más grandes; si no hay cobros con qué cubrirlo, dice cuánto falta. No recomienda productos financieros.
- **Bien** (verde): el mejor mes de retención entre los extractos cargados, o, sin extractos, un aviso para subir uno. Nunca felicita una retención negativa.
- Los textos nombran cobros y personas tal como están en el perfil; los montos siempre se redondean y se formatean en pesos (`formatoCOP`).

## 6. Panel (interfaz)

Diseño del sitio (rojo #E10600, papel cuadriculado, tipografía del sitio), primero teléfono, una columna en móvil y dos en escritorio. Sin modo oscuro en esta rebanada. Orden de arriba a abajo:

1. **Cuatro cifras:** líquido hoy, tarjetas por pagar, por cobrar (en COP, con los USD convertidos) y peor día proyectado (rojo si es negativo).
2. **Tu caja en 60 días:** gráfico de línea SVG con área (azul si el saldo es positivo, rojo si es negativo), con una casilla por cada cobro esperado, un deslizador para la fecha de cada cobro que traiga rango (`fechaMin`–`fechaMax`), un interruptor «Ser prudente» (usa `montoMin`) y el texto «Peor día: {fecha} · {n} días en rojo». Pasar el dedo o el cursor muestra el saldo de ese día. Los cobros sin fecha se listan debajo, no se grafican.
3. **Próximos pagos:** lista ordenada por fecha de lo que sale en los próximos 30 días.
4. **Cuentas, tarjetas y por cobrar:** tarjetas pequeñas con su saldo o deuda; el estado de cada cobro con una etiqueta (esperado, confirmado, vencido, sin fecha).
5. **Retención por mes:** barras (azul positivo, rojo negativo) de los meses con extractos cargados, con el aviso de que todavía incluye movimientos entre cuentas propias.
6. **Tres consejos con color.**
7. **Extractos y perfil:** el cargador de extractos de la rebanada 1 se mueve aquí, junto a «Cargar perfil», «Descargar perfil» y «Borrar todo».

Sin perfil cargado, el panel muestra solo el paso «Carga tu perfil» y el cargador de extractos. Accesibilidad: cada gráfico lleva `role="img"` con descripción y un resumen de texto; el color nunca es el único indicador (los días en rojo también llevan etiqueta y texto).

## 7. Seguridad y privacidad

- Todo `/finanzas` sigue exigiendo sesión, y cada página comprueba la sesión por su cuenta.
- El perfil se lee en el navegador con `FileReader`, se valida y se guarda en IndexedDB; **nunca** se envía al servidor. No se ejecuta nada del archivo (solo `JSON.parse` y la validación). Los textos del perfil se muestran siempre como texto, nunca como HTML.
- `.gitignore` agrega `*.local.json`. El repo es público: ningún perfil real, extracto o cifra personal entra a un commit, un PR o una prueba.

## 8. Pruebas

Pruebas primero con `node --test`:
- `perfil.test.js`: validación (válido, cada error por campo, límite de tamaño, ids repetidos, fechas imposibles, `cobrado` fuera de la proyección).
- `proyeccion.test.js`: saldo inicial con USD; obligación mensual y bimestral; día 31 en mes corto; pago de tarjeta con deuda en dos monedas; varios eventos el mismo día; cobro activo vs inactivo; cobro sin fecha y vencido; peor día y días en rojo; horizonte; año bisiesto y cambio de año.
- `consejos.test.js`: sin hueco, con hueco cubierto por un cobro, con hueco que ningún cobro cubre; sin extractos.
- Verificación manual en el navegador con un perfil de ejemplo (inventado) y, en local, el real: que los números del panel coincidan con el cálculo a mano.

## 9. Orden de construcción

| # | Pieza | Resultado |
|---|---|---|
| 2a | `perfil.js`, `proyeccion.js`, `consejos.js` y sus pruebas | Motor probado, sin interfaz |
| 2b | Perfil en IndexedDB, importar, descargar y borrar, `perfil.ejemplo.json` | Se carga y se guarda un perfil |
| 2c | Cuatro cifras y gráfico de proyección con controles | La pantalla central del panel |
| 2d | Próximos pagos, cuentas y por cobrar, retención por mes, consejos | El panel completo |
| 2e | Mover el cargador de extractos, pulido y verificación; generar el perfil real del dueño en su PC | Listo para usar |

## 10. Fuera de esta rebanada

Lectura de extractos de Global66, Amex, Rappi y PayPal; descuento de transferencias internas; etiquetas personal/negocio; sobres y sueldo propio; coach diario y semanal; PWA; modo oscuro.

## 11. Riesgos

- **Fechas de cobro inciertas:** son lo que más mueve la proyección. Mitigación: los controles para activarlas y moverlas, y el texto «fechas por confirmar».
- **Gasto futuro de tarjetas desconocido:** mitigación: `gastoMensual` opcional y aviso «sin estimar» en vez de inventar.
- **Mucho SVG propio:** riesgo de errores de dibujo. Mitigación: funciones puras que calculan las coordenadas y se prueban; el dibujo solo las pinta.
- **Perfil desactualizado:** los saldos del perfil son una foto del día en que se escribió. El panel muestra «perfil del {fecha}» y la fecha de `hoy`.
