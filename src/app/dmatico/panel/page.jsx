// dmatico.com/panel — panel de la marca; sin sesión vuelve a /automatizar. Reusa el panel de siempre (lógica y datos sin cambios).
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_MARCA, marcaDeSesion } from "../../mlabs/lib/automatizar/sesion.js";
import Panel from "../../mlabs/panel/Panel.jsx";
import { DmaticoFooter, DmaticoHeader, base } from "../marca.jsx";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Tu panel · DMático" }, robots: { index: false } };

// Fuera del componente: la regla de pureza de React no deja leer el reloj dentro del render.
const cuentaDeCookie = (v) => marcaDeSesion(v ?? null, process.env.MLABS_SESION_SECRETO, Date.now());

export default async function Pagina() {
  const cuenta = cuentaDeCookie((await cookies()).get(COOKIE_MARCA)?.value);
  if (!cuenta) redirect(`${await base()}/automatizar`);
  return (
    <main>
      <DmaticoHeader />
      <div className="d-ancho d-panel"><Panel /></div>
      <DmaticoFooter />
    </main>
  );
}
