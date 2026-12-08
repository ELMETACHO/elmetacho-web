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
