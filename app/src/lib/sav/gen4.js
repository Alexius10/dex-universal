// v2.07: partidas de Diamante, Perla y Platino; v2.09: HeartGold y SoulSilver (.sav de 512 KB). El juego guarda dos copias (0 y 0x40000) y en cada una dos bloques: uno normal
// (entrenador, equipo, mochila…) y otro con las cajas. Cada bloque acaba en un pie de 20 bytes: contadores, tamaño, firma y suma. La copia buena de
// cada bloque puede estar en mitades distintas. Se cambia solo esa; la otra, más antigua, se queda como está y el juego la usa si la primera falla.
// HeartGold y SoulSilver: pie de 16 bytes; los dos bloques buenos están siempre en la misma mitad; y las cajas, cada una en 4096 bytes, llevan una
// lista de las que han cambiado desde el guardado anterior. **El juego solo vuelve a escribir esas** (sobre la otra mitad), así que toda caja que
// se toque hay que apuntarla ahí: si no, al guardar en el juego se perdería el cambio y la partida quedaría dañada.
// Fuente: pret/pokeplatinum (src/savedata.c, save_player.h, bag.h, pc_boxes.h), pret/pokeheartgold (src/save.c, pokemon_storage_system.h) y partidas reales.
import { organizador } from './comun.js';
import { descifrar, cifrar, rd16, rd32, wr16, wr32 } from './pk5.js';
import { leerCampos4, texto4, ponerTexto4 } from './pk4.js';
import { crc16 } from './bw.js';

const FIRMA = 0x20060623, MITAD = 0x40000, EQ = 236, CAJA = 136, N = 18;
const bolsillos = m => [['objetos', 'Objetos', 0, 165, 999], ['medicinas', 'Medicinas', 0x51c, 40, 999], ['balls', 'Poké Balls', 0x6bc, 15, 999], ['mt', 'MT y MO', 0x35c, 100, 99], ['bayas', 'Bayas', 0x5bc, 64, 999],
  ['cartas', 'Cartas', 0x4ec, 12, 999], ['batalla', 'Combate', 0x6f8, 30, 999], ['clave', 'Objetos clave', 0x294, 50, 1]].map(([id, nombre, o, huecos, max]) => ({ id, nombre, off: m + o, huecos, max }));
