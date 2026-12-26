// v1.55: tutores y MT de Platino (pret/pokeplatinum).
// - Tutores (overlay 5): 38 × 12 bytes (movimiento, partes roja, azul, amarilla y verde que cuesta, y sitio) y, justo detrás, qué
//   puede aprender cada Pokémon: 5 bytes por especie (Bulbasaur el primero; las formas, desde la 494).
// - MT (arm9): 92 movimientos y las 8 MO. La descripción que se ve en la mochila es un texto por objeto (banco 391) y el color del
//   disco va en la tabla de objetos del arm9: los dos se cambian con el movimiento.
import { u16, u32 } from './nds.js';
import { abrirTextos4, cerrarTextos4 } from './codigo-nds.js';

const N = 38, TAM = 12, ANCHO = 5, FILAS = 505, PARTES = ['roja', 'azul', 'amarilla', 'verde'];
export const SITIOS4 = ['Ruta 212', 'Zona Sobrevivir', 'Ciudad Puntaneva'];
const FORMAS = { 386: 493, 413: 496, 487: 498, 492: 499, 479: 500 };
// v1.75: HeartGold y SoulSilver: 52 (51 en el Acceso al Frente, por PB, y Golpe Cabeza). La tabla va en el overlay 1 (movimiento, precio y
// persona) y la compatibilidad, 8 bytes por especie, en un archivo suelto
export const RUTA_TUTORES_HG = 'fielddata/wazaoshie/waza_oshie.bin';
const NH = 52, PUESTOS = ['Acceso al Frente (arriba a la izquierda)', 'Acceso al Frente (arriba a la derecha)', 'Acceso al Frente (abajo a la derecha)', 'Encinar'];
export function localizarTutoresHG(d) {
  const h = [];
  for (let i = 0; i + NH * 4 <= d.length; i += 2) {
    let k = 0; for (; k < NH; k++) { const o = i + k * 4, m = u16(d, o); if (!(m >= 1 && m <= 467) || d[o + 2] > 99 || (k < NH - 1 ? !d[o + 2] || d[o + 3] > 2 : d[o + 2] || d[o + 3] !== 3)) break; }
    if (k === NH) h.push(i);
  }
  return h.length === 1 ? h[0] : -1;
}
export function leerTutoresHG(d, comp, { mov }) {
  const o = localizarTutoresHG(d); if (o < 0 || comp.length !== FILAS * 8) return null;
  const tutores = [...Array(NH)].map((_, k) => { const q = o + k * 4; return { id: `tutor${String(k + 1).padStart(2, '0')}`, nombre: `Tutor ${k + 1}`, movimiento: mov(u16(d, q)), bit: k, lugar: PUESTOS[d[q + 3]], ...(k < NH - 1 ? { coste: { pb: d[q + 2] } } : { fijo: true }) }; });
  const deEspecie = (n, f = 0) => { const r = fila(n, f); if (r == null || r > FILAS) return []; const q = (r - 1) * 8; return tutores.filter(t => t.movimiento && (comp[q + (t.bit >> 3)] >> (t.bit & 7)) & 1).map(t => t.movimiento); };
  return { tutores, deEspecie };
}
/** Devuelve también comp (el archivo de compatibilidad, cambiado) o null */
export function escribirTutoresHG(C, comp, base, editado, { ixMov }) {
  const cambios = [], noAplicados = [], ov = C.overlay(1), o = localizarTutoresHG(ov.d);
  if (o < 0 || comp.length !== FILAS * 8) return { cambios, noAplicados: ['Tutores: no se encontró su tabla en la ROM.'], comp: null };
  const bT = new Map((base.tutores ?? []).map(t => [t.id, t])), lista = [];
  for (const t of editado.tutores ?? base.tutores ?? []) {
    const b = bT.get(t.id); if (!b) continue;
    let mv = t.movimiento;
    try {
      const q = ov.ram + o + b.bit * 4, hechos = [];
      if (t.movimiento !== b.movimiento) {
        if (b.fijo) { mv = b.movimiento; throw new Error('el de Golpe Cabeza no se cambia (el juego lo busca por ese movimiento)'); }
        const v = ixMov(t.movimiento); if (!(v >= 1 && v <= 467)) { mv = b.movimiento; throw new Error(`«${t.movimiento}» no existe en este juego`); }
        C.poner(1, q, [v & 255, v >> 8]); hechos.push(`${b.movimiento} → ${t.movimiento}`);
      }
      const p = t.coste?.pb ?? b.coste?.pb;
      if (!b.fijo && p !== b.coste.pb) { if (!(Number.isInteger(p) && p >= 1 && p <= 99)) throw new Error('el precio va de 1 a 99 PB'); C.poner(1, q + 2, [p]); hechos.push(`cuesta ${p} PB`); }
      if (hechos.length) cambios.push(`${t.nombre} (${b.lugar}): ${hechos.join('; ')}`);
    } catch (e) { noAplicados.push(`${t.nombre}: ${e.message}.`); }
    lista.push({ mv, bit: b.bit });
  }
  const bE = new Map(base.especies.map(e => [e.id, e])), sale = new Set(lista.map(t => t.mv)); let n = 0, nuevo = null;
  for (const e of editado.especies ?? []) {
    const b = bE.get(e.id); if (!b) continue;
    const r = fila(b.indice_juego, b.indice_forma ?? 0); if (r == null || r > FILAS) continue;
    const s = new Set(e.aprendizaje?.tutor ?? []), fuera = [...s].filter(m => !sale.has(m) && !(b.aprendizaje?.tutor ?? []).includes(m)), v = new Uint8Array(8), q = (r - 1) * 8;
    if (fuera.length) noAplicados.push(`${e.nombre}: ${fuera.join(', ')} no lo enseña ningún tutor de este juego.`);
    for (const t of lista) if (s.has(t.mv)) v[t.bit >> 3] |= 1 << (t.bit & 7);
    v[6] |= comp[q + 6] & 0xf0; v[7] = comp[q + 7];
    if (v.every((x, k) => x === comp[q + k])) continue;
    nuevo ??= comp.slice(); nuevo.set(v, q); n++;
  }
  if (n) cambios.push(`Tutores: compatibilidad de ${n} Pokémon`);
  return { cambios, noAplicados, comp: nuevo };
}
const fila = (n, f) => (f ? (FORMAS[n] != null ? FORMAS[n] + f : null) : n) ; // 1 = Bulbasaur

