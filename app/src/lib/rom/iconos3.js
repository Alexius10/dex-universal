// v1.48: iconos de los objetos en 3.ª generación (Rojo Fuego/Verde Hoja, Esmeralda y sus hacks), desde la ROM del usuario.
// gItemIconTable: por objeto, puntero al dibujo (LZ77, 24×24 a 4 bpp = 288 bytes) y puntero a su paleta (LZ77, 32 bytes).
// Se localiza por esa estructura. Rubí y Zafiro no llevan iconos de objetos en la mochila.
import { lz10, teselas4, rgb15, nuevoConjunto } from './sprites-comun.js';

export function localizarIconos3(d) {
  const u32 = o => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
  const tam = o => { const p = u32(o) - 0x08000000; return p > 0 && p < d.length - 4 && d[p] === 0x10 ? d[p + 1] | (d[p + 2] << 8) | (d[p + 3] << 16) : -1; };
  const par = o => o + 8 <= d.length && tam(o) === 288 && tam(o + 4) === 32;
  for (let o = 0; o + 8 * 200 < d.length; o += 4) {
    if ((d[o + 3] !== 8 && d[o + 3] !== 9) || !par(o)) continue;
    let n = 0; while (n < 1024 && par(o + 8 * n)) n++;
    if (n >= 200) return { o, n };
    o += 8 * n;
  }
  return null;
}

/** indices: { n.º de objeto en la ROM: id }. Devuelve un conjunto de sprites (24×24) o null */
export function extraerIconos3(d, indices) {
  const t = localizarIconos3(d); if (!t) return null;
  const ptr = o => ((d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0) - 0x08000000;
  const c = nuevoConjunto();
  for (const [k, id] of Object.entries(indices ?? {})) {
    const i = Number(k); if (!id || !(i > 0) || i >= t.n) continue;
    try {
      const g = lz10(d, ptr(t.o + 8 * i)), p = lz10(d, ptr(t.o + 8 * i + 4));
      c.añadir(id, 24, 24, [teselas4(g, 24, 24)], [...Array(16)].map((_, j) => rgb15(p[2 * j] | (p[2 * j + 1] << 8))), null);
    } catch { /* sin icono */ }
  }
  return c.fin();
}
