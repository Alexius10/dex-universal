// Objetos del suelo (visibles y ocultos) y tiendas de Platino (v1.54) y de Diamante y Perla (v1.66). Referencia: pret/pokeplatinum.
// - Visibles: guion 404 (370 en Diamante y Perla). Cada entrada es «SetVar 0x8008, objeto; SetVar 0x8009, cantidad; GoTo». El mapa que la usa tiene un
//   personaje con el guion 7000 + n.
// - Ocultos: tabla del arm9 de 8 bytes (objeto, cantidad, alcance, 0, n). El mapa que lo usa tiene un letrero con el guion 8000 + n.
// - Tienda común: lista de {objeto, tramo de medallas}; todas las ciudades venden la misma. Se enseña como seis tiendas, una por
//   tramo. Las especiales son listas acabadas en 0xFFFF con una tabla de punteros. Si crecen, pasan a la ITCM.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { cabecerasMapa4 } from './zonas.js';
import { aOffset9 } from './codigo-nds.js';

const _ = null;
const hex = s => s.split(' ').flatMap(x => (x === '....' ? [_, _] : [x.slice(0, 2) === '..' ? _ : parseInt(x.slice(0, 2), 16), parseInt(x.slice(2), 16)]));
const COMUN = hex('1048 0022 01ae 9300 c518 6b88 9942 05db 2d88 6300 f552 631c 1b06 1c0e 521c 1206 120e ..2a efd3 0749 6000 01aa 1152 0023 0093 786f 8037 3968 .... .... 0120 21b0 f0bd .... ....');   // el número de entradas está en +0x22 y el puntero en +0x42
const PROPIAS = hex('0120 00e0 0020 9300 0090 054a 606f 8034 d258 2168 0023 .... .... 0120 01b0 18bd .... ....'); // el puntero a la tabla está en +0x20
const PROPIAS_DP = hex('0528 01d8 0120 00e0 0020 9300 0090 064a 606f 8034 d258 2168 0023 .... .... 0120 01b0 18bd f8ff 0000 .... ....'); // aquí, en +0x28
// Diamante y Perla: 19 tiendas propias (sin la de bayas del sótano), con los mismos números
// v1.75: HeartGold y SoulSilver. Treinta listas; la 10 y la 12 se usan en dos sitios
const PROPIAS_HG = hex('18b5 83b0 041c .... .... 011c 201c 8030 0068 .... .... 0023 0093 0193 0293 021c 606f 8034 2168 9400 034a 1259 .... .... 0120 03b0 18bd .... .... ....');
const TIENDAS_HG = [[0, 'Ciudad Cerezo'], [1, 'Ciudad Malva'], [2, 'Pueblo Azalea'], [3, 'C. C. Trigal, 1.ª planta (izquierda)'], [4, 'C. C. Trigal, 1.ª planta (derecha)'], [5, 'C. C. Trigal, 2.ª planta'], [6, 'C. C. Trigal, 3.ª planta, y Zona Safari'], [7, 'C. C. Trigal, 4.ª planta (MT)'], [8, 'Herboristería del Subterráneo de Trigal'], [9, 'Ciudad Iris'], [10, 'Ciudad Olivo'], [11, 'Farmacia de Ciudad Orquídea'],
  [28, 'Tienda de Pueblo Caoba, con el Team Rocket'], [29, 'Tienda de Pueblo Caoba, sin el Team Rocket'], [12, 'Ciudad Endrino y Acceso al Frente'], [13, 'Liga Pokémon'], [15, 'Ciudad Azafrán'], [16, 'Pueblo Lavanda'], [14, 'Ciudad Carmín y Zona Safari'], [18, 'C. C. Azulona, 1.ª planta (izquierda)'], [19, 'C. C. Azulona, 1.ª planta (derecha)'], [20, 'C. C. Azulona, 2.ª planta (MT)'], [21, 'C. C. Azulona, 3.ª planta'], [22, 'C. C. Azulona, 4.ª planta (izquierda)'], [23, 'C. C. Azulona, 4.ª planta (derecha)'],
  [24, 'Ciudad Fucsia'], [17, 'Ciudad Celeste'], [25, 'Ciudad Plateada'], [26, 'Ciudad Verde'], [27, 'Plaza Monte Moon']];
