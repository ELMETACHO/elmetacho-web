// host.mjs — qué hosts muestran /finanzas. Lo usan next.config.mjs y su prueba.
export const FINANZAS_HOST_REGEX = "finanzas\\..*";
export const esHostFinanzas = (host) => new RegExp(`^(${FINANZAS_HOST_REGEX})$`).test(String(host ?? ""));
