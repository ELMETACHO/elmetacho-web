import { haySesion } from "./sesion-servidor.js";
import Entrar from "./Entrar.jsx";

export const metadata = { title: "Finanzas", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function FinanzasLayout({ children }) {
  const dentro = await haySesion();
  return <main className="mx-auto max-w-[480px] p-4">{dentro ? children : <Entrar />}</main>;
}