const JUEGO = { pt: { guion: 404, propias: PROPIAS, puntero: 0x20, n: 20 }, dp: { guion: 370, propias: PROPIAS_DP, puntero: 0x28, n: 19 }, hgss: { guion: 141, setvar: 41, propias: PROPIAS_HG, puntero: 0x38, n: 30, comun: hex('03ae 9300 c518 6b88 9942 05db 2d88 6300 f552 631c 1b06 1c0e 521c 1206 120e ..2a efd3 0849 6000 03aa 1152 0023 0093 0193 0293 786f 8037 3968 .... .... 0120 23b0 f0bd .... .... .... ....'), cmp: 0x1e, ptr: 0x42 } };
const MAX_OBJ = juego => (juego === 'hgss' ? 536 : 467);
export const MAX_COMUN4 = 63, MAX_TRAMO4 = 12, MAX_PROPIA4 = 14;
const TRAMOS = ['desde el principio', 'con 1 medalla', 'con 3 medallas', 'con 5 medallas', 'con 7 medallas', 'con 8 medallas'];
// número en la tabla de punteros → nombre; el orden de esta lista es el que se enseña (el de la aventura)
const TIENDAS = [[0, 'Ciudad Jubileo'], [1, 'Ciudad Pirita'], [2, 'Pueblo Aromaflor'], [3, 'Ciudad Vetusta'], [4, 'Herboristería de Ciudad Vetusta'], [5, 'Ciudad Corazón'], [6, 'Pueblo Sosiego'],
  [9, 'C. C. Rocavelo, 1.ª planta (izquierda)'], [8, 'C. C. Rocavelo, 1.ª planta (derecha)'], [10, 'C. C. Rocavelo, 2.ª planta (arriba)'], [11, 'C. C. Rocavelo, 2.ª planta (centro)'], [12, 'C. C. Rocavelo, 3.ª planta (arriba)'], [13, 'C. C. Rocavelo, 3.ª planta (abajo)'], [19, 'C. C. Rocavelo, sótano'],
  [7, 'Ciudad Pradera'], [14, 'Pueblo Caelestis'], [16, 'Ciudad Canal'], [15, 'Ciudad Puntaneva'], [17, 'Ciudad Marina'], [18, 'Liga Pokémon']];
const PLANTA = /C\. C\.|Herbor|Farmacia|Tienda de|Plaza Monte/;

// En la lista de la tienda, el número de la MT se dibuja a la izquierda y el juego solo le hace sitio si el ÚLTIMO objeto es una MT: van al final
const esMT = k => k >= 328 && k <= 420;
const mtAlFinal = (l, num = x => x) => [...l.filter(x => !esMT(num(x))), ...l.filter(x => esMT(num(x)))];

const una = (d, f) => { const h = buscarTodas(d, f); return h.length === 1 ? h[0] : -1; };

/** Desplazamiento del objeto en cada entrada del guion 404 (null si la entrada no es un objeto) */
function visibles(d, SV = 40) { // SV: número de la orden SetVar
  const r = [];
  for (let o = 0; o + 4 <= d.length && u16(d, o) !== 0xfd13; o += 4) {
    const a = o + 4 + u32(d, o);
    r.push(a + 14 <= d.length && u16(d, a) === SV && u16(d, a + 2) === 0x8008 && u16(d, a + 6) === SV && u16(d, a + 8) === 0x8009 ? a + 4 : null);
  }
  return r;
}
/** Tabla de ocultos: filas de 8 bytes con su número (en Platino en orden; en Diamante y Perla, no). Devuelve número → posición */
function ocultos(d, max = 467) {
  let mejor = null;
  for (let i = 0; i + 80 <= d.length; i += 4) {
    const m = new Map();
    for (let o = i; o + 8 <= d.length; o += 8) { const it = u16(d, o), n = u16(d, o + 6); if (n > 999 || u16(d, o + 4) || !it || it > max || !d[o + 2] || d[o + 2] > 99 || d[o + 3] > 9 || m.has(n)) break; m.set(n, o); }
    if (m.size > 100 && (!mejor || m.size > mejor.size)) mejor = m;
    if (m.size > 100) i += m.size * 8 - 4;
  }
  return mejor;
}