/** Desplazamiento de la tabla de tutores en el overlay 5 o -1 */
export function localizarTutores4(d) {
  const h = [];
  for (let i = 0; i + N * TAM + FILAS * ANCHO <= d.length; i += 4) {
    let k = 0;
    for (; k < N; k++) { const o = i + k * TAM, m = u16(d, o); if (!(m >= 1 && m <= 467) || u32(d, o + 8) > 2 || d[o + 2] > 99 || d[o + 3] > 99 || d[o + 4] > 99 || d[o + 5] > 99 || !(d[o + 2] + d[o + 3] + d[o + 4] + d[o + 5])) break; }
    if (k === N) { h.push(i); i += N * TAM - 4; }
  }
  return h.length === 1 ? h[0] : -1;
}

export function leerTutores4(d, { mov }) {
  const o = localizarTutores4(d); if (o < 0) return null;
  const tutores = [...Array(N)].map((_, k) => { const q = o + k * TAM; return { id: `tutor${String(k + 1).padStart(2, '0')}`, nombre: `Tutor ${k + 1}`, movimiento: mov(u16(d, q)), bit: k, lugar: SITIOS4[u32(d, q + 8)], coste: Object.fromEntries(PARTES.map((p, j) => [p, d[q + 2 + j]])) }; });
  const deEspecie = (n, f = 0) => { const r = fila(n, f); if (r == null || r > FILAS) return []; const q = o + N * TAM + (r - 1) * ANCHO; return tutores.filter(t => t.movimiento && (d[q + (t.bit >> 3)] >> (t.bit & 7)) & 1).map(t => t.movimiento); };
  return { tutores, deEspecie };
}

