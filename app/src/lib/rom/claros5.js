// v1.96: Claros Ocultos de Negro 2 y Blanco 2. Archivo a/2/7/3: uno de 220 bytes por cada uno de los 20 (comprobado en el código del juego):
//   dos bloques de 78 bytes (el 1.º, Blanco 2; el 2.º, Negro 2) con tres grupos de 26: cuatro especies (u16), cuatro niveles máximos, cuatro mínimos,
//   cuatro probabilidades de que sea hembra (%), cuatro formas y 2 bytes sin uso. Detrás, 32 objetos (u16).
// Cada vez que un Claro se renueva, el juego sortea qué hay (1, 4 o 15 de cada 100 veces, un Pokémon del grupo 1, 2 o 3) y, dentro del grupo, uno de los
// cuatro con la misma probabilidad. El nivel sale entre el mínimo y el máximo menos 1; si los dos fueran iguales saldría cualquier número.
import { u16 } from './nds.js';
import { w16 } from './nds-escritura.js';
export const RUTA_CLAROS5 = 'a/2/7/3', CLAROS5 = 1000, N_CLAROS5 = 20, GUION_CLARO5 = 10795;
const TAM = 220, BLOQUE = 78, GRUPO = 26;
const MET = [['claro_1', 'Muy raro', 1], ['claro_2', 'Raro', 4], ['claro_3', 'Poco común', 15]];
const lee = (d, b) => [0, 1, 2, 3].map(k => ({ esp: u16(d, b + k * 2), max: d[b + 8 + k], min: d[b + 12 + k], hembra: d[b + 16 + k], forma: d[b + 20 + k] }));
const sitio = (blanco, g) => (blanco ? 0 : BLOQUE) + g * GRUPO;

export const claros5 = fs => fs?.length === N_CLAROS5 && fs.every(d => d.length === TAM && [0, 1, 2, 3, 4, 5].every(g => lee(d, g * GRUPO).every(x => x.esp >= 1 && x.esp <= 649 && x.min >= 1 && x.min < x.max && x.max <= 101 && x.hembra <= 100)));
/** Dónde está la entrada de cada Claro: el mapa con un punto que lanza el guion 10795 + n. Devuelve n → número de lugar */
export function lugaresClaros5(ev, cab) {
  const r = new Map();
  for (let m = 0; m + 48 <= cab.length; m += 48) {
    const e = ev[u16(cab, m + 22)]; if (!e || e.length < 8 || 8 + e[4] * 20 > e.length) continue;
    for (let k = 0; k < e[4]; k++) { const n = u16(e, 8 + k * 20) - GUION_CLARO5; if (n >= 0 && n < N_CLAROS5 && !r.has(n)) r.set(n, u16(cab, m + 26) & 0x3ff); }
  }
  return r;
}
/** Los Claros como zonas. lugar(n) → nombre de donde está la entrada */
export function zonasClaros5(fs, blanco, lugar) {
  return fs.map((d, n) => ({ indice: CLAROS5 + n, nombre: `Claro Oculto: ${lugar(n)}`, temporadas: 1, metodos: MET.map(([clave, nombre, de], g) => ({ clave, nombre: `${nombre} (${de} %)`, temporada: null, tasa: null, condicion: 'claro',
    ranuras: lee(d, sitio(blanco, g)).map(x => ({ esp: x.esp, forma: x.forma, min: x.min, max: x.max - 1, prob: 25 })) })) }));
}
/** hembra(número de especie) → parte de hembras (0 a 1; null si no tiene sexo) */
export function escribirClaro5(fs, n, blanco, metodos, hembra) {
  if (!claros5(fs) || !fs[n]) throw new Error('no se encuentran los datos en la ROM');
  const d = fs[n].slice();
  MET.forEach(([clave], g) => {
    const m = metodos.find(x => x.clave === clave), b = sitio(blanco, g), era = lee(d, b); if (m?.ranuras.length !== 4) throw new Error('no coincide con la ROM');
    m.ranuras.forEach((r, k) => {
      if (!r.esp) throw new Error('no puede quedar ninguna ranura vacía');
      w16(d, b + k * 2, r.esp); d[b + 8 + k] = r.max + 1; d[b + 12 + k] = r.min; d[b + 20 + k] = r.forma ?? 0;
      if (r.esp !== era[k].esp) { const h = hembra(r.esp); d[b + 16 + k] = h == null || h === 0 ? 0 : h === 1 ? 100 : era[k].hembra > 0 && era[k].hembra < 100 ? era[k].hembra : 30; }
    });
  });
  fs[n] = d;
}
