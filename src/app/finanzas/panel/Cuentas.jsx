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
