// Sprites frontales de 1.ª generación (Amarillo, Rojo/Azul y sus hacks), desde la ROM del usuario.
//
// - Cada especie guarda en sus datos (28 bytes) el tamaño del dibujo y el puntero al frente; el banco depende
//   del n.º interno de la especie (tramos fijos del juego). Se prueban los bancos y se queda el que da un
//   dibujo válido del tamaño indicado.
// - Compresión propia de 1.ª gen (dos planos de bits con RLE, codificación delta y XOR), según el
//   descompresor documentado por la comunidad (pret/pokered).
// - Colores: tabla de paleta por especie (n.º de Pokédex) y tabla de paletas de Super Game Boy.
import { nuevoConjunto, fondoTransparente, rgb15 } from './sprites-comun.js';

const BANCO = 0x4000;
const T1 = Array.from({ length: 16 }, (_, i) => (2 << i) - 1);
const T2 = [
  [0x0, 0x1, 0x3, 0x2, 0x7, 0x6, 0x4, 0x5, 0xf, 0xe, 0xc, 0xd, 0x8, 0x9, 0xb, 0xa],
  [0xf, 0xe, 0xc, 0xd, 0x8, 0x9, 0xb, 0xa, 0x0, 0x1, 0x3, 0x2, 0x7, 0x6, 0x4, 0x5],
];

/** Descomprime un dibujo de 1.ª gen. Devuelve { w, h (teselas), planos: [Uint8Array, Uint8Array] } o null */
export function descomprimir1(d, o) {
  let byte = o, bit = 7;
  const fin = Math.min(d.length, o + 0x1000);
  const leerBit = () => { if (byte >= fin) throw new Error('fin'); const v = (d[byte] >> bit) & 1; if (--bit < 0) { bit = 7; byte++; } return v; };
  const leerInt = n => { let v = 0; for (let i = 0; i < n; i++) v = (v << 1) | leerBit(); return v; };
  try {
    const filasT = leerInt(4), cols = leerInt(4);
    if (!filasT || !cols || filasT > 7 || cols > 7) return null;
    const sx = filasT * 8, sy = cols, size = sx * sy;
    const orden = leerBit();
    const rams = [null, null];
    const llenar = () => {
      const g = [];
      let modo = leerBit();
      while (g.length < size * 4) {
        if (!modo) {
          let i = 0;
          while (leerBit()) { i++; if (i > 15) throw new Error('rle'); }
          const n = T1[i] + leerInt(i + 1);
          for (let k = 0; k < n; k++) g.push(0);
        } else {
          for (;;) { const b = leerInt(2); if (!b) break; g.push(b); if (g.length >= size * 4) break; }
        }
        modo ^= 1;
      }
      if (g.length > size * 4) throw new Error('largo');
      // Desentrelazado y paso a bytes
      const l = [];
      for (let y = 0; y < sy; y++) for (let x = 0; x < sx; x++) { let i = 4 * y * sx + x; for (let j = 0; j < 4; j++) { l.push(g[i]); i += sx; } }
      const out = new Uint8Array(size);
      for (let i = 0; i < size; i++) out[i] = (l[4 * i] << 6) | (l[4 * i + 1] << 4) | (l[4 * i + 2] << 2) | l[4 * i + 3];
      return out;
    };
    const r1 = orden, r2 = orden ^ 1;
    rams[r1] = llenar();
    let modo = leerBit();
    if (modo) modo += leerBit();
    rams[r2] = llenar();
    const decod = ram => {
      for (let x = 0; x < sx; x++) {
        let b = 0;
        for (let y = 0; y < sy; y++) {
          const i = y * sx + x;
          let hi = (ram[i] >> 4) & 15, lo = ram[i] & 15;
          hi = T2[b][hi]; b = hi & 1;
          lo = T2[b][lo]; b = lo & 1;
          ram[i] = (hi << 4) | lo;
        }
      }
    };
    const xor = (a, b) => { for (let i = 0; i < b.length; i++) b[i] ^= a[i]; };
    if (modo === 0) { decod(rams[0]); decod(rams[1]); }
    else if (modo === 1) { decod(rams[r1]); xor(rams[r1], rams[r2]); }
    else { decod(rams[r2]); decod(rams[r1]); xor(rams[r1], rams[r2]); }
    return { w: cols, h: filasT, planos: rams };
  } catch { return null; }
}

