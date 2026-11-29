import { test } from "node:test";
import assert from "node:assert/strict";
import { mensajeErrorPdf } from "./errores-pdf.js";

test("PDF con contraseña: mensaje que dice qué hacer", () => {
  assert.match(mensajeErrorPdf({ name: "PasswordException" }), /contraseña/);
});
test("archivo que no es PDF", () => {
  assert.match(mensajeErrorPdf({ name: "InvalidPDFException" }), /no es un PDF/);
});
test("cualquier otro error (o ninguno) da un mensaje genérico, sin romper", () => {
  assert.equal(mensajeErrorPdf(new Error("x")), "No pude leer este PDF.");
  assert.equal(mensajeErrorPdf(undefined), "No pude leer este PDF.");
});
