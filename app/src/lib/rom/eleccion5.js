// v1.86: dibujo grande de la pantalla de elección de inicial de Negro y Blanco. El juego lleva tres dibujos propios (96 × 96) en a/2/0/5: archivos
// 12-14, con su paleta normal (0, 2, 4) y su versión en sombra (1, 3, 5). Al cambiar un inicial se hace uno con el sprite frontal del Pokémon
// nuevo, tomado de la propia ROM: al doble de tamaño si cabe, con los pies donde los tenía el original.
import { buscarFirma } from './buscar.js';
import { u16 } from './nds.js';
import { lz11 } from './sprites5.js';

export const RUTA_ELECCION5 = 'a/2/0/5', RUTA_SPRITES5 = 'a/0/0/4';
const TAM = 4608, PIES = 86, firma = (d, s) => buscarFirma(d, [...s].map(x => x.charCodeAt(0)));
// el dibujo va partido en cuatro trozos: x, y, ancho, alto, primera tesela
const TROZOS = [[0, 0, 64, 64, 0], [64, 0, 32, 64, 64], [0, 64, 64, 32, 96], [64, 64, 32, 32, 128]];
/** Posición de cada punto (x, y) en los datos: nº de medio byte */
const punto = (x, y) => { const [x0, y0, w, , t] = TROZOS[(x >= 64 ? 1 : 0) + (y >= 64 ? 2 : 0)], a = x - x0, b = y - y0; return ((t + (b >> 3) * (w >> 3) + (a >> 3)) * 32 + (b & 7) * 4) * 2 + (a & 7); };
const leer = (d, p) => (p & 1 ? d[p >> 1] >> 4 : d[p >> 1] & 15);

/** arte: archivos de a/2/0/5 (se modifican); sprites: los de a/0/0/4; k: 0-2; especie: su número */
export function dibujarEleccion5(arte, sprites, k, especie) {
  const im = arte[12 + k], pal = arte[2 * k], som = arte[2 * k + 1], c = firma(im, 'RAHC'), [p, s] = [pal, som].map(x => firma(x, 'TTLP'));
  const f = sprites[especie * 20], g = f?.[0] === 0x11 ? lz11(f) : f, h = g ? firma(g, 'RAHC') : -1, P = sprites[especie * 20 + 18], q = P ? firma(P, 'TTLP') : -1;
  if ([c, p, s, h, q].some(x => x < 0) || im.length < c + 32 + TAM || g.length < h + 32 + TAM) throw new Error('no se reconoce el dibujo de la elección');
  const de = g.subarray(h + 32, h + 32 + TAM); let x0 = 96, x1 = -1, y0 = 96, y1 = -1;
  for (let y = 0; y < 96; y++) for (let x = 0; x < 96; x++) if (leer(de, punto(x, y))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  if (x1 < 0) throw new Error('el sprite está vacío');
  const w = x1 - x0 + 1, al = y1 - y0 + 1, z = Math.max(w, al) * 2 <= 96 ? 2 : 1, ox = Math.round((96 - w * z) / 2), oy = Math.max(0, PIES - al * z);
  const a = im.subarray(c + 32, c + 32 + TAM); a.fill(0);
  for (let y = 0; y < al * z; y++) for (let x = 0; x < w * z; x++) { const v = leer(de, punto(x0 + Math.floor(x / z), y0 + Math.floor(y / z))); if (v) { const t = punto(ox + x, oy + y); a[t >> 1] |= t & 1 ? v << 4 : v; } }
  const poner = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8; };
  for (let i = 1; i < 16; i++) { const v = u16(P, q + 24 + 2 * i); poner(pal, p + 24 + 2 * i, v); poner(som, s + 24 + 2 * i, (v & 31) >> 3 | ((v >> 5 & 31) >> 3) << 5 | ((v >> 10 & 31) >> 3) << 10); } // el color 0 es el transparente
}
