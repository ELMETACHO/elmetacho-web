// almacen-idb.js — los movimientos viven en IndexedDB del navegador del dueño; el servidor nunca los ve.
const NOMBRE = "finanzas", VERSION = 1, STORE = "movimientos";

function abrir() {
  return new Promise((resolver, rechazar) => {
    const q = indexedDB.open(NOMBRE, VERSION);
    q.onupgradeneeded = () => q.result.createObjectStore(STORE, { keyPath: "clave" });
    q.onsuccess = () => resolver(q.result);
    q.onerror = () => rechazar(q.error);
  });
}
const promesa = (req) => new Promise((resolver, rechazar) => { req.onsuccess = () => resolver(req.result); req.onerror = () => rechazar(req.error); });
const terminar = (tx) => new Promise((resolver, rechazar) => { tx.oncomplete = resolver; tx.onerror = tx.onabort = () => rechazar(tx.error); });

export async function leerMovimientos() {
  const db = await abrir();
  try { return await promesa(db.transaction(STORE).objectStore(STORE).getAll()); } finally { db.close(); }
}
export async function guardarMovimientos(lista) {
  const db = await abrir();
  try {
    const tx = db.transaction(STORE, "readwrite");
    for (const m of lista) tx.objectStore(STORE).put(m);
    await terminar(tx);
  } finally { db.close(); }
}
export async function borrarTodo() {
  const db = await abrir();
  try {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    await terminar(tx);
  } finally { db.close(); }
}
