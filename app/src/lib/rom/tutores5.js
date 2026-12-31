// v1.97: tutores de Negro 2 y Blanco 2 (los que cobran partes). Overlay 36: cuatro tablas de 12 bytes por movimiento (movimiento, precio y orden en
// la lista, u32), una por color de parte. Qué aprende cada Pokémon va en sus datos (a/0/1/6), cuatro u32 desde el byte 60; el bit es el puesto en la
// tabla. En el juego van seguidas: rojas (15), azules (17), amarillas (13) y verdes (15); se encuentran por la lista de punteros.
import { u16, u32 } from './nds.js';

export const OV_TUTORES5 = 36, BITS5 = 60;
const TABLAS = [['roja', 15, 'Ciudad Fayenza'], ['azul', 17, 'Pueblo Chamota'], ['amarilla', 13, 'Ciudad Marga'], ['verde', 15, 'Ciudad Esmalte']], TAM = 12, MAX_MOV = 559;

/** ov: { d, ram }. Devuelve dónde empieza cada tabla o null */
export function localizarTutores5({ d, ram }) {
  const buena = (o, n) => { if (o < 0 || o + n * TAM > d.length) return false; const puestos = new Set(); for (let k = 0; k < n; k++) { const q = o + k * TAM, m = u32(d, q), p = u32(d, q + 4); if (!(m >= 1 && m <= MAX_MOV && p >= 1 && p <= 99)) return false; puestos.add(u32(d, q + 8)); } return puestos.size === n && Math.max(...puestos) === n - 1; };
  const r = [];
  for (let i = 0; i + 16 <= d.length; i += 4) { const t = TABLAS.map((_x, k) => u32(d, i + k * 4) - ram); if (t.every((o, k) => (o & 3) === 0 && buena(o, TABLAS[k][1]))) r.push(t); }
  return r.length === 1 ? r[0] : null;
}
export function leerTutores5(ov, { mov }) {
  const t = localizarTutores5(ov); if (!t) return null;
  const tutores = TABLAS.flatMap(([color, n, lugar], g) => Array.from({ length: n }, (_x, k) => { const q = t[g] + k * TAM; return { movimiento: mov(u32(ov.d, q)), bit: g * 32 + k, lugar, coste: { [color]: u32(ov.d, q + 4) } }; })).map((x, i) => ({ id: `tutor${String(i + 1).padStart(2, '0')}`, nombre: `Tutor ${i + 1}`, ...x }));
  return { tutores, deDatos: p => (p.length < BITS5 + 16 ? [] : tutores.filter(x => x.movimiento && (p[BITS5 + (x.bit >> 3)] >> (x.bit & 7)) & 1).map(x => x.movimiento)) };
}
/** personal: los datos de los Pokémon (se modifican). Devuelve también tocado: si han cambiado */
export function escribirTutores5(C, personal, base, editado, { ixMov }) {
  const cambios = [], noAplicados = [], ov = C.overlay(OV_TUTORES5), t = localizarTutores5(ov);
  if (!t) return { cambios, noAplicados: ['Tutores: no se encontró su tabla en la ROM.'], tocado: false };
  const bT = new Map((base.tutores ?? []).map(x => [x.id, x])), lista = [];
  for (const x of editado.tutores ?? base.tutores ?? []) {
    const b = bT.get(x.id); if (!b) continue;
    let mv = x.movimiento; const g = b.bit >> 5, color = TABLAS[g][0], q = ov.ram + t[g] + (b.bit & 31) * TAM, hechos = [];
    try {
      if (x.movimiento !== b.movimiento) { const v = ixMov(x.movimiento); if (!(v >= 1 && v <= MAX_MOV)) { mv = b.movimiento; throw new Error(`«${x.movimiento}» no existe en este juego`); } C.poner(OV_TUTORES5, q, [v & 255, v >> 8, 0, 0]); hechos.push(`${b.movimiento} → ${x.movimiento}`); }
      const p = x.coste?.[color] ?? b.coste[color];
      if (p !== b.coste[color]) { if (!(Number.isInteger(p) && p >= 1 && p <= 99)) throw new Error(`el precio va de 1 a 99 partes ${color}s`); C.poner(OV_TUTORES5, q + 4, [p, 0, 0, 0]); hechos.push(`cuesta ${p} ${color}${p > 1 ? 's' : ''}`); }
    } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
    if (hechos.length) cambios.push(`${x.nombre} (${b.lugar}): ${hechos.join('; ')}`);
    lista.push({ mv, bit: b.bit });
  }
  const bE = new Map(base.especies.map(e => [e.id, e])), sale = new Set(lista.map(x => x.mv)); let n = 0;
  for (const e of editado.especies ?? []) {
    const b = bE.get(e.id), p = b && personal[b.indice_personal ?? b.indice_juego]; if (!p || p.length < BITS5 + 16) continue;
    const s = new Set(e.aprendizaje?.tutor ?? []), fuera = [...s].filter(m => !sale.has(m) && !(b.aprendizaje?.tutor ?? []).includes(m)), v = p.slice(BITS5, BITS5 + 16);
    if (fuera.length) noAplicados.push(`${e.nombre}: ${fuera.join(', ')} no lo enseña ningún tutor de este juego.`);
    for (const x of lista) if (s.has(x.mv)) v[x.bit >> 3] |= 1 << (x.bit & 7); else v[x.bit >> 3] &= ~(1 << (x.bit & 7));
    if (v.every((x, k) => x === p[BITS5 + k])) continue;
    p.set(v, BITS5); n++;
  }
  if (n) cambios.push(`Tutores: compatibilidad de ${n} Pokémon`);
  return { cambios, noAplicados, tocado: n > 0 };
}
