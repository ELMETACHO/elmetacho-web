// dmatico.com (y su vista previa en /dmatico): la automatización comentario → DM con marca propia (spec 2026-12-07).
import "./dmatico.css";

const URL = "https://dmatico.com";
const descripcion = "Cuando alguien comenta una palabra clave en tu Instagram, DMático le responde en público y le manda tu link por DM. 7 días gratis.";

export const metadata = {
  metadataBase: new globalThis.URL(URL),
  title: { default: "DMático · Tus comentarios de Instagram, respondidos solos", template: "%s · DMático" },
  description: descripcion,
  openGraph: { siteName: "DMático", locale: "es_CO", type: "website", description: descripcion },
  icons: { icon: "/marca/dmatico/icono.svg" },
};

export default function Layout({ children }) {
  return <div className="dmatico">{children}</div>;
}
