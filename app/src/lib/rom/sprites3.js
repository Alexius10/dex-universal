// Sprites frontales de 3.ª generación (Rojo Fuego/Verde Hoja, Esmeralda y sus hacks), desde la ROM del usuario.
// Tablas de 8 bytes por especie { puntero a datos LZ77, tamaño o paleta, etiqueta }: se localizan por su
// estructura (la etiqueta es el número de especie; en la paleta variocolor, número + 500).
// Esmeralda tiene además una tabla con 2 fotogramas por especie (64×128): se usa para animar.
import { lz10, teselas4, rgb15, nuevoConjunto } from './sprites-comun.js';

function tablas(d) {
  const u32 = o => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0, u16 = o => d[o] | (d[o + 1] << 8);
  const ptr = o => { const p = u32(o) - 0x08000000; return p >= 0 && p < d.length ? p : -1; };
  const r = { frente: null, anim: null, pal: null, palS: null };
  for (let t = 0; t + 8 * 30 < d.length; t += 4) {
    let ok = true, shiny = false;
    for (let i = 1; i <= 25 && ok; i++) {
      const e = t + i * 8, p = ptr(e);
      if (p < 0 || d[p] !== 0x10) { ok = false; break; }
      const tg = u16(e + 4), tg2 = u16(e + 6);
      if (tg === i + 500) shiny = true; else if (tg !== i && tg2 !== i) ok = false;
    }
    if (!ok) continue;
    const p = ptr(t + 8), tam = d[p + 1] | (d[p + 2] << 8) | (d[p + 3] << 16);
    if (tam === 32) { if (shiny) r.palS ??= t; else r.pal ??= t; }
    else if (tam === 4096) r.anim ??= t;
    else if (tam === 2048) r.frente ??= t;
    t += 8 * 380;
  }
  return r;
}

/** @param entradas [{ id, indice (n.º de especie en la ROM), forma }] */
export function extraerSprites3(d, entradas) {
  const T = tablas(d);
  if ((T.frente == null && T.anim == null) || T.pal == null) return null;
  const u32 = o => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
  const ptr = o => { const p = u32(o) - 0x08000000; return p >= 0 && p < d.length ? p : -1; };
  const paleta = (t, i) => { const p = lz10(d, ptr(t + i * 8)); return [...Array(16)].map((_, k) => rgb15(p[2 * k] | (p[2 * k + 1] << 8))); };
  const c = nuevoConjunto();
  for (const e of entradas) {
    if (e.forma) continue;
    try {
      const t = T.anim ?? T.frente, g = lz10(d, ptr(t + e.indice * 8));
      const n = T.anim != null && g.length >= 4096 ? 2 : 1, fot = [];
      for (let k = 0; k < n; k++) fot.push(teselas4(g, 64, 64, k * 2048));
      const pn = paleta(T.pal, e.indice), ps = T.palS != null ? paleta(T.palS, e.indice) : pn;
      c.añadir(e.id, 64, 64, fot, pn, ps, n > 1 ? [[0, 70], [1, 22], [0, 12], [1, 22]] : null);
    } catch { /* sin sprite */ }
  }
  return c.fin();
}
