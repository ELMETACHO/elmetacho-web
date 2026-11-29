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
