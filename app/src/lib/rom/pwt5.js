// v2.00: lo que Negro 2 y Blanco 2 añaden al Metro Batalla. Los Pokémon van en registros de 16 bytes, como los del Metro.
// · PWT: tres niveles de equipos (0: Fayenza, Préstamo y Trueque; 1: torneos de Líderes; 2: Mundial, Campeones y supertorneos).
//   En cada nivel, tres archivos: el Pokémon estrella de cada rival, la lista de la que salen los demás y los Pokémon.
//   Otro archivo (a/2/4/7) dice en qué torneos participa cada uno y su tipo; los nombres van en el banco de textos 409.
// · Pokémon prestados del Torneo Préstamo (a/2/5/7): el código saca los tuyos de cuatro tramos fijos.
// · Rascacielos Negro (Negro 2) o Cavernogal Blanco (Blanco 2): entrenadores en a/2/6/2 y Pokémon en a/2/6/1. Sacan dos.
// Reglas del sorteo (overlay 55): en un equipo del PWT no se repite objeto ni, salvo en Fayenza, los Líderes de Teselia y
// Trueque, especie. Si no queda ninguno que valga, el juego divide entre cero; en los combates triples salen los seis.
import { NATURALEZAS4 } from './frente4.js';
const u16 = (d, o) => d[o] | (d[o + 1] << 8), p16 = v => [v & 255, (v >> 8) & 255];
export const RUTAS_PWT5 = { quien: 'a/2/4/7', e0: 'a/2/4/8', l0: 'a/2/4/9', m0: 'a/2/5/0', e1: 'a/2/5/1', l1: 'a/2/5/2', m1: 'a/2/5/3', e2: 'a/2/5/4', l2: 'a/2/5/5', m2: 'a/2/5/6', prestados: 'a/2/5/7', rEnt: 'a/2/6/2', rMons: 'a/2/6/1' };
export const BANCO_PWT5 = 409;
const TRAMOS_PRESTAMO = [[1, 132, 'Torneo Préstamo'], [133, 208, 'Torneo Préstamo, los mejores'], [209, 558, 'Supertorneo Préstamo'], [559, 908, 'Supertorneo Préstamo, los mejores']];
const TIPOS5 = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'];
// Apartados del PWT: [clave, nombre]
export const GRUPOS_PWT5 = [['p0', 'Fayenza, Préstamo y Trueque'], ['p5', 'Líderes de Teselia'], ['p6', 'Líderes de Kanto'], ['p7', 'Líderes de Johto'], ['p8', 'Líderes de Hoenn'], ['p9', 'Líderes de Sinnoh'], ['pm', 'Mundial y supertorneos'], ['pc', 'Campeones']];
export const NOM_PWT5 = new Map(GRUPOS_PWT5);
export const sitioRasca5 = blanco => blanco ? 'Cavernogal Blanco' : 'Rascacielos Negro';
const TIPOS_NUEVOS = new Set(['pwt', 'prestado', 'rasca']);
export const esPWT5 = x => TIPOS_NUEVOS.has(x.tipo);
const lista = d => Array.from({ length: u16(d, 2) }, (_, k) => u16(d, 4 + 2 * k));

/** Quién pelea contra ti en cada nivel: [nivel, grupo, n.º] */
function rivales(q) {
  const out = [];
  for (let i = 0; i < 78; i++) {
    const o = 16 * i, b = q[o + 5], reg = q[o + 6];
    if ((b & 0b11010) || i === 56 || i === 57) out.push([0, 'p0', i + 1]); // 56 y 57: Cheren y Acromo, en el primer torneo
    if (reg >= 5 && reg <= 9) out.push([1, `p${reg}`, i + 1]);
    if (reg === 1) out.push([2, 'pc', i + 1]); else if ((b & 0b1100100) || (!b && q[o + 7] < 17)) out.push([2, 'pm', i + 1]);
  }
  return out;
}
/** ar: listas de registros de RUTAS_PWT5. Devuelve { lista, equipos } o null si no se reconoce */
export function leerPWT5(ar, nombres, { esp, mov, obj }, blanco) {
  const q = ar.quien?.[0];
  if (!q || q.length !== 2048 || nombres.length < 128 || [0, 1, 2].some(t => ar[`m${t}`].length < 400 || ar[`e${t}`].length !== ar[`l${t}`].length) || ar.prestados.length < 909 || ar.rEnt.length < 661 || ar.rMons.length < 370) return null;
  const leer = (d, resto) => ({ ...resto, especie: esp(u16(d, 0)), movimientos: [0, 1, 2, 3].map(k => { const v = u16(d, 2 + 2 * k); return v ? mov(v) ?? null : null; }), objeto: u16(d, 12) ? obj(u16(d, 12)) ?? null : null, naturaleza: NATURALEZAS4[d[11]] ?? 'hardy', evs: d[10] & 63 });
  const out = [], equipos = [], vistos = new Set();
  for (const [t, g, n] of rivales(q)) {
    if (!ar[`l${t}`][n]) continue;
    const L = lista(ar[`l${t}`][n]), as = u16(ar[`e${t}`][n], 4), guia = q[16 * (n - 1) + 14] === 1, todos = [...new Set(guia ? [as, ...L] : L)].filter(k => ar[`m${t}`][k]), tipo = TIPOS5[q[16 * (n - 1) + 7]] ?? null, nom = nombres[n - 1], ids = [];
    todos.forEach((k, i) => {
      const id = `pw-${t}-${k}`; ids.push(id); if (vistos.has(id)) return; vistos.add(id);
      out.push(leer(ar[`m${t}`][k], { id, tipo: 'pwt', grupo: g, lugar: nom, ...(guia && !i ? { estrella: true } : {}), ...(tipo ? { tema: tipo } : {}) }));
    });
    const e = ids.map(i => out.find(x => x.id === i)); equipos.push({ p: ids, min: t === 0 || g === 'p5' ? 1 : new Set(e.map(x => x.especie)).size, /* v2.01: ahí el juego deja repetir especie */ quien: `${nom} (${NOM_PWT5.get(g)})` });
  }
  for (const [a, b, lugar] of TRAMOS_PRESTAMO) { const ids = []; for (let n = a; n <= b; n++) { out.push(leer(ar.prestados[n], { id: `pr-${n}`, tipo: 'prestado', lugar })); ids.push(`pr-${n}`); } equipos.push({ a: ids, quien: lugar }); }
  const us = new Map();
  for (let t = 1; t <= 660; t++) { const l = [...new Set(lista(ar.rEnt[t]))].sort((x, y) => x - y).filter(k => ar.rMons[k]), k = l.join(); us.set(k, l); }
  for (const n of [...new Set([...us.values()].flat())].sort((a, b) => a - b)) out.push(leer(ar.rMons[n], { id: `ra-${n}`, tipo: 'rasca', lugar: sitioRasca5(blanco) }));
  for (const l of us.values()) equipos.push({ r: l.map(n => `ra-${n}`), quien: sitioRasca5(blanco) });
  return out.every(x => x.especie) ? { lista: out, equipos } : null;
}

