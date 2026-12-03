// Sprites frontales de 2.ª generación (Cristal y sus hacks; Oro/Plata sin animación), desde la ROM del usuario.
//
// - Tabla de punteros de imágenes: 6 bytes por especie (banco, puntero) frente y espalda. En Cristal el banco
//   guardado se suma a 0x36. Se localiza por estructura: la espalda de cada especie mide 6×6 teselas.
// - Imágenes comprimidas con el LZ propio de Game Boy de 2.ª gen. En Cristal el frente lleva al final las
//   teselas extra que usan los fotogramas de su animación.
// - Paletas: tabla de 8 bytes por especie (2 colores normales y 2 variocolor; blanco y negro son fijos);
//   se localiza por el código que la usa (ld l,a / ld h,0 / add hl,hl ×3 / ld bc,tabla).
// - Animación (Cristal): punteros de animación, «idle», máscaras y fotogramas. Un fotograma es
//   [n.º de máscara, teselas…]: la máscara dice qué teselas del dibujo base se sustituyen.
import { nuevoConjunto, fondoTransparente, rgb15 } from './sprites-comun.js';

const BANCO = 0x4000;

const inv = b => { let r = 0; for (let i = 0; i < 8; i++) if (b & (1 << i)) r |= 1 << (7 - i); return r; };
const INV = Uint8Array.from({ length: 256 }, (_, b) => inv(b));

/** Descompresor LZ de 2.ª generación. Devuelve null si los datos no tienen sentido. */
export function lz2(d, o, max = 0x2000) {
  const out = [];
  let i = o;
  while (i < d.length) {
    const c = d[i++];
    if (c === 0xff) return Uint8Array.from(out);
    let cmd, n;
    if (c >> 5 === 7) { cmd = (c >> 2) & 7; n = (((c & 3) << 8) | d[i++]) + 1; }
    else { cmd = c >> 5; n = (c & 31) + 1; }
    if (out.length + n > max) return null;
    if (cmd === 0) { for (let k = 0; k < n; k++) out.push(d[i++]); }
    else if (cmd === 1) { const v = d[i++]; for (let k = 0; k < n; k++) out.push(v); }
    else if (cmd === 2) { const a = d[i++], b = d[i++]; for (let k = 0; k < n; k++) out.push(k & 1 ? b : a); }
    else if (cmd === 3) { for (let k = 0; k < n; k++) out.push(0); }
    else if (cmd <= 6) {
      let p;
      if (d[i] & 0x80) { p = out.length - (d[i] & 0x7f) - 1; i++; } else { p = (d[i] << 8) | d[i + 1]; i += 2; }
      if (p < 0 || p >= out.length) return null;
      for (let k = 0; k < n; k++) {
        const q = cmd === 6 ? p - k : p + k;
        if (q < 0 || q >= out.length) return null;
        out.push(cmd === 5 ? INV[out[q]] : out[q]);
      }
    } else return null;
  }
  return null;
}

const ptr = (d, o) => d[o] | (d[o + 1] << 8);

function tablaPics(d) {
  for (const fix of [0x36, 0]) {
    const real = (b, p) => ((b + fix) & 0xff) * BANCO + p - BANCO;
    for (let t = 0; t + 6 * 251 <= d.length; t++) {
      let ok = true;
      for (let i = 0; i < 4 && ok; i++) {
        const e = t + i * 6, p1 = ptr(d, e + 1), p2 = ptr(d, e + 4);
        ok = p1 >= 0x4000 && p1 < 0x8000 && p2 >= 0x4000 && p2 < 0x8000 && real(d[e], p1) < d.length && real(d[e + 3], p2) < d.length;
      }
      if (!ok) continue;
      // La espalda de las primeras especies debe descomprimirse en 6×6 teselas exactas
      for (let i = 0; i < 4 && ok; i++) { const e = t + i * 6, b = lz2(d, real(d[e + 3], ptr(d, e + 4)), 0x400); ok = !!b && b.length === 576; }
      if (ok) return { t, real };
    }
  }
  return null;
}

function tablaPaletas(d, stats) {
  const cands = [];
  for (let o = 0; o + 11 < d.length; o++) {
    if (d[o] !== 0x6f || d[o + 1] !== 0x26 || d[o + 2] !== 0 || d[o + 3] !== 0x29 || d[o + 4] !== 0x29 || d[o + 5] !== 0x29 || d[o + 6] !== 0x01 || d[o + 9] !== 0x09) continue;
    const p = ptr(d, o + 7);
    if (p < 0x4000 || p >= 0x8000) continue;
    cands.push(Math.floor(o / BANCO) * BANCO + p - BANCO);
  }
  // La de Pokémon casi nunca tiene blanco o negro puros entre sus colores (la de entrenadores sí)
  let mejor = null, min = Infinity;
  for (const c of cands) {
    if (c + 252 * 8 > d.length) continue;
    let n = 0;
    for (let s = 1; s <= 251; s++) for (let k = 0; k < 4; k++) { const v = ptr(d, c + s * 8 + 2 * k); if (v === 0x7fff || v === 0) n++; }
    if (n < min) { min = n; mejor = c; }
  }
  return min < 100 ? mejor : null;
}

