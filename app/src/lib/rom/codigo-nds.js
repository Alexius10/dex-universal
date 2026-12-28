// v1.53: modificar el código de un juego de DS (arm9 y overlays) y añadir código propio.
// - arm9 y overlays: si vienen comprimidos se guardan descomprimidos (el cargador del juego lo admite).
// - Código propio: va en la ITCM (memoria rápida de 32 KB en 0x01FF8000), que los juegos dejan casi vacía. El arm9 lleva una lista
//   de trozos que se copian al arrancar; se alarga el de la ITCM y el juego lo coloca solo.
// - El arm9 crece en su sitio (0x4000): lo que hubiera justo detrás (tabla de overlays y archivos) se pasa al final de la ROM.
import { u16, u32, descomprimirCodigo } from './nds.js';
import { w32 } from './nds-escritura.js';

const FIN_ITCM = 0x2000000; // la ITCM se ve en 0x01FF8000-0x01FFFFFF
const MAGIA = [0x21, 0x06, 0xc0, 0xde];

/** Posición de los parámetros de arranque del arm9 (justo antes de la marca 0xDEC00621) */
function parametros(a) {
  const r = [];
  for (let i = 0; i + 8 <= Math.min(a.length, 0x4000); i += 4) if (MAGIA.every((b, k) => a[i + k] === b) && a[i + 4] === 0xde && a[i + 5] === 0xc0 && a[i + 6] === 0x06 && a[i + 7] === 0x21) r.push(i - 28);
  if (r.length !== 1) throw new Error('no se reconoce el arranque del juego');
  return r[0];
}

/** Dónde está en el arm9 lo que en el juego queda en la dirección dir (código normal o ITCM/DTCM); null si no está */
export function aOffset9(a, dir, base = 0x2000000) {
  let p; try { p = parametros(a); } catch { return null; }
  const datos = u32(a, p + 8) - base;
  if (dir >= base && dir < base + datos) return dir - base;
  for (const x of trozos(a, p, base).l) if (dir >= x.dest && dir < x.dest + x.tam) return x.en + dir - x.dest;
  return null;
}
/** Lista de trozos que el arranque copia a su memoria. Cada ficha tiene 12 bytes (destino, tamaño, ceros) en 4.ª generación y 16 (destino,
 *  tamaño, iniciadores, ceros) en Negro y Blanco (v1.86): se distingue porque los tamaños tienen que cuadrar justo con el principio de la lista */
function trozos(a, m, base) {
  const ini = u32(a, m) - base, fin = u32(a, m + 4) - base, datos = u32(a, m + 8) - base;
  for (const paso of [12, 16]) {
    if ((fin - ini) % paso || fin > a.length) continue;
    const l = []; let q = datos;
    for (let o = ini; o < fin; o += paso) { l.push({ dest: u32(a, o), tam: u32(a, o + 4), bss: u32(a, o + paso - 4), en: q }); q += u32(a, o + 4); }
    if (q === ini && l.length) return { m, datos, ini, l, paso };
  }
  return { m, datos, ini, l: [], paso: 0 };
}