export function escribirTutores4(C, base, editado, { ixMov }) {
  const cambios = [], noAplicados = [], ov = C.overlay(5), o = localizarTutores4(ov.d);
  if (o < 0) return { cambios, noAplicados: ['Tutores: no se encontró su tabla en la ROM.'] };
  const bT = new Map((base.tutores ?? []).map(t => [t.id, t])), lista = [];
  for (const t of editado.tutores ?? base.tutores ?? []) {
    const b = bT.get(t.id); if (!b) continue;
    let mv = t.movimiento;
    try {
      const q = ov.ram + o + b.bit * TAM, hechos = [];
      if (t.movimiento !== b.movimiento) { const v = ixMov(t.movimiento); if (!(v >= 1 && v <= 467)) throw new Error(`«${t.movimiento}» no existe en este juego`); C.poner(5, q, [v & 255, v >> 8]); hechos.push(`${b.movimiento} → ${t.movimiento}`); }
      const c = PARTES.map(p => t.coste?.[p] ?? b.coste[p]);
      if (JSON.stringify(c) !== JSON.stringify(PARTES.map(p => b.coste[p]))) {
        if (c.some(v => !(Number.isInteger(v) && v >= 0 && v <= 99))) throw new Error('el precio va de 0 a 99 partes de cada color');
        if (!c.some(Boolean)) throw new Error('tiene que costar al menos una parte');
        C.poner(5, q + 2, c); hechos.push(`cuesta ${c.map((v, i) => v && `${v} ${PARTES[i]}${v > 1 ? 's' : ''}`).filter(Boolean).join(', ')}`);
      }
      if (hechos.length) cambios.push(`${t.nombre} (${b.lugar}): ${hechos.join('; ')}`);
    } catch (e) { noAplicados.push(`${t.nombre}: ${e.message}.`); if (/no existe/.test(e.message)) mv = b.movimiento; }
    lista.push({ mv, bit: b.bit });
  }
  const bits = (l, T, m) => { const s = new Set(l ?? []), r = [0, 0, 0, 0, 0]; for (const t of T) if (s.has(m(t))) r[t.bit >> 3] |= 1 << (t.bit & 7); return r; };
  const bE = new Map(base.especies.map(e => [e.id, e])), sale = new Set(lista.map(t => t.mv)); let n = 0;
  for (const e of editado.especies ?? []) {
    const b = bE.get(e.id); if (!b) continue;
    const r = fila(b.indice_juego, b.indice_forma ?? 0); if (r == null || r > FILAS) continue;
    const v = bits(e.aprendizaje?.tutor, lista, t => t.mv), fuera = (e.aprendizaje?.tutor ?? []).filter(m => !sale.has(m) && !(b.aprendizaje?.tutor ?? []).includes(m));
    if (fuera.length) noAplicados.push(`${e.nombre}: ${fuera.join(', ')} no lo enseña ningún tutor de este juego.`);
    const q = o + N * TAM + (r - 1) * ANCHO;
    if (v.every((x, k) => x === (ov.d[q + k] & (k === 4 ? 0x3f : 255)))) continue;
    v[4] |= ov.d[q + 4] & 0xc0;
    C.poner(5, ov.ram + q, v); n++;
  }
  if (n) cambios.push(`Tutores: compatibilidad de ${n} Pokémon`);
  return { cambios, noAplicados };
}

