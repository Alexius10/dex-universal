// Sprites del juego activo. Vienen de la ROM del usuario y se guardan solo en este navegador
// (base de datos aparte de los paquetes, para que nunca se exporten ni se compartan con ellos).

const DB = 'dex-universal-sprites', STORE = 'sprites', TAM = 4608 + 64;

export const sprites = $state({ id: null, conjunto: null, web: null });
const cache = new Map();
let crudo = null; // el conjunto tal cual, sin envolver (para volver a guardarlo)

function abrir() {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE, { keyPath: 'id' });
    r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error);
  });
}

export async function guardarSprites(id, conjunto) {
  activar(id, conjunto);
  try {
    const db = await abrir();
    await new Promise((ok, mal) => { const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put({ id, ...conjunto }); t.oncomplete = ok; t.onerror = () => mal(t.error); });
  } catch { /* sin almacenamiento: solo esta sesión */ }
}

export async function cargarSprites(id) {
  if (sprites.id === id) return;
  let c = null;
  try {
    const db = await abrir();
    c = await new Promise((ok, mal) => { const r = db.transaction(STORE).objectStore(STORE).get(id); r.onsuccess = () => ok(r.result ?? null); r.onerror = () => mal(r.error); });
  } catch { c = null; }
  activar(id, c);
}

export async function borrarSprites(id) {
  if (sprites.id === id) activar(null, null);
  try { const db = await abrir(); db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id); } catch { /* nada */ }
}

function activar(id, conjunto) {
  cache.clear();
  crudo = conjunto; sprites.id = id; sprites.conjunto = conjunto ? { formato: conjunto.formato ?? 1, indice: conjunto.indice, datos: conjunto.datos, anims: conjunto.anims ?? {}, objetos: conjunto.objetos ?? null } : null;
}

/** v1.48: icono de un objeto sacado de la ROM (24×24, centrado en 30×30 como los de internet), o null */
export function urlObjeto(id) {
  const c = sprites.conjunto?.objetos, e = c?.indice[id];
  if (!e) return null;
  const clave = `obj:${id}`;
  if (cache.has(clave)) return cache.get(clave);
  const [off, w, h] = e, d = c.datos, img = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = d[off + 96 + i]; if (v === 255) continue; img.data[i * 4] = d[off + v * 3]; img.data[i * 4 + 1] = d[off + v * 3 + 1]; img.data[i * 4 + 2] = d[off + v * 3 + 2]; img.data[i * 4 + 3] = 255; }
  const cv = document.createElement('canvas'); cv.width = cv.height = 30; cv.getContext('2d').putImageData(img, 3, 3);
  const u = cv.toDataURL('image/png'); cache.set(clave, u); return u;
}

/** Añade los iconos de objetos a los sprites ya guardados de un juego */
export async function guardarIconos(id, objetos) {
  if (sprites.id !== id || !sprites.conjunto) return;
  await guardarSprites(id, { ...crudo, objetos });
}

/** Animación del sprite: { n (fotogramas), secuencia [[fotograma, duración en 1/60 s]] } o null */
export function animSprite(id, idBase = null) {
  const c = sprites.conjunto;
  if (!c || c.formato !== 2) return null;
  const k = c.indice[id] ? id : idBase;
  const e = k && c.indice[k];
  if (!e || e[3] < 2) return null;
  return { n: e[3], secuencia: c.anims[k] ?? [...Array(e[3])].map((_, i) => [i, 30]) };
}