// HeartGold y SoulSilver: un hueco más de MT y nueve más de Balls
const BOLSA_HG = { objetos: [0, 165], medicinas: [0x520, 40], balls: [0x6c0, 24], mt: [0x35c, 101], bayas: [0x5c0, 64], cartas: [0x4f0, 12], batalla: [0x720, 30], clave: [0x294, 50] };
const BALLS_HG = [...Array.from({ length: 16 }, (_, i) => [i + 1, i + 1]), ...Array.from({ length: 8 }, (_, i) => [17 + i, 492 + i])]; // las de bonguri y la Competi Ball
const SOLO_SINNOH = [428, 429, 430, 431, 433, 436, 438, 439, 440, 441, 442, 443, 448, 449, 451, 452, 453, 454, 455, 457, 458, 459, 460, 461, 462, 463, 467]; // tienen nombre, pero en Johto no sirven ni aparecen
/** sinObjetos: los que el juego no tiene aunque su número esté por debajo del último */
export const FORMATOS4 = {
  dp: { clave: 'dp', nombre: 'Diamante y Perla', oficial: 'diamante-perla', normal: 0xc100, cajas: 0x121e0, entrenador: 0x64, equipo: 0x90, bolsillos: bolsillos(0x624), maxObjeto: 464, sinObjetos: [112], version: 10 },
  pt: { clave: 'pt', nombre: 'Platino', oficial: 'platino', normal: 0xcf2c, cajas: 0x121e4, entrenador: 0x68, equipo: 0x98, bolsillos: bolsillos(0x630), maxObjeto: 467, sinObjetos: [], version: 12 },
  hgss: { clave: 'hgss', nombre: 'HeartGold y SoulSilver', oficial: 'heartgold-soulsilver', normal: 0xf628, cajas: 0x12310, enCajas: 0xf700, pie: 16, caja: 0x1000, cambiadas: 0x12004, nombres: 0x12008, entrenador: 0x64, equipo: 0x90, zumos: 0x590,
    bolsillos: bolsillos(0x644).map(b => ({ ...b, off: 0x644 + BOLSA_HG[b.id][0], huecos: BOLSA_HG[b.id][1] })), maxObjeto: 536, sinObjetos: SOLO_SINNOH, balls: BALLS_HG, version: 7 },
};
/** Pie de un bloque: { bien, global, propio }. El de 16 bytes (HeartGold y SoulSilver) lleva un solo contador */
function pie(s, ini, tam, id, largo = 20) {
  if (largo === 16) { const p = ini + tam - 16; return { ini, bien: rd32(s, p + 4) === tam && rd32(s, p + 8) === FIRMA && rd16(s, p + 12) === id && rd16(s, p + 14) === crc16(s, ini, tam - 16), global: rd32(s, p), propio: 0 }; }
  const p = ini + tam - 20;
  return { ini, bien: rd32(s, p + 8) === tam && rd32(s, p + 12) === FIRMA && s[p + 16] === id && rd16(s, p + 18) === crc16(s, ini, tam - 20), global: rd32(s, p), propio: rd32(s, p + 4) };
}
const cmp = (a, b) => (a === 0xffffffff && b === 0 ? -1 : a === 0 && b === 0xffffffff ? 1 : Math.sign(a - b));
/** Las copias buenas, de la más nueva a la más antigua (la misma regla que usa el juego) */
const copias = (a, b) => (a.bien && b.bien ? ((cmp(a.global, b.global) || cmp(a.propio, b.propio)) >= 0 ? [a, b] : [b, a]) : [a, b].filter(x => x.bien));
function mirar(s) {
  if (s.length < 0x80000) return null;
  for (const f of Object.values(FORMATOS4)) {
    if (f.pie === 16) {
      const M = [0, MITAD].map(m => ({ n: pie(s, m, f.normal, 0, 16), c: pie(s, m + f.enCajas, f.cajas, 1, 16) })), n = copias(M[0].n, M[1].n); if (!n.length) continue;
      const e = n.map(x => M.find(y => y.n === x)).find(y => y.c.bien && y.c.global === y.n.global); if (e) return { f, n: e.n.ini, c: e.c.ini, aviso: n[0] !== e.n };
      continue;
    }
    const n = copias(pie(s, 0, f.normal, 0), pie(s, MITAD, f.normal, 0)), c = copias(pie(s, f.normal, f.cajas, 1), pie(s, MITAD + f.normal, f.cajas, 1));
    if (!n.length || !c.length) continue;
    // Las dos partes tienen que ser del mismo guardado; si no, el juego usa la anterior del bloque normal
    const k = n.find(x => x.global === c[0].global), nn = k ?? n[0], cc = k ? c[0] : c.find(x => x.global === n[0].global) ?? c[0];
    return { f, n: nn.ini, c: cc.ini, aviso: n[0] !== nn || cc !== c[0] };
  }
  return null;
}
const visto = new WeakMap();
const estado = s => { let e = visto.get(s); if (!e) { e = mirar(s); if (!e) throw new Error('La partida no es de Diamante, Perla, Platino, HeartGold o SoulSilver, o está dañada.'); visto.set(s, e); } return e; };
export const reconoce4 = s => { try { estado(s); return true; } catch { return false; } };
/** Copia de la partida para escribir; cerrar() pone la suma de los bloques tocados */
function abrir(buf) {
  const s = new Uint8Array(buf), e = estado(buf); visto.set(s, e);
  const cierra = (ini, tam) => wr16(s, ini + tam - 2, crc16(s, ini, tam - (e.f.pie ?? 20)));
  return { s, e, cerrar: (...q) => { if (q.includes('normal')) cierra(e.n, e.f.normal); if (q.includes('cajas')) cierra(e.c, e.f.cajas); return s; } };
}
const sitio = (e, l) => (l.tipo === 'equipo' ? e.n + e.f.equipo + 8 + l.i * EQ : e.f.caja ? e.c + l.caja * e.f.caja + l.i * CAJA : e.c + 4 + (l.caja * 30 + l.i) * CAJA);
/** Apunta que una caja ha cambiado (HeartGold y SoulSilver) */
const apunta = (s, e, caja) => { if (e.f.cambiadas) { const o = e.c + e.f.cambiadas; wr32(s, o, (rd32(s, o) | (1 << caja)) >>> 0); } };
export function plano(s, l) { const o = sitio(estado(s), l), d = s.subarray(o, o + (l.tipo === 'equipo' ? EQ : CAJA)); return d.every(x => x === 0) ? new Uint8Array(d.length) : descifrar(d); }
export const tamEquipo = s => { const e = estado(s); return Math.min(6, rd32(s, e.n + e.f.equipo + 4)); };
const esHuevo = d => !!(rd32(d, 0x38) & 0x40000000), nombreCaja = (e, b) => e.c + (e.f.nombres ?? 4 + N * 30 * CAJA) + b * 40;

