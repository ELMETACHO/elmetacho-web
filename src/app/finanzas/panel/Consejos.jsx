const ESTILOS = {
  ojo: { titulo: "Ojo", clases: "border-red-200 bg-red-50 text-red-900" },
  hacer: { titulo: "Qué hacer", clases: "border-amber-200 bg-amber-50 text-amber-900" },
  bien: { titulo: "Bien", clases: "border-green-200 bg-green-50 text-green-900" },
};

export default function Consejos({ lista }) {
  if (lista.length === 0) return null;
  return (
    <section className="grid gap-2 md:grid-cols-3" aria-label="Consejos">
      {lista.map((c, i) => (
        <div key={i} className={`rounded-lg border p-3 ${ESTILOS[c.tipo].clases}`}>
          <p className="text-xs font-bold uppercase tracking-wide">{ESTILOS[c.tipo].titulo}</p>
          <p className="mt-1 text-sm">{c.texto}</p>
        </div>
      ))}
    </section>
  );
}
