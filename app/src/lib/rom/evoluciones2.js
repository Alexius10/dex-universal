// v1.49: más sitio para los movimientos por nivel y las evoluciones de Oro y Plata.
// En el cartucho comparten el banco 0x10 con la Pokédex entera y solo sobran 407 bytes (en Cristal, 913): la Regulación actual
// no cabe. Si hace falta, se copia a un banco vacío la rutina de evoluciones (EvolvePokemon … GetPreEvolution) en la misma
// dirección, sin cambiar una sola instrucción, y se cambia el número de banco en cada sitio que la llama o que lee la tabla
// (pret/pokegold: engine/pokemon/evolve.asm, party_menu.asm, breeding.asm, items/item_effects.asm y predef_pointers.asm;
// comprobado en las dos ROM españolas). En el banco nuevo, todo lo que no es esa rutina queda para los datos: de 5,6 a 14 KB.
import { buscarTodas as todos } from './buscar.js';
const BANCO = 0x4000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const _ = null;

/** t: posición de la tabla de punteros. Devuelve { banco, codigo, sitios } o null si algo no tiene la forma esperada. */
export function localizarEvo2(d, t) {
  const banco = Math.floor(t / BANCO), B = banco * BANCO, T = t - B + 0x4000, lo = v => v & 255, hi = v => v >> 8;
  const c = todos(d, [0x21, _, _, 0xaf, 0x77, 0xfa, _, _, 0x4f, 0x06, 0x01, 0xcd], B, t);
  const refs = todos(d, [0x21, lo(T), hi(T)], B, t);
  if (c.length !== 1 || refs.length !== 4 || refs[0] < c[0]) return null;
  const codigo = c[0], dir = o => o - B + 0x4000;
  // Direcciones de entrada, contadas desde donde cada función carga la tabla
  const evolve = dir(codigo), trasCombate = evolve + 14, aprender = dir(refs[1] - 10), rellenar = dir(refs[2] - 3), previa = dir(refs[3] - 2);
  const sitios = [];
  const pide = (n, lista) => { if (lista.length !== n) return false; sitios.push(...lista); return true; };
  const llamadas = a => [...todos(d, [0x21, lo(a), hi(a), 0x3e, banco, 0xcf]).map(o => o + 4), ...todos(d, [0x3e, banco, 0x21, lo(a), hi(a), 0xcf]).map(o => o + 1)];
  // Tabla de funciones predefinidas: las tres seguidas (dirección, banco)
  const pre = todos(d, [lo(aprender), hi(aprender), banco, lo(rellenar), hi(rellenar), banco, lo(trasCombate), hi(trasCombate), banco]);
  if (pre.length !== 1 || !pide(3, [2, 5, 8].map(k => pre[0] + k)) || !pide(3, llamadas(evolve)) || !pide(4, llamadas(previa))) return null;
  // Lecturas de la tabla desde otros bancos: Luna Ball (3), movimientos huevo (4) y menú de las piedras (2)
  // v1.51: el Recordador de Fragua (recordador2.js) también lee la tabla, con el mismo comienzo que los movimientos huevo: sus 4 sitios se
  // cambian aparte. Antes, en un hack que ya lo llevaba, no se podía pasar la tabla y no se guardaba ningún movimiento por nivel.
  const rec = todos(d, [0x3d, 0x4f, 0x06, 0x00, 0x21, lo(T), hi(T), 0x09, 0x09, 0x3e, banco, 0xcd, _, _, 0x3e, banco, 0xcd, _, _, 0x23, 0xa7, 0x20, _, 0x11, _, _, 0x3e, banco, 0xcd, _, _, 0x23, 0xa7, 0x28, _, 0x47, 0x3e, banco, 0xcd]);
  if (rec.length > 1) return null;
  for (const o of rec) sitios.push(...[10, 15, 27, 37].map(k => o + k));
  const leer = (patron, n, patBanco) => { const r = todos(d, patron).filter(o => o !== rec[0] + 4); return r.length === 1 && pide(n, patBanco.flatMap(p => todos(d, p, r[0], r[0] + 0x40)).map(o => o + 1)); };
  const far = [[0x3e, banco, 0xcd, _, 0x31]];
  if (!leer([0x21, lo(T), hi(T), 0x09, 0x09, 0x3e, banco, 0xcd, _, _, 0xc1], 3, far)) return null;
  if (!leer([0x21, lo(T), hi(T), 0x09, 0x09, 0x3e, banco, 0xcd, _, _, 0x3e], 4, far)) return null;
  if (!leer([0x21, lo(T), hi(T), 0x19, 0x19, 0xcd], 2, [[0x3e, banco, 0x01, _, 0x00, 0xcd]])) return null;
  return { banco, codigo, sitios };
}

/**
 * Coloca los bloques (uno por especie, en orden) usando un banco aparte. Si la ROM ya lo tenía, reparte de nuevo en él.
 * Devuelve la posición nueva de la tabla. Lanza un error si no se puede.
 */
export function trasladarEvo2(d, t, movs, bloques, poner) {
  const L = localizarEvo2(d, t);
  if (!L) throw new Error('el código que lee las evoluciones no tiene la forma esperada');
  const nTabla = bloques.length * 2, propio = Math.floor(movs / BANCO) !== L.banco; // ya trasladada: la tabla de movimientos está en otro banco
  let N = L.banco;
  if (!propio) {
    N = -1;
    for (let b = 0x71; b < 0x7d && N < 0; b++) if (d.subarray(b * BANCO, (b + 1) * BANCO).every(x => x === 0)) N = b;
    if (N < 0) throw new Error('no queda un banco vacío');
  }
  const B = L.banco * BANCO, D = N * BANCO, codigo = L.codigo - B, tabla = t - B;
  const nuevo = new Uint8Array(BANCO);
  nuevo.set(d.subarray(L.codigo, t), codigo);
  // Dos zonas: detrás de la tabla y delante de la rutina
  const zonas = [[tabla + nTabla, BANCO], [0, codigo]];
  for (const [i, b] of bloques.entries()) {
    const z = zonas.find(x => x[0] + b.length <= x[1]);
    if (!z) throw new Error('no caben ni en el banco aparte');
    nuevo.set(b, z[0]);
    const p = z[0] + 0x4000; nuevo[tabla + i * 2] = p & 255; nuevo[tabla + i * 2 + 1] = p >> 8;
    z[0] += b.length;
  }
  if (!propio) {
    // La tabla y los datos viejos ya no los lee nadie: se borran para que al releer la ROM solo se encuentren los nuevos
    let fin = t + nTabla;
    for (let i = 0; i < bloques.length; i++) { let q = B + u16(d, t + i * 2) - 0x4000; while (d[q]) q += d[q] === 5 ? 4 : 3; q++; while (d[q]) q += 2; fin = Math.max(fin, q + 1); }
    poner(t, new Uint8Array(fin - t));
    for (const s of L.sitios) poner(s, [N]);
  }
  poner(D, nuevo);
  return D + tabla;
}