// ---- MT
const MO = [15, 19, 57, 70, null, 249, 127, 431], PRIMERA = 328;
const COLOR = { fighting: 398, dragon: 399, water: 400, psychic: 401, normal: 402, poison: 403, ice: 404, grass: 405, fire: 406, dark: 407, steel: 408, electric: 409, ground: 410, ghost: 411, rock: 412, flying: 413, bug: 610 };
export function localizarMT4(a) {
  for (let i = 0; i + 200 <= a.length; i += 2) {
    if (!MO.every((m, k) => (m == null ? [432, 250].includes(u16(a, i + 184 + k * 2)) : u16(a, i + 184 + k * 2) === m))) continue;
    let ok = true; for (let k = 0; k < 92 && ok; k++) { const m = u16(a, i + k * 2); ok = m >= 1 && m <= 467; }
    if (ok) return i;
  }
  return -1;
}
function tablaObjetos(a) {
  for (let i = 0; i + 468 * 8 <= a.length; i += 2) { let ok = u16(a, i + 8) === 1 && u16(a, i + 14) === 1; for (let k = 2; k < 8 && ok; k++) ok = u16(a, i + k * 8) === k && u16(a, i + k * 8 + 6) === k; if (ok) return i; }
  return -1;
}
/** Texto de otra parte repartido de nuevo en líneas de `max` píxeles */
function repartir(c, ancho, max = 215) {
  const palabras = [[]], l = [], W = x => x.reduce((t, v) => t + ancho(v), 0);
  for (const v of c) { if (v === 0xffff) break; if (v === 0xe000 || v === 0x1de) { if (palabras.at(-1).length) palabras.push([]); } else palabras.at(-1).push(v); }
  for (const p of palabras) { const u = l.at(-1); if (u && W(u) + ancho(0x1de) + W(p) <= max) u.push(0x1de, ...p); else l.push([...p]); }
  return [...l.flatMap((x, i) => (i ? [0xe000, ...x] : x)), 0xffff];
}
/** textos: { banco, poner, ancho }; tipoDe(mov) → tipo en el hack y en la base */
export function escribirMT4(C, textos, base, editado, { ixMov, tipoDe, tipoBase, objetos: OBJETOS = 391, desc: DESC = 646 }) {
  const cambios = [], noAplicados = [], a = C.arm9(), o = localizarMT4(a), t0 = tablaObjetos(a), bM = new Map((base.maquinas ?? []).map(m => [m.id, m]));
  if (o < 0) return { cambios, noAplicados: ['MT: no se encontró la tabla en la ROM.'] };
  let obj = null, desc = null;
  // descripción de mochila de cada movimiento que ya enseñaba una MT (es más completa que la del movimiento)
  const deMochila = new Map();
  for (const m of editado.maquinas ?? []) {
    const b = bM.get(m.id); if (!b) continue;
    const cambia = b.movimiento !== m.movimiento, tipo = tipoDe(m.movimiento);
    if (!cambia && tipo === tipoBase(b.movimiento)) continue;
    try {
      const v = ixMov(m.movimiento); if (!(v >= 1 && v <= 467)) throw new Error(`«${m.movimiento}» no existe en este juego`);
      if (cambia) {
        if (!/^tm/.test(m.id) || !(b.bit < 92)) throw new Error('las MO no se pueden cambiar');
        if (!obj) { obj = abrirTextos4(textos.banco(OBJETOS)); desc = abrirTextos4(textos.banco(DESC)).l; for (let k = 0; k < 100; k++) deMochila.set(u16(a, o + k * 2), obj.l[PRIMERA + k]); }
        obj.l[PRIMERA + b.bit] = deMochila.get(v) ?? repartir(desc[v], textos.ancho);
        C.poner(null, C.base9 + o + b.bit * 2, [v & 255, v >> 8]);
        cambios.push(`${m.nombre}: ${b.movimiento} → ${m.movimiento}`);
      }
      if (t0 >= 0 && COLOR[tipo]) { const c = COLOR[tipo]; C.poner(null, C.base9 + t0 + (PRIMERA + b.bit) * 8 + 4, [c & 255, c >> 8]); }
    } catch (e) { noAplicados.push(`${m.nombre}: ${e.message}.`); }
  }
  if (obj) textos.poner(OBJETOS, cerrarTextos4(obj));
  return { cambios, noAplicados };
}