/** Tablas de animación de Cristal: tres tablas de 251 punteros crecientes en el mismo banco y la de fotogramas */
function tablasAnim(d) {
  const tramos = [];
  for (let o = 0; o + 502 <= d.length;) {
    let n = 0, prev = -1;
    while (n < 251) { const v = ptr(d, o + n * 2); if (v < 0x4000 || v >= 0x8000 || (prev >= 0 && (v <= prev || v - prev > 0x200))) break; prev = v; n++; }
    if (n === 251) { tramos.push(o); o += 502; } else o++;
  }
  for (const a of tramos) {
    const b = Math.floor(a / BANCO);
    const mismos = tramos.filter(x => Math.floor(x / BANCO) === b);
    if (mismos.length < 3) continue;
    const [anim, idle, mascaras] = mismos;
    // Fotogramas: al principio del banco siguiente; 251 punteros que reinician una vez (cambian de banco)
    const f = (b + 1) * BANCO;
    let corte = -1, ok = true;
    for (let i = 0; i < 251 && ok; i++) {
      const v = ptr(d, f + i * 2);
      if (v < 0x4000 || v >= 0x8000) ok = false;
      else if (i && v < ptr(d, f + (i - 1) * 2)) { if (corte >= 0) ok = false; else corte = i; }
    }
    if (ok) return { banco: b, anim, idle, mascaras, fotos: f, corte: corte < 0 ? 251 : corte };
  }
  return null;
}

// Teselas 2 bpp (16 bytes cada una) de un dibujo en columnas de w×h teselas, con sustituciones
function dibujar(teselas, w, h, cambios = null) {
  const W = w * 8, H = h * 8, o = new Uint8Array(W * H);
  for (let k = 0; k < w * h; k++) {
    const id = cambios?.get(k) ?? k, base = id * 16;
    if (base + 16 > teselas.length) continue;
    const tx = Math.floor(k / h) * 8, ty = (k % h) * 8;
    for (let r = 0; r < 8; r++) {
      const lo = teselas[base + r * 2], hi = teselas[base + r * 2 + 1];
      for (let x = 0; x < 8; x++) o[(ty + r) * W + tx + x] = ((lo >> (7 - x)) & 1) | (((hi >> (7 - x)) & 1) << 1);
    }
  }
  return fondoTransparente(o, W, H);
}

/** Secuencia de la animación: [[fotograma, duración]], resolviendo las repeticiones del script */
function secuencia(d, o) {
  const cmds = [];
  for (let i = o; i < o + 200; ) {
    const c = d[i];
    if (c === 0xff) break;
    cmds.push([c, d[i + 1]]); i += 2;
  }
  const out = [];
  let rep = 0;
  for (let k = 0, pasos = 0; k < cmds.length && pasos < 300; pasos++) {
    const [c, v] = cmds[k];
    if (c === 0xfe) { rep = v; k++; }
    else if (c === 0xfd) { if (rep > 0) { rep--; k = v; } else k++; }
    else if (c < 0xf0) { out.push([c, Math.max(1, v)]); k++; }
    else k++;
  }
  return out;
}

/** @param d ROM completa; stats: posición de la tabla de datos de especie (32 bytes por especie);
 *  entradas [{ id, indice (n.º de especie), forma }] */
export function extraerSprites2(d, stats, entradas) {
  const P = tablaPics(d), pal = tablaPaletas(d, stats);
  if (!P || pal == null) return null;
  const A = tablasAnim(d);
  const c = nuevoConjunto();
  for (const e of entradas) {
    if (e.forma || e.indice < 1 || e.indice > 251) continue;
    try {
      const s = e.indice, dim = d[stats + (s - 1) * 32 + 17], w = dim & 15, h = dim >> 4;
      if (w < 1 || h < 1 || w > 7 || h > 7) continue;
      const ent = P.t + (s - 1) * 6;
      const t = lz2(d, P.real(d[ent], ptr(d, ent + 1)));
      if (!t || t.length < w * h * 16) continue;
      const fot = [dibujar(t, w, h)];
      let anim = null;
      if (A && s !== 201) try {
        const bA = A.banco * BANCO - BANCO;
        const mask = bA + ptr(d, A.mascaras + (s - 1) * 2), lm = Math.ceil((w * h) / 8);
        const bf = (A.banco + (s - 1 < A.corte ? 1 : 2)) * BANCO - BANCO;
        const lista = bf + ptr(d, A.fotos + (s - 1) * 2);
        const primero = bf + ptr(d, lista);
        const nF = Math.min(40, Math.max(0, (primero - lista) / 2));
        for (let f = 0; f < nF; f++) {
          const fo = bf + ptr(d, lista + f * 2), m = d[fo], cambios = new Map();
          let q = fo + 1;
          for (let k = 0; k < w * h; k++) if (d[mask + m * lm + (k >> 3)] & (1 << (k & 7))) cambios.set(k, d[q++]);
          if ([...cambios.values()].some(id => (id + 1) * 16 > t.length)) throw new Error('fotograma raro');
          fot.push(dibujar(t, w, h, cambios));
        }
        const sec = secuencia(d, bA + ptr(d, A.anim + (s - 1) * 2)).filter(([f]) => f < fot.length);
        if (sec.length) anim = [[0, 50], ...sec, [0, 70]];
      } catch { fot.length = 1; anim = null; }
      const po = pal + s * 8, col = k => rgb15(ptr(d, po + k * 2));
      const pn = [[255, 255, 255], col(0), col(1), [0, 0, 0]], ps = [[255, 255, 255], col(2), col(3), [0, 0, 0]];
      c.añadir(e.id, w * 8, h * 8, anim ? fot : [fot[0]], pn, ps, anim);
    } catch { /* sin sprite */ }
  }
  return c.fin();
}
