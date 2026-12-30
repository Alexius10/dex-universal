// v1.85: apariciones masivas de Negro y Blanco (tras la Liga, una ruta distinta cada día; las anuncian los paneles de los accesos).
// Lista fija en el overlay del mapa: 17 × 8 bytes: mapa u16, especie u16, forma, nivel mín., nivel máx., 0. En la hierba normal de esa ruta,
// 4 de cada 10 encuentros son con ese Pokémon. La lista se localiza por el código que la usa.
import { u16, u32 } from './nds.js';

export const OV_MAPA5 = 21, OV_MAPA5B = 36; // v1.96: 36 en Negro 2 y Blanco 2, con 19 rutas
const FORMA = [null, 0x28, 0x00, 0xd3, 0x00, 0x20, 0x01, 0x49, 0xc0, 0x00, 0x08, 0x18]; // «si n >= cuántas, n = 0; lista + n × 8»

function sitio({ d, ram }) {
  const r = []; let N = 0;
  for (let i = 0; i + 20 < d.length; i += 2) if (FORMA.every((b, k) => b == null || d[i + k] === b)) { const o = u32(d, (i + 6 + 4 & ~3) + 4) - ram, n = d[i]; if ((n === 17 || n === 19) && o > 0 && o + n * 8 <= d.length) { r.push(o); N = n; } }
  return r.length === 1 ? { o: r[0], N } : null;
}
/** ov: { d, ram }; cabeceras: archivo con los datos de cada mapa (48 bytes). Devuelve [{ n, zona, esp, forma, min, max }] (zona: la de sus salvajes) o null */
export function leerMasivas(ov, cabeceras) {
  const s = sitio(ov); if (!s) return null;
  const { o, N } = s, l = [];
  for (let n = 0; n < N; n++) {
    const q = o + n * 8, mapa = u16(ov.d, q), zona = mapa * 48 + 48 <= cabeceras.length ? u16(cabeceras, mapa * 48 + 20) & 0x1fff : 0x1fff; // los tres bits altos son otra cosa
    if (zona === 0x1fff) return null;
    l.push({ n, zona, esp: u16(ov.d, q + 2), forma: ov.d[q + 4], min: ov.d[q + 5], max: ov.d[q + 6] });
  }
  return new Set(l.map(x => x.zona)).size === N ? l : null;
}
/** C: codigoNDS. x: { zona, esp, forma, min, max } */
export function escribirMasiva(C, cabeceras, x, id = OV_MAPA5) {
  const ov = C.overlay(id), y = leerMasivas(ov, cabeceras)?.find(v => v.zona === x.zona);
  if (!y) throw new Error('no se encuentra la lista de apariciones masivas');
  C.poner(id, ov.ram + sitio(ov).o + y.n * 8 + 2, [x.esp & 255, x.esp >> 8, x.forma ?? 0, x.min, x.max]);
}
