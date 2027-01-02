// v2.10: partidas de Rubí, Zafiro y Esmeralda (.sav de 128 KB). Dos copias de 14 sectores de 4 KB, que van rotando de sitio: cada sector dice cuál es, con su
// suma y el número de guardado. El juego usa la copia completa más nueva. Aquí se cambian solo los sectores tocados de esa copia; la otra se queda como está.
// Los sectores forman tres bloques: datos del jugador (0), la partida (1 a 4) y las cajas (5 a 13). Un Pokémon puede quedar entre dos sectores.
// Esmeralda guarda el dinero y las cantidades de la mochila mezclados con una clave que cambia en cada carga.
// Fuente: pret/pokeemerald y pret/pokeruby (src/save.c, include/global.h, include/save.h) y partidas de los juegos.
import { organizador } from './comun.js';
import { rd16, rd32, wr16, wr32 } from './pk5.js';
import { descifrar3, cifrar3, leerCampos3, texto3sav, ponerTexto3, CAJA3, EQUIPO3 } from './pk3.js';

const SECTOR = 0x1000, UTIL = 0xf80, FIRMA = 0x08012025, N = 14, CAJAS = 0x83d0, EQ = 0x238, MT = 64;
const bolsillos = (o, c, b, m, y, no, nc) => [['objetos', 'Objetos', o, no, 99], ['balls', 'Poké Balls', b, 16, 99], ['mt', 'MT y MO', m, MT, 99], ['bayas', 'Bayas', y, 46, 999], ['clave', 'Objetos clave', c, nc, 1]].map(([id, nombre, off, huecos, max]) => ({ id, nombre, off, huecos, max }));
const rango = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
/** tam: lo que ocupan los datos del jugador y los de la partida; cambia entre juegos y entra en las sumas */
export const FORMATOS3 = {
  rs: { clave: 'rs', nombre: 'Rubí y Zafiro', oficial: 'rubi-zafiro', tam: [0x890, 0x3ac0], bolsillos: bolsillos(0x560, 0x5b0, 0x600, 0x640, 0x740, 20, 20), medallas: 0x1220 * 8 + 0x807, maxObjeto: 346, sinObjetos: [175], version: 2, versiones: [1, 2] },
  e: { clave: 'e', nombre: 'Esmeralda', oficial: 'esmeralda', tam: [0xf2c, 0x3d88], clave2: 0xac, bolsillos: bolsillos(0x560, 0x5d8, 0x650, 0x690, 0x790, 30, 30), medallas: 0x1270 * 8 + 0x867, maxObjeto: 376, sinObjetos: [175, ...rango(349, 374)], version: 3, versiones: [3] }, // 349 a 374: objetos clave de Kanto
};
const CARTAS = [121, 132];
const tamSector = (f, id) => (id === 0 ? f.tam[0] : id < 5 ? Math.min(UTIL, f.tam[1] - (id - 1) * UTIL) : Math.min(UTIL, CAJAS - (id - 5) * UTIL));
function sumaSector(s, o, tam) { let a = 0; for (let i = 0; i < tam; i += 4) a = (a + rd32(s, o + i)) >>> 0; return ((a >>> 16) + (a & 0xffff)) & 0xffff; }
/** Una copia: dónde está cada sector, o null si falta alguno o no cuadra */
function copia(s, k, f) {
  const sitio = []; let n = 0, firma = false;
  for (let i = 0; i < N; i++) { const o = (k * N + i) * SECTOR, id = rd16(s, o + 0xff4); if (rd32(s, o + 0xff8) !== FIRMA) continue; firma = true; if (id < N && rd16(s, o + 0xff6) === sumaSector(s, o, tamSector(f, id))) { sitio[id] = o; n = rd32(s, o + 0xffc); } }
  return { firma, bien: rango(0, N - 1).every(i => sitio[i] != null), sitio, n };
}
const unir = (s, sitio, a, b, tam) => { const d = new Uint8Array((b - a + 1) * UTIL); for (let i = a; i <= b; i++) d.set(s.subarray(sitio[i], sitio[i] + UTIL), (i - a) * UTIL); return d.subarray(0, tam); };
const algo = d => d.some(x => x);
function mirar(s) {
  if (s.length < 0x20000 || s.length >= 0x40000) return null;
  const R = Object.values(FORMATOS3).map(f => { const c = [copia(s, 0, f), copia(s, 1, f)], b = c.filter(x => x.bien).sort((p, q) => ((p.n - q.n) | 0) < 0 ? 1 : -1); return b.length ? { f, ...b[0], aviso: c.some(x => x.firma && !x.bien) } : null; }).filter(Boolean);
  if (!R.length) return null;
  for (const r of R) { r.jug = unir(s, r.sitio, 0, 0, r.f.tam[0]); r.par = unir(s, r.sitio, 1, 4, r.f.tam[1]); r.cajas = unir(s, r.sitio, 5, 13, CAJAS); }
  const rs = R.find(r => r.f.clave === 'rs'), e = R.find(r => r.f.clave === 'e');
  const k = rd32((e ?? rs).jug, 0xac); if (k === 1) return { otro: true }; // así se reconocen Rojo Fuego y Verde Hoja
  if (!rs || !e) return rs ?? e;
  // Las dos sumas cuadran cuando lo que Esmeralda guarda de más está a cero: partida de Rubí/Zafiro o de Esmeralda recién empezada, sin haber visto ningún Pokémon
  return !k || algo(rs.jug.subarray(0x28, 0x90)) ? rs : e;
}
const visto = new WeakMap();
const estado = s => { let e = visto.get(s); if (!e) { e = mirar(s); if (!e || e.otro) throw new Error(e ? 'Las partidas de Rojo Fuego y Verde Hoja todavía no se pueden editar. Llegarán en una próxima versión.' : 'La partida no es de Rubí, Zafiro o Esmeralda, o está dañada.'); visto.set(s, e); } return e; };
export const reconoce3 = s => { try { estado(s); return true; } catch (e) { if (/todavía/.test(e.message)) throw e; return false; } };
/** Copia de la partida para escribir; cerrar() pasa los bloques a sus sectores y pone las sumas */
function abrir(buf) {
  const s = new Uint8Array(buf), v = estado(buf), e = { ...v, jug: v.jug.slice(), par: v.par.slice(), cajas: v.cajas.slice() };
  return { s, e, cerrar: () => {
    for (let id = 0; id < N; id++) {
      const t = tamSector(e.f, id), d = id === 0 ? e.jug : id < 5 ? e.par.subarray((id - 1) * UTIL, (id - 1) * UTIL + t) : e.cajas.subarray((id - 5) * UTIL, (id - 5) * UTIL + t), o = e.sitio[id];
      if (d.every((x, i) => x === s[o + i])) continue; s.set(d, o); wr16(s, o + 0xff6, sumaSector(s, o, t));
    }
    visto.set(s, e); return s;
  } };
}
const clave = e => (e.f.clave2 ? rd32(e.jug, e.f.clave2) : 0);
const sitio = (e, l) => (l.tipo === 'equipo' ? [e.par, EQ + l.i * EQUIPO3, EQUIPO3] : [e.cajas, 4 + (l.caja * 30 + l.i) * CAJA3, CAJA3]);
export function plano(s, l) { const [d, o, n] = sitio(estado(s), l), x = d.subarray(o, o + n); return x.subarray(0, CAJA3).some(v => v) ? descifrar3(x) : new Uint8Array(x); }
export const tamEquipo = s => Math.min(6, estado(s).par[0x234]);
const esHuevo = d => !!(rd32(d, 0x48) & 0x40000000), nombreCaja = b => 0x8344 + b * 9;