export function leerSav(buf) {
  const s = buf instanceof Uint8Array ? buf : new Uint8Array(buf), e = estado(s), { f } = e, t = e.n + f.entrenador, avisos = [];
  if (e.aviso) avisos.push('El último guardado está incompleto. El juego usará el anterior, y es el que se edita aquí.');
  const pk = (l, o) => ({ lugar: l, off: o, ...leerCampos4(plano(s, l)) });
  const equipo = Array.from({ length: tamEquipo(s) }, (_, i) => pk({ tipo: 'equipo', i }, sitio(e, { tipo: 'equipo', i })));
  const cajas = Array.from({ length: N }, (_, b) => ({ nombre: texto4(s, nombreCaja(e, b), 20) || `CAJA ${b + 1}`, pokemon: Array.from({ length: 30 }, (_, i) => ({ tipo: 'caja', caja: b, i })).filter(l => rd16(plano(s, l), 8)).map(l => pk(l, sitio(e, l))) }));
  return { entrenador: { nombre: texto4(s, t, 8), tid: rd16(s, t + 0x10), sid: rd16(s, t + 0x12), chica: !!s[t + 0x18], dinero: rd32(s, t + 0x14), medallas: [...Array(8)].reduce((a, _, i) => a + ((s[t + 0x1a] >> i) & 1) + (f.clave === 'hgss' ? (s[t + 0x1f] >> i) & 1 : 0), 0) },
    equipo, cajas, mochila: leerMochila(s), avisos, sumasMal: [], juego: f.clave, maxObjeto: f.maxObjeto, sinObjetos: f.sinObjetos, ...(f.balls ? { balls: f.balls } : {}) };
}
/** Datos del entrenador que van en los Pokémon que recibe. Diamante y Perla no guardan cuál de las dos es: se mira en los Pokémon del jugador */
export function datosEntrenador(s) {
  const { n, f } = estado(s), t = n + f.entrenador, tid = rd16(s, t + 0x10), sid = rd16(s, t + 0x12), suyo = d => rd16(d, 8) && rd16(d, 0x0c) === tid && rd16(d, 0x0e) === sid && (d[0x5f] === 10 || d[0x5f] === 11);
  let version = s[t + 0x1c];
  if (!version && f.clave === 'dp') {
    const lugares = [...Array.from({ length: tamEquipo(s) }, (_, i) => ({ tipo: 'equipo', i })), ...Array.from({ length: N * 30 }, (_, k) => ({ tipo: 'caja', caja: Math.floor(k / 30), i: k % 30 }))];
    for (const l of lugares) { const d = plano(s, l); if (suyo(d)) { version = d[0x5f]; break; } }
  }
  return { tid, sid, idioma: s[t + 0x19] || 7, version: version || f.version, chica: !!s[t + 0x18], nombreCrudo: s.slice(t, t + 16) };
}