const suma = (l, n) => { const m = new Map(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return [...m.values()].sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0); };
/** Lo que dejaría a un rival sin equipo. Mismo formato que frenteViable4 */
export function pwtViable5(frente, equipos) {
  const malos = [], F = new Map(); for (const x of frente) if (esPWT5(x)) F.set(x.id, x);
  if (!F.size) return malos;
  for (const q of equipos ?? []) {
    const c = (q.p ?? q.a ?? q.r)?.map(i => F.get(i)).filter(Boolean); if (!c?.length) continue;
    const e = new Set(c.map(x => x.especie)).size, o = c.map(x => x.objeto).filter(Boolean), ids = c.map(x => x.id);
    if (q.p) {
      if (e < q.min) malos.push({ que: 'pwt', ids, texto: `${q.quien} tendría dos Pokémon iguales` });
      if (new Set(o).size < o.length) malos.push({ que: 'objeto', ids, texto: `${q.quien} tendría dos Pokémon con el mismo objeto` });
    } else if (q.a) { if (suma(c.map(x => x.especie), 12) + suma(o, 12) >= c.length) malos.push({ que: 'pwt', ids, texto: `los Pokémon prestados (${q.quien}) repetirían demasiado los mismos Pokémon u objetos` }); }
    else if (e < 2) malos.push({ que: 'pwt', ids, texto: `en ${q.quien}, un entrenador llevaría dos Pokémon iguales` });
  }
  return malos;
}

/** Cambia en `ar` lo editado. ed: solo los que cambian (ya comprobados) */
export function escribirPWT5(ar, ed, ix, F_) {
  const cambios = [], noAplicados = [], toca = new Set(), cuenta = { pwt: 0, prestado: 0, rasca: 0 }; let sitio = '';
  for (const x of ed) {
    const p = x.id.split('-'), k = x.tipo === 'pwt' ? `m${p[1]}` : x.tipo === 'prestado' ? 'prestados' : 'rMons', n = Number(p.at(-1)), d0 = ar[k]?.[n];
    const sp = ix.esp(x.especie), ms = x.movimientos.filter(Boolean).slice(0, 4).map(m => ix.mov(m)), it = x.objeto ? ix.obj(x.objeto) : 0, nat = NATURALEZAS4.indexOf(x.naturaleza);
    if (!d0 || sp == null || !ms.length || ms.some(m => m == null) || it == null || nat < 0) { noAplicados.push(`${F_} (${x.lugar}): Pokémon, movimiento u objeto desconocido.`); continue; }
    while (ms.length < 4) ms.push(0);
    ar[k][n] = Uint8Array.from([...p16(sp), ...ms.flatMap(p16), (d0[10] & 192) | (x.evs & 63), nat, ...p16(it), ...(u16(d0, 0) === sp ? [d0[14], d0[15]] : [0, 0])]);
    toca.add(k); cuenta[x.tipo]++; if (x.tipo === 'rasca') sitio = x.lugar;
  }
  if (cuenta.pwt) cambios.push(`PWT: ${cuenta.pwt} Pokémon de los rivales`);
  if (cuenta.prestado) cambios.push(`PWT: ${cuenta.prestado} Pokémon prestados`);
  if (cuenta.rasca) cambios.push(`${sitio}: ${cuenta.rasca} Pokémon de los entrenadores`);
  return { cambios, noAplicados, toca };
}
