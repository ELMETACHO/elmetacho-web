import { formatoMillones } from "../lib/dinero.js";
import { fechaCorta } from "../lib/fechas.js";

function Cifra({ titulo, valor, rojo }) {
  return (
    <div className={`rounded-lg p-3 ${rojo ? "bg-red-50 text-red-800" : "bg-black/5"}`}>
      <p className="text-xs opacity-70">{titulo}</p>
      <p className="whitespace-nowrap text-xl font-semibold tabular-nums sm:text-2xl">{valor}</p>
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