export function leerMochila(s) {
  const { n, f } = estado(s);
  return f.bolsillos.map(b => { const items = []; for (let i = 0; i < b.huecos; i++) { const o = n + b.off + i * 4, k = rd16(s, o); if (k) items.push({ indice: k, cantidad: rd16(s, o + 2) }); } return { ...b, items }; });
}
export function escribirMochila(buf, lista) {
  const { s, e, cerrar } = abrir(buf);
  for (const b of lista) {
    const d = e.f.bolsillos.find(x => x.id === b.id); if (b.items.length > d.huecos) throw new Error(`${d.nombre}: máximo ${d.huecos} objetos distintos.`);
    for (let i = 0; i < d.huecos; i++) { const o = e.n + d.off + i * 4, it = b.items[i]; wr16(s, o, it ? it.indice : 0); wr16(s, o + 2, it ? it.cantidad : 0); }
  }
  return cerrar('normal');
}
export const DINERO_MAX4 = 999999;
export function escribirDinero(buf, n) {
  if (!Number.isInteger(n) || n < 0 || n > DINERO_MAX4) throw new Error(`El dinero debe estar entre 0 y ${DINERO_MAX4}.`);
  const { s, e, cerrar } = abrir(buf); wr32(s, e.n + e.f.entrenador + 0x14, n); return cerrar('normal');
}
export function escribirPokemon(buf, l, d) { const { s, e, cerrar } = abrir(buf); s.set(cifrar(d).subarray(0, l.tipo === 'equipo' ? EQ : CAJA), sitio(e, l)); if (l.tipo === 'caja') apunta(s, e, l.caja); return cerrar(l.tipo === 'equipo' ? 'normal' : 'cajas'); }
export function nombrarCaja(buf, caja, nombre) {
  const n = nombre.trim(); if (!n) throw new Error('Escribe un nombre para la caja.'); if ([...n].length > 8) throw new Error('El nombre de una caja admite como máximo 8 caracteres.');
  const { s, e, cerrar } = abrir(buf); ponerTexto4(s, nombreCaja(e, caja), n, 8); return cerrar('cajas');
}
function escribirLugares(buf, equipo, cajas) {
  const { s, e, cerrar } = abrir(buf), q = [];
  if (equipo) {
    const o = e.n + e.f.equipo, hueco = cifrar(new Uint8Array(EQ)), { zumos } = e.f;
    // Lo que ha bebido cada uno (zumo de bonguri) va aparte, por puesto: sigue a su Pokémon
    if (zumos) { const de = new Map(); for (let i = 0; i < tamEquipo(buf); i++) de.set(rd32(buf, o + 8 + i * EQ), buf.slice(o + zumos + i * 5, o + zumos + i * 5 + 5)); for (let i = 0; i < 6; i++) s.set((equipo[i] && de.get(rd32(equipo[i], 0))) ?? new Uint8Array(5), o + zumos + i * 5); }
    for (let i = 0; i < 6; i++) s.set(equipo[i] ? cifrar(equipo[i]) : hueco, o + 8 + i * EQ); wr32(s, o + 4, equipo.length); q.push('normal'); }
  if (cajas.length) { const hueco = cifrar(new Uint8Array(CAJA)); for (const [l, d] of cajas) { s.set(d ? cifrar(d.subarray(0, CAJA)) : hueco, sitio(e, l)); apunta(s, e, l.caja); } q.push('cajas'); }
  return cerrar(...q);
}
export const { huecosCaja, cajasVacias, moverPk, soltarPk, primerHueco, dejarPk, anadirAlEquipo, escribirCajas, vaciarCajaHuevos } =
  organizador({ nCajas: N, porCaja: 30, tamCaja: CAJA, plano, tamEquipo, especie: d => rd16(d, 8), objeto: d => rd16(d, 0x0a), esHuevo, escribirLugares });
