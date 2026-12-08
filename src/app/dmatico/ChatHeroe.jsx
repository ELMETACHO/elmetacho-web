"use client";
// Chat que flota sobre la foto del héroe: la persona escribe, DMático «escribe…» y responde con el link. Se repite.
import { useEffect, useState } from "react";

// [ms en que aparece cada estado]; el último reinicia la escena
const TIEMPOS = [600, 1700, 3300, 4600, 9000, 9600];

export default function ChatHeroe() {
  const [fase, setFase] = useState(4); // 4 = todo visible (sin animación / primer pintado)
  const [vuelta, setVuelta] = useState(0);
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const ts = [setTimeout(() => setFase(0), 0), ...TIEMPOS.map((t, i) => setTimeout(() => (i === TIEMPOS.length - 1 ? (setFase(0), setVuelta((v) => v + 1)) : setFase(i + 1)), t))];
    return () => ts.forEach(clearTimeout);
  }, [vuelta]);
  return (
    <div className={`d2-flotan${fase === 5 ? " d2-sale" : ""}`} aria-hidden="true">
      {fase >= 1 && fase <= 5 && <div className="d2-burb d2-mia d2-pop">¿Precio? 🙏</div>}
      {fase === 2 && <div className="d2-burb d2-escribe d2-pop"><span /><span /><span /></div>}
      {fase >= 3 && fase <= 5 && <div className="d2-burb d2-pop">¡Hola! 👋 Aquí tienes toda la info <span className="d2-boton">Ver precios</span></div>}
      {fase >= 4 && fase <= 5 && <div className="d2-burb d2-mia d2-pop">¡Gracias! 😍</div>}
    </div>
  );
}
