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