/** a9: arm9; scr: guiones; ev: eventos de los mapas (zone_event.narc); nEnc y nLug: cuántas zonas de salvajes y lugares hay */
export function localizarObjetos4({ a9, scr, ev, nEnc, nLug, juego = 'pt' }) {
  const J = JUEGO[juego], GUION = J.guion;
  const vis = scr[GUION] ? visibles(scr[GUION], J.setvar) : [], oc = ocultos(a9, MAX_OBJ(juego)), sueltos = [], vistos = new Set();
  for (const c of cabecerasMapa4(a9, juego, nEnc, nLug, true)) {
    const e = ev[c.eventos]; if (!e || e.length < 8) continue;
    const nl = u32(e, 0); let q = 4;
    if (nl > 200 || q + nl * 20 + 4 > e.length) continue;
    const letreros = [], gente = [];
    for (let k = 0; k < nl; k++, q += 20) letreros.push(u16(e, q));
    const np = u32(e, q); q += 4;
    if (np > 200 || q + np * 32 > e.length) continue;
    for (let k = 0; k < np; k++, q += 32) gente.push(u16(e, q + 10));
    for (const g of gente) { const n = g - 7000; if (n >= 0 && n < vis.length && vis[n] != null && !vistos.has(g)) { vistos.add(g); sueltos.push({ n, oculto: false, off: vis[n], lugar: c.lugar }); } }
    if (oc) for (const g of letreros) { const n = g - 8000; if (oc.has(n) && !vistos.has(g)) { vistos.add(g); sueltos.push({ n, oculto: true, off: oc.get(n), lugar: c.lugar }); } }
  }
  const r = { suelo: sueltos, comun: null, propias: null };
  const c = una(a9, J.comun ?? COMUN), oN = J.cmp ?? 0x22, oP = J.ptr ?? 0x42, p = una(a9, J.propias);
  if (c >= 0) {
    const n = a9[c + oN], o = aOffset9(a9, u32(a9, c + oP));
    if (o != null && n && Array.from({ length: n }, (_, k) => u16(a9, o + k * 4 + 2)).every(t => t >= 1 && t <= 6)) r.comun = { cmp: c + oN, ptr: c + oP, o, n };
  }
  if (p >= 0) {
    const t = aOffset9(a9, u32(a9, p + J.puntero)), l = [];
    for (let k = 0; t != null && k < J.n; k++) { const o = aOffset9(a9, u32(a9, t + k * 4)); let n = 0; if (o == null) break; while (n < 40 && u16(a9, o + n * 2) !== 0xffff) n++; if (n === 40) break; l.push({ ptr: t + k * 4, o, n }); }
    if (l.length === J.n) r.propias = l;
  }
  return r;
}

export function leerObjetos4(ctx, { objeto, lugares }) {
  const L = localizarObjetos4(ctx), { a9, scr, juego = 'pt' } = ctx, GUION = JUEGO[juego].guion, avisos = [], tiendas = [];
  const objetos_mapa = [...L.suelo].sort((a, b) => a.lugar - b.lugar || a.oculto - b.oculto || a.n - b.n).map(x => ({ id: `${juego}-${x.oculto ? 'oculto' : 'obj'}-${x.n}`, lugar: lugares[x.lugar] || 'Sin nombre', oculto: x.oculto, objeto: objeto(u16(x.oculto ? a9 : scr[GUION], x.off)), crudo: { n: x.n } })).filter(x => x.objeto);
  if (L.comun) for (let t = 1; t <= 6; t++) {
    const l = []; for (let k = 0; k < L.comun.n; k++) if (u16(a9, L.comun.o + k * 4 + 2) === t) l.push(objeto(u16(a9, L.comun.o + k * 4)));
    tiendas.push({ id: `${juego}-tienda-comun-${t}`, nombre: `Todas las ciudades, ${TRAMOS[t - 1]}`, objetos: l.filter(Boolean), max: MAX_TRAMO4, puede_vaciarse: true });
  }
  if (L.propias) for (const [k, n] of juego === 'hgss' ? TIENDAS_HG : TIENDAS) { const p = L.propias[k]; if (!p) continue; tiendas.push({ id: `${juego}-tienda-${k}`, nombre: PLANTA.test(n) ? n : `${n} (productos propios)`, objetos: Array.from({ length: p.n }, (_, i) => objeto(u16(a9, p.o + i * 2))).filter(Boolean), max: MAX_PROPIA4 }); }
  if (!L.comun || !L.propias) avisos.push('No se han encontrado todas las tiendas.');
  return { objetos_mapa, tiendas, avisos };
}

