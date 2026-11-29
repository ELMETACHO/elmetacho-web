import { haySesion } from "./sesion-servidor.js";
import Panel from "./Panel.jsx";

export default async function Page() {
  if (!(await haySesion())) return null;   // sin sesión, ni siquiera se genera la página
  return <Panel />;
}
