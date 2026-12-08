// errores-pdf.js — mensajes claros para los fallos al abrir un PDF (los extractos de Global66 vienen con contraseña).
export function mensajeErrorPdf(err) {
  const nombre = err?.name ?? "";
  if (nombre === "PasswordException") return "Este PDF tiene contraseña. Quítasela (o abre uno «unlocked») y vuelve a subirlo.";
  if (nombre === "InvalidPDFException") return "Este archivo no es un PDF válido.";
  return "No pude leer este PDF.";
}