/** C: codigoNDS; scr: guiones (se modifican). Devuelve { cambios, noAplicados, guiones } */
export function escribirObjetos4({ C, scr, ev, nEnc, nLug, juego = 'pt' }, base, editado, { ixObj }) {
  const cambios = [], noAplicados = []; let guiones = false;
  const L = localizarObjetos4({ a9: C.arm9(), scr, ev, nEnc, nLug, juego }), GUION = JUEGO[juego].guion;
  const ix = id => { const k = ixObj(id); if (!(k >= 1 && k <= MAX_OBJ(juego))) throw new Error(`el objeto «${id}» no existe en este juego`); return k; };
  const b16 = l => l.flatMap(v => [v & 255, v >> 8]), b32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // ---- Suelo
  const bO = new Map((base.objetos_mapa ?? []).map(x => [x.id, x])), sitio = new Map(L.suelo.map(x => [`${juego}-${x.oculto ? 'oculto' : 'obj'}-${x.n}`, x]));
  let n = 0;
  for (const x of editado.objetos_mapa ?? []) {
    const b = bO.get(x.id);
    if (!b) { noAplicados.push(`${x.lugar}: no se pueden añadir objetos nuevos al mapa.`); continue; }
    if (b.objeto === x.objeto) continue;
    try {
      const s = sitio.get(x.id), k = ix(x.objeto); if (!s) throw new Error('no se encuentra en la ROM');
      if (s.oculto) C.poner(null, C.base9 + s.off, b16([k])); else { scr[GUION][s.off] = k & 255; scr[GUION][s.off + 1] = k >> 8; guiones = true; }
      n++;
    } catch (e) { noAplicados.push(`${x.lugar}: ${e.message}.`); }
  }
  if (n) cambios.push(`Objetos del suelo: ${n} cambiados`);
  // ---- Tiendas (los punteros se vuelven a mirar en cada una: reservar sitio mueve cosas dentro del arm9, no su código)
  const bT = new Map((base.tiendas ?? []).map(x => [x.id, x])), cambian = (editado.tiendas ?? []).filter(t => bT.has(t.id) && !igual(bT.get(t.id).objetos, t.objetos));
  const comunes = cambian.filter(t => /comun/.test(t.id));
  if (comunes.length) try {
    if (!L.comun) throw new Error('no se encuentran en la ROM');
    const T = Array.from({ length: 6 }, (_, k) => { const t = editado.tiendas.find(x => x.id === `${juego}-tienda-comun-${k + 1}`); if (t.objetos.length > MAX_TRAMO4) throw new Error(`${t.nombre}: como mucho ${MAX_TRAMO4} objetos`); return t.objetos.map(ix); });
    // se respeta el orden en que el juego mezcla los tramos; lo añadido va al final
    const a = C.arm9(), nueva = [], cola = T.map(l => [...l]);
    for (let k = 0; k < L.comun.n; k++) { const t = u16(a, L.comun.o + k * 4 + 2); if (cola[t - 1].length) nueva.push([cola[t - 1].shift(), t]); }
    cola.forEach((l, k) => l.forEach(o => nueva.push([o, k + 1])));
    if (!T[0].length) throw new Error('la tienda del principio necesita al menos un objeto');
    if (nueva.length > MAX_COMUN4) throw new Error(`entre todos los tramos caben ${MAX_COMUN4} objetos`);
    const bytes = b16(mtAlFinal(nueva, x => x[0]).flat());
    if (nueva.length <= L.comun.n) C.poner(null, C.base9 + L.comun.o, bytes);
    else { const d = C.reservar(bytes); C.poner(null, C.base9 + L.comun.ptr, b32(d)); }
    C.poner(null, C.base9 + L.comun.cmp, [nueva.length]);
    for (const t of comunes) cambios.push(`${t.nombre}: tienda`);
  } catch (e) { noAplicados.push(`Tienda de todas las ciudades: ${e.message}.`); }
  for (const t of cambian) if (!/comun/.test(t.id)) try {
    const p = L.propias?.[+t.id.replace(/^[a-z]+-tienda-/, '')]; if (!p) throw new Error('no se encuentra en la ROM');
    if (!t.objetos.length || t.objetos.length > MAX_PROPIA4) throw new Error(`una tienda tiene de 1 a ${MAX_PROPIA4} objetos`);
    const bytes = b16([...mtAlFinal(t.objetos.map(ix)), 0xffff]);
    if (t.objetos.length <= p.n) { const o = aOffset9(C.arm9(), u32(C.arm9(), p.ptr)); C.poner(null, C.base9 + o, bytes); }
    else { const d = C.reservar(bytes); C.poner(null, C.base9 + p.ptr, b32(d)); }
    cambios.push(`${t.nombre}: tienda`);
  } catch (e) { noAplicados.push(`${t.nombre}: ${e.message}.`); }
  return { cambios, noAplicados, guiones };
}

/** Precio y bolsillo de cada objeto (pl_item_data.narc, con una tabla objeto → registro en el arm9). Map índice → { precio, bolsillo } */
const BOLS4 = ['objetos', 'objetos', 'balls', 'mt', 'bayas', 'cartas', 'objetos', 'clave'];
export function atributosObjetos4(a9, datos) {
  const i = tablaObjetos4(a9); if (i < 0) return null;
  const m = new Map();
  for (let k = 1; k < (datos.length > 500 ? 537 : 468); k++) { const d = datos[u16(a9, i + k * 8)]; if (d && u16(a9, i + k * 8)) m.set(k, { precio: u16(d, 0), bolsillo: BOLS4[(u16(d, 8) >> 7) & 15] ?? null }); }
  return m;
}
/** Tabla del arm9 objeto → registro de datos (8 bytes por objeto) o -1 */
export function tablaObjetos4(a9) {
  for (let i = 0; i + 468 * 8 <= a9.length; i += 2) {
    if (u16(a9, i + 8) !== 1 || u16(a9, i + 14) !== 1) continue;
    let ok = true; for (let k = 2; k < 8 && ok; k++) ok = u16(a9, i + k * 8) === k && u16(a9, i + k * 8 + 6) === k; // las siete primeras Poké Balls
    if (!ok) continue;
    return i;
  }
  return -1;
}