// Planos en columnas de 8 píxeles de ancho (bytes de arriba abajo, columna a columna) a índices de color
function dibujar(p) {
  const W = p.w * 8, H = p.h * 8, o = new Uint8Array(W * H);
  for (let c = 0; c < p.w; c++) for (let y = 0; y < H; y++) {
    const i = c * H + y, a = p.planos[0][i], b = p.planos[1][i];
    for (let x = 0; x < 8; x++) o[y * W + c * 8 + x] = ((a >> (7 - x)) & 1) | (((b >> (7 - x)) & 1) << 1);
  }
  return fondoTransparente(o, W, H);
}

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
function buscar(d, patron) {
  for (let i = 0; i + patron.length <= d.length; i++) { let ok = true; for (let k = 0; k < patron.length && ok; k++) ok = patron[k] < 0 || d[i + k] === patron[k]; if (ok) return i; }
  return -1;
}

function paletas(d) {
  // Paleta de cada especie (por n.º de Pokédex): verde ×3, rojo ×3, cian ×3, verde (Caterpie)…
  const mp = buscar(d, [-1, 0x16, 0x16, 0x16, 0x12, 0x12, 0x12, 0x13, 0x13, 0x13, 0x16]);
  // Tabla de paletas de Super Game Boy: 8 bytes por paleta, casi todas empiezan por blanco
  let sp = -1;
  for (let i = 0; i + 8 * 40 < d.length && sp < 0; i++) {
    let ok = true;
    for (let k = 0; k < 40 && ok; k++) ok = d[i + k * 8] === 0xff && d[i + k * 8 + 1] === 0x7f;
    if (ok) sp = i;
  }
  return mp >= 0 && sp >= 0 ? { mp, sp } : null;
}

/** @param g resultado de abrirGB; entradas [{ id, numero (Pokédex), interno }] */
export function extraerSprites1(d, g, entradas) {
  const pal = paletas(d);
  const c = nuevoConjunto();
  // Tramos de n.º interno de cada banco de dibujos (iguales en Rojo/Azul y Amarillo); se confirma el banco
  const tramo = i => (i < 0x1f ? 0 : i < 0x4a ? 1 : i < 0x74 ? 2 : i < 0x99 ? 3 : 4);
  const datosDe = e => {
    const st = e.numero === 151 && g.o.mew != null && g.o.mew >= 0 ? g.o.mew : g.o.stats + (e.numero - 1) * 28;
    const dim = d[st + 10];
    return { w: dim >> 4, h: dim & 15, p: u16(d, st + 11), clave: e.numero === 151 ? 'mew' : tramo(e.interno) };
  };
  const probar = (x, b) => { const r = descomprimir1(d, b * BANCO + x.p - BANCO); return r && ((r.w === x.w && r.h === x.h) || (r.w === x.h && r.h === x.w)) ? r : null; };
  // Banco de cada tramo: el que da dibujos válidos para más especies del tramo
  const porTramo = new Map();
  for (const e of entradas) { const x = datosDe(e); if (x.p >= 0x4000 && x.p < 0x8000) { if (!porTramo.has(x.clave)) porTramo.set(x.clave, []); porTramo.get(x.clave).push(x); } }
  const bancos = new Map();
  for (const [clave, lista] of porTramo) {
    const muestra = lista.length > 6 ? [0, 1, 2, Math.floor(lista.length / 2), lista.length - 2, lista.length - 1].map(i => lista[i]) : lista;
    let mejor = -1, max = 0;
    for (let b = 1; b < d.length / BANCO; b++) { const n = muestra.filter(x => probar(x, b)).length; if (n > max) { max = n; mejor = b; } }
    if (mejor > 0 && max >= Math.ceil(muestra.length / 2)) bancos.set(clave, mejor);
  }
  for (const e of entradas) {
    try {
      const x = datosDe(e), b = bancos.get(x.clave);
      if (b == null) continue;
      const r = probar(x, b);
      if (!r) continue;
      let colores = [[255, 255, 255], [168, 168, 168], [84, 84, 84], [0, 0, 0]];
      if (pal) { const id = d[pal.mp + e.numero], o = pal.sp + id * 8; colores = [0, 1, 2, 3].map(k => rgb15(u16(d, o + k * 2))); }
      c.añadir(e.id, x.w * 8, x.h * 8, [dibujar(r)], colores, colores);
    } catch { /* sin sprite */ }
  }
  return c.fin();
}