// Formato 2: paletas RGB y fotogramas de índices (255 = transparente). Recorte común a todos los fotogramas.
function url2(c, id, variocolor, f) {
  const [off, w, h, n] = c.indice[id], d = c.datos;
  const clave = `${id}${variocolor ? '*' : ''}#${f}`;
  if (cache.has(clave)) return cache.get(clave);
  let caja = cache.get(id + '@');
  if (!caja) {
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (let k = 0; k < n; k++) { const b = off + 96 + k * w * h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[b + y * w + x] !== 255) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
    if (x1 < 0) { cache.set(clave, null); return null; }
    const lado = Math.max(32, Math.max(x1 - x0, y1 - y0) + 3);
    caja = { lado, sx: Math.round((x0 + x1) / 2 - lado / 2), sy: Math.round((y0 + y1) / 2 - lado / 2) };
    cache.set(id + '@', caja);
  }
  const po = off + (variocolor ? 48 : 0), b = off + 96 + Math.min(f, n - 1) * w * h;
  const img = new ImageData(w, h);
  for (let i = 0; i < w * h; i++) { const v = d[b + i]; if (v === 255) continue; img.data[i * 4] = d[po + v * 3]; img.data[i * 4 + 1] = d[po + v * 3 + 1]; img.data[i * 4 + 2] = d[po + v * 3 + 2]; img.data[i * 4 + 3] = 255; }
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').putImageData(img, 0, 0);
  const out = document.createElement('canvas'); out.width = out.height = caja.lado;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(cv, -caja.sx, -caja.sy); // el lienzo recorta lo que sobra (sin rectángulos de origen fuera de la imagen)
  const u = out.toDataURL('image/png');
  cache.set(clave, u);
  return u;
}

// Teselas de 8x8 en mapeo 1D: bloques de 64x64, 32x64, 64x32 y 32x32
const POS = (() => {
  const p = [];
  for (const [bx, by, tw, th] of [[0, 0, 8, 8], [64, 0, 4, 8], [0, 64, 8, 4], [64, 64, 4, 4]])
    for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) p.push([bx + tx * 8, by + ty * 8]);
  return p;
})();

/** URL (data:) del sprite de una especie o forma, o null si el juego activo no tiene sprites para ella. */
export function urlSprite(id, variocolor = false, idBase = null, fotograma = 0) {
  const c = sprites.conjunto;
  if (!c || !id) return null;
  let h = c.indice[id];
  if (h == null && idBase) { h = c.indice[idBase]; id = idBase; }
  if (h == null) return null;
  if (c.formato === 2) return url2(c, id, variocolor, fotograma);
  const clave = id + (variocolor ? '*' : '');
  if (cache.has(clave)) return cache.get(clave);
  const d = c.datos, off = h * TAM, po = off + 4608 + (variocolor ? 32 : 0);
  const pal = [];
  for (let k = 0; k < 16; k++) { const v = d[po + 2 * k] | (d[po + 2 * k + 1] << 8); pal.push([((v & 31) * 255 / 31) | 0, (((v >> 5) & 31) * 255 / 31) | 0, (((v >> 10) & 31) * 255 / 31) | 0]); }
  const img = new ImageData(96, 96);
  let x0 = 96, y0 = 96, x1 = 0, y1 = 0;
  POS.forEach(([tx, ty], t) => {
    for (let i = 0; i < 64; i++) {
      const b = d[off + t * 32 + (i >> 1)], v = i & 1 ? b >> 4 : b & 15;
      if (!v) continue;
      const x = tx + (i & 7), y = ty + (i >> 3), q = (y * 96 + x) * 4;
      img.data[q] = pal[v][0]; img.data[q + 1] = pal[v][1]; img.data[q + 2] = pal[v][2]; img.data[q + 3] = 255;
      if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y;
    }
  });
  if (x1 < x0) { cache.set(clave, null); return null; }
  // Recorte cuadrado centrado en el dibujo, para que todos se vean a un tamaño parecido
  const lado = Math.max(48, Math.max(x1 - x0, y1 - y0) + 3), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = 96;
  cv.getContext('2d').putImageData(img, 0, 0);
  const out = document.createElement('canvas'); out.width = out.height = lado;
  const g = out.getContext('2d'); g.imageSmoothingEnabled = false;
  g.drawImage(cv, -Math.round(cx - lado / 2), -Math.round(cy - lado / 2));
  const u = out.toDataURL('image/png');
  cache.set(clave, u);
  return u;
}
