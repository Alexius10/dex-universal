// Sprites frontales de 4.ª generación (Platino, HeartGold/SoulSilver y sus hacks), desde la ROM del usuario.
// NARC de gráficos: 6 archivos por especie (espalda hembra/macho, frente hembra/macho, paleta normal y variocolor).
// Cada frente es un NCGR de 160×80 (2 fotogramas de 80×80) cifrado; Platino y HG/SS lo cifran hacia delante,
// Diamante/Perla hacia atrás. Se prueba cuál deja el fondo vacío.
import { u16 } from './nds.js';
import { rgb15, nuevoConjunto, TRANSPARENTE } from './sprites-comun.js';

function descifrar(f) {
  const off = 0x30, n = (f.length - off) >> 1;
  if (n < 3200) return null;
  const w = new Uint16Array(n);
  for (let i = 0; i < n; i++) w[i] = u16(f, off + 2 * i);
  const ceros = x => { let z = 0; for (let i = 0; i < 64; i++) if (x[i] === 0) z++; return z; };
  const adelante = () => { const o = w.slice(); let s = o[0]; for (let i = 0; i < n; i++) { o[i] ^= s & 0xffff; s = (Math.imul(s, 0x41c64e6d) + 0x6073) >>> 0; } return o; };
  const atras = () => { const o = w.slice(); let s = o[n - 1]; for (let i = n - 1; i >= 0; i--) { o[i] ^= s & 0xffff; s = (Math.imul(s, 0x41c64e6d) + 0x6073) >>> 0; } return o; };
  let mejor = w, z = ceros(w);
  for (const c of [adelante(), atras()]) { const zc = ceros(c); if (zc > z) { mejor = c; z = zc; } }
  return new Uint8Array(mejor.buffer);
}

function paleta(f) {
  if (!f || f.length < 0x28 + 32) return null;
  return [...Array(16)].map((_, k) => rgb15(u16(f, 0x28 + 2 * k)));
}

function fotogramas(px) {
  const W = 160, fot = [];
  for (let k = 0; k < 2; k++) {
    const o = new Uint8Array(80 * 80);
    let vacio = true;
    for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
      const X = k * 80 + x, b = px[(y * W + X) >> 1], v = X & 1 ? b >> 4 : b & 15;
      o[y * 80 + x] = v || TRANSPARENTE;
      if (v) vacio = false;
    }
    if (!vacio) fot.push(o);
  }
  return fot;
}

/** @param archivos NARC de gráficos; entradas [{ id, indice, forma }] */
export function extraerSprites4(archivos, entradas) {
  const c = nuevoConjunto();
  for (const e of entradas) {
    if (e.forma) continue;
    const b = e.indice * 6;
    if (b + 5 >= archivos.length) continue;
    try {
      let fot = [];
      for (const k of [3, 2]) { const px = archivos[b + k]?.length ? descifrar(archivos[b + k]) : null; if (px) fot = fotogramas(px); if (fot.length) break; }
      const pn = paleta(archivos[b + 4]);
      if (!fot.length || !pn) continue;
      c.añadir(e.id, 80, 80, fot, pn, paleta(archivos[b + 5]) ?? pn, fot.length > 1 ? [[0, 70], [1, 20], [0, 10], [1, 20]] : null);
    } catch { /* sin sprite */ }
  }
  return c.fin();
}
