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
  const [hoy] = useState(hoyLocal);   // «hoy» solo se muestra cuando ya cargó el perfil (en el navegador): no hay desajuste con el servidor
  const [crudo, setCrudo] = useState(undefined);   // undefined = cargando, null = sin perfil
  const [movs, setMovs] = useState(null);
  const [ajustes, setAjustes] = useState({});
  const [prudente, setPrudente] = useState(false);

  useEffect(() => {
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
