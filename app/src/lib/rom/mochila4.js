// v1.59: objetos que ya están en la mochila al empezar una partida nueva en Platino (pret/pokeplatinum, src/bag.c).
// El juego prepara cada parte de la partida con una tabla (código, bloque, tamaño, función que la vacía). La función de la mochila se
// cambia por una propia (en la ITCM) que la vacía igual y después deja puestos los objetos de una lista. No toca partidas ya guardadas.
import { u16, u32 } from './nds.js';
import { blThumb } from './codigo-nds.js';

const TAM = { hgss: 0x79c }, TAM_SINNOH = 0x774; // tamaño de la mochila en la partida (v1.77: HeartGold y SoulSilver)
// bolsillo del objeto (en sus datos) → dónde empieza y cuántos caben
const SITIOS = { 0: [0, 165], 1: [0x51c, 40], 2: [0x6bc, 15], 3: [0x35c, 100], 4: [0x5bc, 64], 5: [0x4ec, 12], 6: [0x6f8, 30], 7: [0x294, 50] };
const SITIOS_HG = { 0: [0, 165], 1: [0x520, 40], 2: [0x6c0, 24], 3: [0x35c, 101], 4: [0x5c0, 64], 5: [0x4f0, 12], 6: [0x720, 30], 7: [0x294, 50] };
const sitios = C => (C.juego === 'hgss' ? SITIOS_HG : SITIOS);
const CODIGO = [0x10, 0xb5, 0x04, 0x1c, 0, 0, 0, 0, 0x05, 0xa1, 0x4a, 0x88, 0x00, 0x2a, 0x06, 0xd0, 0x08, 0x88, 0x00, 0x19, 0x02, 0x80, 0x8a, 0x88, 0x42, 0x80, 0x89, 0x1d, 0xf5, 0xe7, 0x10, 0xbd];

function localizar(C) {
  const a = C.arm9(), B = C.base9; let r = null;
  for (let i = 0; i + 16 <= a.length; i += 4) {
    const p = u32(a, i + 8) - 1 - B;
    if (!(p >= 0 && p + 4 <= a.length) || p & 1 || a[p + 1] !== 0x48 || u16(a, p + 2) !== 0x4770) continue;
    const l = ((p + 4) & ~3) + a[p] * 4;
    if (l + 4 > a.length || u32(a, l) !== (TAM[C.juego] ?? TAM_SINNOH)) continue;
    if (r) throw new Error('no se reconoce la mochila de la partida');
    r = i + 12;
  }
  if (r == null) throw new Error('no se reconoce la mochila de la partida');
  return r;
}

/** Lista que ya lleva la ROM: [[bolsillo, índice, cantidad]] y la función original. desplazar: dirección → posición en el arm9 */
function actual(C, aOffset) {
  const p = localizar(C), a = C.arm9(), f = u32(a, p);
  if (!(f >= 0x1ff8000 && f < 0x2000000)) return { p, original: f - 1, lista: [] };
  const o = aOffset(a, f - 1, C.base9);
  if (o == null || CODIGO.some((x, k) => (k < 4 || k > 7) && a[o + k] !== x)) throw new Error('la mochila al empezar la cambia otra herramienta');
  const x = u16(a, o + 4), y = u16(a, o + 6); let v = ((x & 0x7ff) << 12) | ((y & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000;
  const lista = [];
  for (let q = o + 32; u16(a, q + 2); q += 6) lista.push([+Object.entries(sitios(C)).find(([, [ini, n]]) => u16(a, q) >= ini && u16(a, q) < ini + n * 4)[0], u16(a, q + 2), u16(a, q + 4)]);
  return { p, original: f - 1 + 8 + v, lista };
}
export const leerMochila4 = (C, aOffset) => actual(C, aOffset).lista;

/** Deja puesta la lista completa: [[bolsillo, índice, cantidad]]. Devuelve false si ya era esa */
export function darAlEmpezar4(C, aOffset, nuevos) {
  const { p, original, lista } = actual(C, aOffset), l = [], dentro = {}, t = [];
  for (const x of nuevos) { const y = l.find(z => z[1] === x[1]); if (y) y[2] = Math.max(y[2], x[2]); else l.push(x.slice()); }
  const clave = z => JSON.stringify(z.map(x => x.slice(1)).sort((a, b) => a[0] - b[0]));
  if (clave(l) === clave(lista)) return false;
  for (const [b, ix, n] of l) {
    const [ini, caben] = sitios(C)[b] ?? [0, 0], k = dentro[b] = (dentro[b] ?? -1) + 1;
    if (k >= caben) throw new Error('no caben más objetos en ese bolsillo');
    const d = ini + k * 4; t.push(d & 255, d >> 8, ix & 255, ix >> 8, n & 255, n >> 8);
  }
  const dir = C.reservar(d => { const c = CODIGO.slice(); c.splice(4, 4, ...blThumb(d + 4, original)); return [...c, ...t, 0, 0, 0, 0]; });
  const v = dir + 1; C.poner(null, C.base9 + p, [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);
  return true;
}