export function leerSav(buf) {
  const s = buf instanceof Uint8Array ? buf : new Uint8Array(buf), e = estado(s), { f, jug, par, cajas } = e, avisos = [];
  if (e.aviso) avisos.push('Uno de los dos guardados está dañado. El juego usará el otro, y es el que se edita aquí.');
  const pk = l => ({ lugar: l, ...leerCampos3(plano(s, l)) }), m = f.medallas;
  return { entrenador: { nombre: texto3sav(jug, 0, 8), tid: rd16(jug, 0x0a), sid: rd16(jug, 0x0c), chica: !!jug[8], dinero: (rd32(par, 0x490) ^ clave(e)) >>> 0, medallas: rango(m, m + 7).filter(b => par[b >> 3] & (1 << (b & 7))).length },
    equipo: rango(0, tamEquipo(s) - 1).map(i => pk({ tipo: 'equipo', i })),
    cajas: rango(0, N - 1).map(b => ({ nombre: texto3sav(cajas, nombreCaja(b), 9) || `CAJA ${b + 1}`, pokemon: rango(0, 29).map(i => ({ tipo: 'caja', caja: b, i })).filter(l => rd16(plano(s, l), 0x20)).map(pk) })),
    mochila: leerMochila(s), avisos, sumasMal: [], juego: f.clave, maxObjeto: f.maxObjeto, sinObjetos: f.sinObjetos, cartas: CARTAS, bolsilloDe };
}
/** En la partida, las medicinas y los objetos de combate van con los demás objetos, y las Balls aparte */
const bolsilloDe = i => (i <= 12 ? 'balls' : i >= 289 && i <= 346 ? 'mt' : i >= 133 && i <= 175 ? 'bayas' : i >= 259 && i !== 0 ? 'clave' : 'objetos');
/** Rubí y Zafiro no guardan cuál de los dos es: se mira en los Pokémon del jugador. Ni el idioma, que en la partida no está */
export function datosEntrenador(s) {
  const { f, jug, par } = estado(s), tid = rd16(jug, 0x0a), sid = rd16(jug, 0x0c); let version = 0, idioma = 0;
  for (const l of [...rango(0, tamEquipo(s) - 1).map(i => ({ tipo: 'equipo', i })), ...rango(0, N * 30 - 1).map(k => ({ tipo: 'caja', caja: Math.floor(k / 30), i: k % 30 }))]) {
    const d = plano(s, l); if (!rd16(d, 0x20) || rd16(d, 4) !== tid || rd16(d, 6) !== sid || esHuevo(d)) continue; const c = leerCampos3(d); if (f.versiones.includes(c.version)) { version = c.version; idioma = c.idioma; break; }
  }
  return { tid, sid, idioma: idioma || 7, version: version || f.version, chica: !!jug[8], nombreCrudo: jug.slice(0, 8), lugar: 0 };
}
export function leerMochila(s) {
  const e = estado(s), k = clave(e) & 0xffff;
  return e.f.bolsillos.map(b => { const items = []; for (let i = 0; i < b.huecos; i++) { const o = b.off + i * 4, n = rd16(e.par, o); if (n) items.push({ indice: n, cantidad: rd16(e.par, o + 2) ^ k }); } return { ...b, items }; });
}
export function escribirMochila(buf, lista) {
  const { e, cerrar } = abrir(buf), k = clave(e) & 0xffff;
  for (const b of lista) {
    const d = e.f.bolsillos.find(x => x.id === b.id); if (b.items.length > d.huecos) throw new Error(`${d.nombre}: máximo ${d.huecos} objetos distintos.`);
    for (let i = 0; i < d.huecos; i++) { const o = d.off + i * 4, it = b.items[i]; wr16(e.par, o, it ? it.indice : 0); wr16(e.par, o + 2, (it ? it.cantidad : 0) ^ k); }
  }
  return cerrar();
}
export const DINERO_MAX3 = 999999;
export function escribirDinero(buf, n) {
  if (!Number.isInteger(n) || n < 0 || n > DINERO_MAX3) throw new Error(`El dinero debe estar entre 0 y ${DINERO_MAX3}.`);
  const { e, cerrar } = abrir(buf); wr32(e.par, 0x490, (n ^ clave(e)) >>> 0); return cerrar();
}
const esCarta = o => o >= CARTAS[0] && o <= CARTAS[1];
export function escribirPokemon(buf, l, d) {
  // El texto de una carta va en otra parte de la partida: no se puede quitar ni poner desde aquí
  const a = rd16(plano(buf, l), 0x22), n = rd16(d, 0x22); if (a !== n && (esCarta(a) || esCarta(n))) throw new Error(esCarta(a) ? 'Ese Pokémon lleva una carta. Quítasela en el juego antes de cambiarle el objeto.' : 'Las cartas solo se pueden dar en el juego, porque hay que escribirlas.');
  const { e, cerrar } = abrir(buf), [b, o, t] = sitio(e, l); b.set(cifrar3(d).subarray(0, t), o); return cerrar();
}
export function nombrarCaja(buf, caja, nombre) {
  const n = nombre.trim(); if (!n) throw new Error('Escribe un nombre para la caja.'); if ([...n].length > 8) throw new Error('El nombre de una caja admite como máximo 8 caracteres.');
  const { e, cerrar } = abrir(buf); ponerTexto3(e.cajas, nombreCaja(caja), n, 9); return cerrar();
}
function escribirLugares(buf, equipo, cajas) {
  if (equipo) for (const i of rango(0, tamEquipo(buf) - 1)) { const d = plano(buf, { tipo: 'equipo', i }); if (d[0x55] !== 0xff && esCarta(rd16(d, 0x22)) && !equipo.some(x => rd32(x, 0) === rd32(d, 0) && x[0x55] === d[0x55])) throw new Error('Ese Pokémon lleva una carta. Quítasela en el juego antes de sacarlo del equipo.'); }
  const { e, cerrar } = abrir(buf);
  if (equipo) { for (let i = 0; i < 6; i++) e.par.set(cifrar3(equipo[i] ?? new Uint8Array(EQUIPO3)), EQ + i * EQUIPO3); e.par[0x234] = equipo.length; }
  for (const [l, d] of cajas) { const [b, o] = sitio(e, l); b.set(d ? cifrar3(d.subarray(0, CAJA3)) : new Uint8Array(CAJA3), o); }
  return cerrar();
}
export const { huecosCaja, cajasVacias, moverPk, soltarPk, primerHueco, dejarPk, anadirAlEquipo, escribirCajas, vaciarCajaHuevos } =
  organizador({ nCajas: N, porCaja: 30, tamCaja: CAJA3, plano, tamEquipo, especie: d => rd16(d, 0x20), objeto: d => rd16(d, 0x22), cartas: CARTAS, esHuevo, escribirLugares });