/** R: romEditable(buffer). Los cambios se quedan en memoria hasta cerrar(). */
export function codigoNDS(R) {
  const { rom } = R, h = o => u32(rom, o), base9 = h(0x28);
  let a9 = null, a9Tocado = false; const ovs = new Map();
  const arm9 = () => { if (!a9) { const o = h(0x20); a9 = descomprimirCodigo(rom.slice(o, o + h(0x2c))); if (a9.length !== h(0x2c)) w32(a9, parametros(a9) + 20, 0); } return a9; };
  const entrada = id => { for (let o = h(0x50), i = 0; i < h(0x54); i += 32) if (u32(rom, o + i) === id) return o + i; throw new Error(`no existe el overlay ${id}`); };
  function overlay(id) {
    if (!ovs.has(id)) {
      const e = entrada(id), comp = !!(rom[e + 0x1f] & 1), d = R.leerId(u32(rom, e + 0x18));
      ovs.set(id, { d: comp ? descomprimirCodigo(d) : d, ram: u32(rom, e + 4), comp, tocado: false });
    }
    return ovs.get(id);
  }
  const autoload = () => {
    const a = arm9(), r = trozos(a, parametros(a), base9);
    if (!r.l.length) throw new Error('no se reconoce la lista de memoria del juego');
    return r;
  };
  /** Primera dirección libre de la ITCM (tras el trozo del arm9 y los overlays que se cargan en ella) y bytes que quedan */
  function itcmLibre() {
    const s = autoload().l.find(x => x.dest >= 0x1ff8000 && x.dest < FIN_ITCM);
    if (!s) throw new Error('el juego no usa la memoria rápida');
    let p = s.dest + s.tam + s.bss;
    for (let o = h(0x50), i = 0; i < h(0x54); i += 32) { const r = u32(rom, o + i + 4); if (r >= 0x1ff8000 && r < FIN_ITCM) p = Math.max(p, r + u32(rom, o + i + 8) + u32(rom, o + i + 12)); }
    p = (p + 31) & ~31;
    return { dir: p, quedan: FIN_ITCM - p };
  }
  /** Añade código o datos a la ITCM; devuelve su dirección. hacer(dir) → bytes (para código que depende de dónde queda) */
  function reservar(hacer) {
    const { dir, quedan } = itcmLibre(), b = Uint8Array.from(typeof hacer === 'function' ? hacer(dir) : hacer);
    if (b.length > quedan) throw new Error('no queda memoria para más código');
    const a = arm9(), { m, datos, ini, l, paso } = autoload(), k = l.findIndex(x => x.dest >= 0x1ff8000 && x.dest < FIN_ITCM);
    const tam = (dir - l[k].dest + b.length + 31) & ~31, mas = tam - l[k].tam;
    const n = new Uint8Array(a.length + mas), corte = l[k].en + l[k].tam;
    n.set(a.subarray(0, corte)); n.set(b, l[k].en + dir - l[k].dest); n.set(a.subarray(corte), corte + mas);
    w32(n, ini + mas + k * paso + 4, tam); w32(n, ini + mas + (k + 1) * paso - 4, 0);
    w32(n, m, base9 + ini + mas); w32(n, m + 4, base9 + ini + mas + l.length * paso);
    if (datos > l[k].en) throw new Error('no se reconoce la lista de memoria del juego');
    a9 = n; a9Tocado = true;
    return dir;
  }
  /** Escribe bytes en una dirección de memoria del arm9 (id null) o de un overlay */
  function poner(id, dir, bytes) {
    const d = id == null ? arm9() : overlay(id).d, o = dir - (id == null ? base9 : overlay(id).ram);
    if (!(o >= 0 && o + bytes.length <= d.length)) throw new Error('dirección fuera del código');
    d.set(bytes, o);
    if (id == null) a9Tocado = true; else overlay(id).tocado = true;
  }
  function cerrar() {
    for (const [id, o] of ovs) if (o.tocado) {
      R.escribirId(u32(rom, entrada(id) + 0x18), o.d); const e = entrada(id); // después: al escribir, la tabla puede cambiar de sitio (v1.79)
      if (o.comp) { R.marcar(e + 0x1c, 4); w32(rom, e + 0x1c, u32(rom, e + 0x1c) & ~0x1000000); }
    }
    if (a9Tocado) R.escribirArm9(a9);
  }
  return { base9, arm9, overlay, itcmLibre, reservar, poner, cerrar };
}

/** Salto de una instrucción ARM (b) o Thumb (bl) entre dos direcciones */
export const bARM = (de, a, enlaza = false) => { const v = ((enlaza ? 0xeb000000 : 0xea000000) | (((a - de - 8) >> 2) & 0xffffff)) >>> 0; return [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]; };
export function blThumb(de, a, aARM = false) {
  const d = (aARM ? (a - ((de + 4) & ~3)) : a - (de + 4));
  if (d < -0x400000 || d > 0x3ffffe) throw new Error('salto fuera de alcance');
  const x = 0xf000 | ((d >> 12) & 0x7ff), y = (aARM ? 0xe800 : 0xf800) | ((d >> 1) & 0x7ff);
  return [x & 255, x >> 8, y & 255, y >> 8];
}

// ---- Textos de 4.ª generación: cada banco se abre como listas de códigos; lo que no se toca queda igual
export function abrirTextos4(d) {
  const n = u16(d, 0), sem = u16(d, 2), clave = (sem * 0x2fd) & 0xffff, l = [];
  for (let i = 0; i < n; i++) {
    const k2 = (clave * (i + 1)) & 0xffff, rk = (k2 | (k2 << 16)) >>> 0, off = (u32(d, 4 + i * 8) ^ rk) >>> 0, ln = (u32(d, 8 + i * 8) ^ rk) >>> 0;
    let k = (0x91bd3 * (i + 1)) & 0xffff; const c = [];
    for (let j = 0; j < ln; j++) { c.push(u16(d, off + j * 2) ^ k); k = (k + 0x493d) & 0xffff; }
    l.push(c);
  }
  return { sem, l };
}
export function cerrarTextos4({ sem, l }) {
  const clave = (sem * 0x2fd) & 0xffff, total = 4 + l.length * 8 + l.reduce((t, c) => t + c.length * 2, 0), o = new Uint8Array(total);
  const p16 = (q, v) => { o[q] = v & 255; o[q + 1] = (v >> 8) & 255; };
  p16(0, l.length); p16(2, sem);
  let q = 4 + l.length * 8;
  l.forEach((c, i) => {
    const k2 = (clave * (i + 1)) & 0xffff, rk = (k2 | (k2 << 16)) >>> 0;
    w32(o, 4 + i * 8, (q ^ rk) >>> 0); w32(o, 8 + i * 8, (c.length ^ rk) >>> 0);
    let k = (0x91bd3 * (i + 1)) & 0xffff;
    for (const v of c) { p16(q, v ^ k); q += 2; k = (k + 0x493d) & 0xffff; }
  });
  return o;
}
