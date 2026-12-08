// almacen-idb.js — movimientos y perfil viven en IndexedDB del navegador del dueño; el servidor nunca los ve.
const NOMBRE = "finanzas", VERSION = 2, MOV = "movimientos", PER = "perfil";

function abrir() {
  return new Promise((resolver, rechazar) => {
    const q = indexedDB.open(NOMBRE, VERSION);
    q.onupgradeneeded = () => {
      const db = q.result;
      if (!db.objectStoreNames.contains(MOV)) db.createObjectStore(MOV, { keyPath: "clave" });
      if (!db.objectStoreNames.contains(PER)) db.createObjectStore(PER, { keyPath: "id" });
    };
    q.onsuccess = () => resolver(q.result);
    q.onerror = () => rechazar(q.error);
    q.onblocked = () => rechazar(new Error("La base está abierta en otra pestaña: ciérrala y recarga."));
  });
}
const promesa = (req) => new Promise((resolver, rechazar) => { req.onsuccess = () => resolver(req.result); req.onerror = () => rechazar(req.error); });
const terminar = (tx) => new Promise((resolver, rechazar) => { tx.oncomplete = resolver; tx.onerror = tx.onabort = () => rechazar(tx.error); });

async function con(fn) {
  const db = await abrir();
  try { return await fn(db); } finally { db.close(); }
}

export const leerMovimientos = () => con((db) => promesa(db.transaction(MOV).objectStore(MOV).getAll()));
export const guardarMovimientos = (lista) => con(async (db) => {
  const tx = db.transaction(MOV, "readwrite");
  for (const m of lista) tx.objectStore(MOV).put(m);
  await terminar(tx);
});
export const borrarTodo = () => con(async (db) => {
  const tx = db.transaction(MOV, "readwrite");
  tx.objectStore(MOV).clear();
  await terminar(tx);
});

export const leerPerfil = () => con(async (db) => (await promesa(db.transaction(PER).objectStore(PER).get("actual")))?.crudo ?? null);
export const guardarPerfil = (crudo) => con(async (db) => {
  const tx = db.transaction(PER, "readwrite");
  tx.objectStore(PER).put({ id: "actual", crudo });
  await terminar(tx);
});
export const borrarPerfil = () => con(async (db) => {
  const tx = db.transaction(PER, "readwrite");
  tx.objectStore(PER).delete("actual");
  await terminar(tx);
});
