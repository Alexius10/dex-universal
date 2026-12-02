// Sprites frontales de Pokémon en ROMs de 5.ª generación (Negro/Blanco, Negro 2/Blanco 2 y sus hacks).
// Se extraen en el dispositivo del usuario desde su propia ROM; nunca se publican ni se exportan con los paquetes.
//
// Archivo a/0/0/4: 20 archivos por entrada. +0 imagen frontal (NCGR comprimido LZ11, 96x96, 4 bpp),
// +18 paleta normal y +19 paleta variocolor (NCLR).
// Entradas: 0-649 especies; luego huevos y formas (tabla FORMAS). Hacks ampliados como Boundless Black 2
// añaden un bloque al final con las especies nuevas en el mismo orden que sus datos de especie.

import { u16, u32 } from './nds.js';

export const TAM_ENTRADA = 4608 + 64; // píxeles (en teselas) + 2 paletas de 16 colores

// Primera entrada de formas y [especie nacional, n.º de formas] en el orden del juego
const FORMAS = {
  bw: { inicio: 652, archivos: 14285, lista: [[201, 27], [351, 3], [386, 3], [412, 2], [413, 2], [421, 1], [422, 1], [423, 1], [479, 5], [487, 1], [492, 1], [550, 1], [555, 1], [585, 3], [586, 3], [648, 1], [649, 4]] },
  b2w2: { inicio: 685, archivos: 15065, lista: [[201, 27], [351, 3], [386, 3], [412, 2], [413, 2], [421, 1], [422, 1], [423, 1], [479, 5], [487, 1], [492, 1], [550, 1], [555, 1], [585, 3], [586, 3], [641, 1], [642, 1], [645, 1], [646, 2], [647, 1], [648, 1], [649, 4]] },
};

export function lz11(d) {
  if (d[0] !== 0x11) throw new Error('No es LZ11');
  let n = d[1] | (d[2] << 8) | (d[3] << 16), i = 4;
  if (n === 0) { n = u32(d, 4); i = 8; }
  const o = new Uint8Array(n);
  let p = 0;
  while (p < n) {
    const f = d[i++];
    for (let b = 0; b < 8 && p < n; b++) {
      if (!(f & (0x80 >> b))) { o[p++] = d[i++]; continue; }
      const t = d[i] >> 4;
      let len, disp;
      if (t === 0) { len = (((d[i] & 15) << 4) | (d[i + 1] >> 4)) + 0x11; disp = (((d[i + 1] & 15) << 8) | d[i + 2]) + 1; i += 3; }
      else if (t === 1) { len = (((d[i] & 15) << 12) | (d[i + 1] << 4) | (d[i + 2] >> 4)) + 0x111; disp = (((d[i + 2] & 15) << 8) | d[i + 3]) + 1; i += 4; }
      else { len = t + 1; disp = (((d[i] & 15) << 8) | d[i + 1]) + 1; i += 2; }
      if (disp > p) throw new Error('LZ11 corrupto');
      for (let k = 0; k < len && p < n; k++, p++) o[p] = o[p - disp];
    }
  }
  return o;
}

const buscar = (d, s) => {
  const c = [...s].map(x => x.charCodeAt(0));
  for (let i = 0; i + 4 <= d.length; i++) if (d[i] === c[0] && d[i + 1] === c[1] && d[i + 2] === c[2] && d[i + 3] === c[3]) return i;
  return -1;
};

function paleta(d, destino, off) {
  const p = d && buscar(d, 'TTLP');
  if (p == null || p < 0) return false;
  for (let k = 0; k < 16; k++) { const v = u16(d, p + 0x18 + 2 * k); destino[off + 2 * k] = v & 0xff; destino[off + 2 * k + 1] = v >> 8; }
  return true;
}

/**
 * @param archivos lista de archivos del NARC a/0/0/4
 * @param familia 'bw' | 'b2w2'
 * @param entradas [{ id, nacional, indice (n.º de especie en la ROM), forma, primerNuevo }]
 * @returns { indice: { id: hueco }, datos: Uint8Array } o null
 */
export function extraerSprites5(archivos, familia, entradas) {
  const T = FORMAS[familia];
  const total = archivos.length;
  const ampliado = total > T.archivos;
  const iniForma = new Map();
  let k = T.inicio;
  for (const [s, c] of T.lista) { iniForma.set(s, [k, c]); k += c; }
  // Las especies nuevas de un hack ampliado empiezan en el primer índice de especie > 649 con datos
  const nuevos = entradas.filter(e => !e.forma && e.indice > 649).map(e => e.indice);
  const primerNuevo = nuevos.length ? Math.min(...nuevos) : null;
  const archivoDe = e => {
    if (!e.forma) {
      if (e.indice <= 649) return e.indice * 20;
      if (ampliado && primerNuevo != null) { const a = T.archivos + (e.indice - primerNuevo) * 20; return a + 19 < total ? a : null; }
      return null;
    }
    const f = iniForma.get(e.nacional);
    if (!f || e.forma > f[1]) return null;
    return (f[0] + e.forma - 1) * 20;
  };
  const elegidas = [];
  for (const e of entradas) { const a = archivoDe(e); if (a != null && archivos[a]?.length) elegidas.push([e.id, a]); }
  if (!elegidas.length) return null;
  const datos = new Uint8Array(elegidas.length * TAM_ENTRADA), indice = {};
  let h = 0;
  for (const [id, a] of elegidas) {
    try {
      const g = archivos[a][0] === 0x11 ? lz11(archivos[a]) : archivos[a];
      const c = buscar(g, 'RAHC');
      if (c < 0 || g.length < c + 0x20 + 4608) continue;
      const off = h * TAM_ENTRADA;
      datos.set(g.subarray(c + 0x20, c + 0x20 + 4608), off);
      if (!paleta(archivos[a + 18], datos, off + 4608)) continue;
      if (!paleta(archivos[a + 19], datos, off + 4640)) datos.copyWithin(off + 4640, off + 4608, off + 4640);
      indice[id] = h++;
    } catch { /* entrada dañada: sin sprite */ }
  }
  return { indice, datos: datos.slice(0, h * TAM_ENTRADA) };
}
