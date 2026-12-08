// dmatico.com/automatizar — conectar Instagram (misma lógica que mlabs/automatizar, con la marca DMático).
import Link from "next/link";
import { DmaticoFooter, DmaticoHeader, base } from "../marca.jsx";
import { DMATICO_APP } from "../../mlabs/lib/sitios.js";

export const metadata = {
  title: { absolute: "Empieza con DMático · Automatiza tus comentarios de Instagram" },
  description: "Conecta tu Instagram y DMático responde los comentarios con palabra clave y manda tu link por DM. 7 días gratis.",
  alternates: { canonical: "https://dmatico.com/automatizar" },
  openGraph: { title: "Empieza con DMático", url: "https://dmatico.com/automatizar", siteName: "DMático", type: "website" },
};

const ERRORES = {
  cancelado: "No se conectó tu cuenta: cancelaste el permiso en Instagram.",
  state: "No se conectó tu cuenta: la sesión venció. Intenta otra vez.",
  codigo: "No se conectó tu cuenta. Intenta otra vez en un momento.",
  personal: "Tu cuenta de Instagram es personal. Pásala a profesional (empresa o creador) y que sea pública, y vuelve a intentar.",
};

const formatoCop = (v) => v.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export default async function Automatizar({ searchParams }) {
  const motivo = (await searchParams)?.error;
  // Solo motivos propios del mapa; cualquier otro valor (incluido __proto__) da el mensaje genérico.
  const error = typeof motivo !== "string" || motivo === "" ? null : Object.hasOwn(ERRORES, motivo) ? ERRORES[motivo] : ERRORES.codigo;
  const precio = Number.parseInt(process.env.MLABS_PRECIO, 10);
  const b = await base();
  return (
    <main>
      <DmaticoHeader />
      <div className="d-ancho d-caja">
        <span className="d-kicker">7 días gratis</span>
        <h1 className="d-h2" style={{ marginTop: 14 }}>Conecta tu <em>Instagram</em></h1>
        <p className="d-intro" style={{ marginBottom: 18 }}>
          Te conectas con el botón oficial de Instagram (nunca nos das tu contraseña). Después eliges tus palabras clave,
          tus respuestas y tus links en tu panel.
        </p>
        <ul className="d-beneficios" style={{ gridTemplateColumns: "1fr", marginBottom: 22 }}>
          <li>Necesitas una cuenta profesional (empresa o creador) y pública.</li>
          <li>{precio > 0 ? `7 días gratis, después ${formatoCop(precio)} al mes con Mercado Pago.` : "7 días gratis, después una mensualidad con Mercado Pago."} Cancelas cuando quieras. Los 7 días gratis son solo la primera vez que conectas una cuenta.</li>
        </ul>
        {error && <p role="alert" className="d-alerta">{error}</p>}
        {/* El inicio de sesión corre en el dominio registrado en Meta (mlabs.elmetacho.com hasta que DMATICO_URL apunte a dmatico.com). */}
        <a href={`${DMATICO_APP}/api/mlabs/instagram/entrar`} className="d-btn d-ig" style={{ marginTop: 12 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/marca/instagram-glyph.png" alt="" width={28} height={28} />
          Iniciar sesión con Instagram
        </a>
        <p style={{ fontSize: 14, color: "#5b5b5b", marginTop: 16 }}>
          Al continuar aceptas los <Link href={`${b}/terminos`}>términos</Link> y la <Link href={`${b}/privacidad`}>política de privacidad</Link>.
        </p>
      </div>
      <DmaticoFooter />
    </main>
  );
}
