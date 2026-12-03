// Biblioteca de juegos base: ROMs que el usuario ha cargado y quiere conservar en ESTE dispositivo
// para crear hacks sin volver a elegir el archivo. Nunca se suben ni se exportan.
// Datos: sistema de archivos privado del navegador (OPFS) si existe; si no, IndexedDB (Blob).
// Fichas (nombre, juego, tamaño…): IndexedDB.

const DB = 'dex-universal-roms';

function abrir() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('fichas', { keyPath: 'crc' }); r.result.createObjectStore('datos'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
  });
}
const tx = async (store, modo, f) => {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(store, modo), r = f(t.objectStore(store));
    t.oncomplete = () => { ok(r?.result); db.close(); }; t.onerror = () => { mal(t.error); db.close(); }; t.onabort = () => { mal(t.error ?? new Error('Operación cancelada')); db.close(); };
  });
};

async function carpeta() {
  try { return navigator.storage?.getDirectory ? await navigator.storage.getDirectory() : null; } catch { return null; }
}
const nombreArchivo = crc => `rom-${crc}.bin`;

/** Lista de ROMs guardadas: [{ crc, juego, archivo, tamano, fecha, donde }] */
export async function listarRoms() {
  try { return ((await tx('fichas', 'readonly', s => s.getAll())) ?? []).sort((a, b) => b.fecha - a.fecha); } catch { return []; }
}

/** Guarda una ROM. crc: texto hexadecimal de 8 cifras. */
export async function guardarRom(file, { crc, juego }) {
  try { await navigator.storage?.persist?.(); } catch { /* sin persistencia */ }
  const est = await navigator.storage?.estimate?.().catch(() => null);
  if (est?.quota && est.usage != null && est.quota - est.usage < file.size * 1.1) throw new Error('No hay espacio suficiente en este dispositivo para guardar la ROM.');
  let donde = 'idb';
  const dir = await carpeta();
  if (dir) {
    try {
      const fh = await dir.getFileHandle(nombreArchivo(crc), { create: true });
      if (fh.createWritable) { const w = await fh.createWritable(); await w.write(file); await w.close(); donde = 'opfs'; }
    } catch { donde = 'idb'; }
  }
  if (donde === 'idb') await tx('datos', 'readwrite', s => s.put(new Blob([file]), crc));
  const ficha = { crc, juego, archivo: file.name, tamano: file.size, fecha: Date.now(), donde };
  await tx('fichas', 'readwrite', s => s.put(ficha));
  return ficha;
}

/** Devuelve la ROM guardada como File, o null si ya no está */
export async function leerRomGuardada(crc) {
  const ficha = await tx('fichas', 'readonly', s => s.get(crc)).catch(() => null);
  if (!ficha) return null;
  try {
    let blob = null;
    if (ficha.donde === 'opfs') { const dir = await carpeta(); blob = dir ? await (await dir.getFileHandle(nombreArchivo(crc))).getFile() : null; }
    else blob = await tx('datos', 'readonly', s => s.get(crc));
    if (!blob || blob.size !== ficha.tamano) return null;
    return new File([blob], ficha.archivo, { type: 'application/octet-stream' });
  } catch { return null; }
}

export async function borrarRom(crc) {
  try { const dir = await carpeta(); await dir?.removeEntry(nombreArchivo(crc)); } catch { /* no estaba */ }
  await tx('datos', 'readwrite', s => s.delete(crc)).catch(() => {});
  await tx('fichas', 'readwrite', s => s.delete(crc)).catch(() => {});
}
