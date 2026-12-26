// Combates fijos, errantes, intercambios y Pokémon prestados de HeartGold y SoulSilver (v1.76). Referencia: pret/pokeheartgold.
// - Fijos: en los guiones, «combate especie, nivel, variocolor» (589). Se cambian también los gritos (76), las frases del lugar y el
//   dibujo del mapa: los Pokémon que se ven fuera de la Poké Ball están en la misma tabla que los que te siguen (overlay 1).
// - Errantes: como en Platino, la función del arm9 que los suelta lleva especie y nivel en el código; se cambia por una tabla. La que
//   dice qué errante es por su especie pasa a mirar esa tabla, y la que decide si el combate era con un errante, qué ejemplar es.
// - Intercambios y préstamos: archivo a/1/1/2 (lo que dan y lo que piden), motes en el banco 200 y frases de cada sitio.
import { buscarTodas } from './buscar.js';
import { u16, u32, codificar4 } from './nds.js';
import { blThumb, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { cambiarNombre4 } from './regalos4.js';
import { CUAL, CUAL_NUEVO, destinoBL } from './encuentros4.js';

export const RUTA_TRATOS_HG = 'a/1/1/2';
const _ = null, COMBATE = 589, GRITO = 76, RETRATO = 452, OV_CAMPO = 1, OV_SALVAJES = 2, MOTES = 200;
const hex = s => s.split(' ').flatMap(x => (x === '....' ? [_, _] : [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2), 16)]));
const una = (d, f) => { const h = d ? buscarTodas(d, f) : []; return h.length === 1 ? h[0] : -1; };
const valida = v => v >= 1 && v <= 493;
const nivelBueno = n => n >= 1 && n <= 100;
const w16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8; };

/** g: guiones con el combate (y cuántas veces sale en cada uno). gritos: otros guiones donde suena. t: bancos con su nombre. voz: frases
 *  con el sonido que hace, «banco:frase». dib: dibujo del mapa (número y su fila original, por si se vuelve a poner el de siempre) */
const FIJOS = [
  { id: 'sudowoodo', lugar: 'árbol raro de la Ruta 36', g: { 243: 2 }, dib: [381, 186, 0] },
  { id: 'lapras', lugar: 'fondo de la Cueva Unión, los viernes', g: { 58: 1 }, dib: [390, 228, 0] },
  { id: 'gyarados', lugar: 'Lago de la Furia (siempre variocolor)', g: { 938: 1 }, t: [615, 625, 626, 628], voz: [[626, 0]], dib: [237, 183, 0], rojo: true },
  { id: 'electrode', lugar: 'los tres de la Guarida Rocket (Pueblo Caoba)', g: { 90: 3 }, t: [113], dib: [1019] },
  { id: 'suicune', lugar: 'Ruta 25, tras seguirlo por Johto y Kanto', g: { 24: 1, 216: 1 }, gritos: [202, 252, 776, 875], t: [60, 61, 351, 363, 399, 483, 572], dib: [1039], leg: true },
  { id: 'ho-oh', lugar: 'azotea de la Torre Campana', g: { 21: 'v' }, t: [57, 58], voz: [[58, 4]], leg: true },
  { id: 'lugia', lugar: 'cascada de las Islas Remolino', g: { 104: 'v' }, t: [124, 125, 130], voz: [[125, 4]], leg: true },
  { id: 'snorlax', lugar: 'dormido en la Ruta 11', g: { 197: 1, 199: 1 }, t: [346, 347, 348], dib: [395, 194, 6 | (23 << 10)] },
  { id: 'articuno', lugar: 'Islas Espuma', g: { 14: 1 }, dib: [1024], leg: true },
  { id: 'zapdos', lugar: 'Ruta 10, junto a la Central Eléctrica', g: { 191: 1 }, t: [341], voz: [[341, 7]], dib: [1025], leg: true },
  { id: 'moltres', lugar: 'Monte Plateado', g: { 106: 1 }, dib: [1026], leg: true },
  { id: 'mewtwo', lugar: 'Cueva Celeste', g: { 11: 1 }, dib: [1029], leg: true },
  { id: 'kyogre', lugar: 'Torre Oculta', g: { 134: 1 }, t: [149], voz: [[149, 0]], dib: [1043], leg: true, solo: 'hg' },
  { id: 'groudon', lugar: 'Torre Oculta', g: { 133: 1 }, t: [148], voz: [[148, 0]], dib: [1044], leg: true, solo: 'ss' },
  { id: 'rayquaza', lugar: 'Torre Oculta, con el Kyogre de HeartGold y el Groudon de SoulSilver en el equipo', g: { 135: 1 }, t: [150], voz: [[150, 0], [150, 2]], dib: [1045], leg: true, evento: true },
  { id: 'latios', lugar: 'Ciudad Plateada, con el Rocío Bondad de evento', g: { 750: 'l' }, t: [460, 464], voz: [[460, 10]], dib: [1042], leg: true, evento: true, solo: 'hg' },
  { id: 'latias', lugar: 'Ciudad Plateada, con el Rocío Bondad de evento', g: { 750: 'l' }, t: [460, 464], voz: [[460, 11]], dib: [1041], leg: true, evento: true, solo: 'ss' },
];
const ERRANTES = [
  { k: 0, id: 'raikou', lugar: 'recorre Johto tras verlo en la Torre Quemada (1)', gritos: [24], t: [60], dib: 1037 },
  { k: 1, id: 'entei', lugar: 'recorre Johto tras verlo en la Torre Quemada (2)', gritos: [24], t: [60], dib: 1038 },
  { k: 2, id: 'latias', lugar: 'recorre Kanto tras hablar con Máximo en Ciudad Carmín', gritos: [], retrato: 776, t: [464, 483], solo: 'hg' },
  { k: 3, id: 'latios', lugar: 'recorre Kanto tras hablar con Máximo en Ciudad Carmín', gritos: [], retrato: 776, t: [464, 483], solo: 'ss' },
];
// t: bancos con las frases; pide: false si vale cualquiera
const TRATOS = [
  { k: 0, id: 'onix', lugar: 'casa de Ciudad Malva', t: [562] }, { k: 1, id: 'machop', lugar: 'C. Comercial de Ciudad Trigal, 5.ª planta', t: [596] },
  { k: 2, id: 'voltorb', lugar: 'casa de Ciudad Olivo', t: [608] }, { k: 3, id: 'dodrio', lugar: 'casa de Ciudad Endrino', t: [634], sexo: 947 },
  { k: 5, id: 'steelix', lugar: 'Yasmina, en Ciudad Olivo (le vale cualquiera)', t: [606], pide: false }, { k: 8, id: 'magneton', lugar: 'Central Eléctrica', t: [344, 345] },
  { k: 9, id: 'xatu', lugar: 'Centro Pokémon de Ciudad Plateada', t: [463] }, { k: 10, id: 'pikachu', lugar: 'Lt. Surge, en Ciudad Azafrán', t: [535], orden: { 12: 'pd', 13: 'pd', 15: 'pp', 17: 'dp' } },
  { k: 11, id: 'rhyhorn', lugar: 'Brock, en la Cueva Diglett (sabe Colmillo Rayo)', t: [47] }, { k: 12, id: 'beldum', lugar: 'Máximo, en Ciudad Azafrán', t: [537] },
];
const PRESTADOS = [{ k: 7, id: 'spearow', lugar: 'con una Carta, en el acceso de la Ruta 35 a Ciudad Trigal', g: 241, t: [388] }, { k: 6, id: 'shuckle', lugar: 'casa de Ciudad Orquídea', g: 880, t: [576] }];
const N_TRATOS = 13, LARGO_TRATO = 84, PIDE = 76;

const mio = (x, soul) => !x.solo || x.solo === (soul ? 'ss' : 'hg');
/** Órdenes de un guion que empiezan por estas medias palabras (null = cualquiera) */
const ordenes = (d, ...l) => { const r = []; for (let o = 0; d && o + l.length * 2 <= d.length; o++) if (l.every((v, k) => v == null || u16(d, o + k * 2) === v)) r.push(o); return r; };
const gritos = (d, s) => ordenes(d, GRITO, s, 0).map(o => o + 2);

/** Dónde está cada combate de un guion: { sp: [posiciones], nv: [posiciones] } o null si no es lo esperado */
function combates(d, forma, soul) {
  if (!d) return null;
  if (forma === 'v' || forma === 'l') { // la especie va en una variable (y en Ho-Oh y Lugia también el nivel, según la versión)
    const p = ordenes(d, 41, 0x400a, _, GRITO, 0x400a, 0).filter(o => valida(u16(d, o + 4))), c = ordenes(d, COMBATE, 0x400a);
    if (c.length !== 1 || p.length !== (forma === 'l' ? 2 : 1)) return null;
    const sp = [p[forma === 'l' && soul ? 1 : 0] + 4];
    if (forma === 'l') return nivelBueno(u16(d, c[0] + 4)) && !d[c[0] + 6] ? { sp, nv: [c[0] + 4] } : null;
    const n = ordenes(d, 41, 0x8004).filter(o => o > p[0] && o < c[0] && nivelBueno(u16(d, o + 4)));
    return n.length === 2 && u16(d, c[0] + 4) === 0x8004 ? { sp, nv: [n[soul ? 1 : 0] + 4] } : null;
  }
  const c = ordenes(d, COMBATE).filter(o => valida(u16(d, o + 2)) && nivelBueno(u16(d, o + 4)) && d[o + 6] <= 1 && d[o + 7] === 31 && d[o + 8] === 0);
  return c.length === forma ? { sp: c.map(o => o + 2), nv: c.map(o => o + 4) } : null;
}
/** Todos los guiones de un combate fijo: { sp: [[guion, posición]…], nv, s, n } */
function fijo(scr, x, soul) {
  const sp = [], nv = [];
  for (const [g, f] of Object.entries(x.g)) { const c = combates(scr[g], f, soul); if (!c) return null; sp.push(...c.sp.map(o => [+g, o])); nv.push(...c.nv.map(o => [+g, o])); }
  const s = u16(scr[sp[0][0]], sp[0][1]), n = u16(scr[nv[0][0]], nv[0][1]);
  return { sp, nv, s, n };
}
const prestamo = (d, k) => { const h = ordenes(d, 362).filter(o => d[o + 2] === k && nivelBueno(d[o + 3])); return h.length === 1 ? h[0] + 3 : -1; };

// Save_CreateRoamerByID: «switch (idx)» con especie (r6) y nivel (r5)
const SOLTAR = hex('0328 16d8 0018 7844 c088 0004 0014 8744 0600 0c00 1200 1a00 .... .... 0de0 .... .... 0ae0 .... .... .... 06e0 .... .... 03e0');
const SOLTAR_NUEVO = hex('0328 16d8 8000 02a1 0918 0e88 4d88 14e0'); // cmp r0,#3; bhi; tabla[r0] → r6, r5; b
// SpeciesToRoamerIdx: comparaciones una a una → la misma tabla
const NUMERO = hex('08b5 5f21 8900 8842 08dc 11da f428 11dc f328 0fdb 06d0 f428 06d0 0be0 491c 8842 04d0 07e0 0020 08bd 0120 08bd 0320 08bd 0220 08bd');
const NUMERO_NUEVO = hex('054b 0021 8a00 9a5a 8242 02d0 491c 0429 f8d3 081c 7047 c046');
// MonIsInGameTradePokeInternal: al devolver el Spearow mira si es un Spearow o un Fearow, y con el Shuckle, que sea esa especie. Ya se
// comprueban después el ejemplar, el entrenador y el mote: se salta para que valga cualquiera, también si ha evolucionado
const DEVOLVER = hex('072e 06d1 1529 0ad0 1629 08d0 02b0 0020 f8bd 2868 8142 02d0 02b0 0020 f8bd'), DEVOLVER_NUEVO = [0x0d, 0xe0, ...DEVOLVER.slice(2)];
// Entrada al combate según el terreno: en doce no pone ningún valor (allí solo hay legendarios y entrenadores con entrada propia)
const ENTRADA = hex('1828 23d8 0018 7844 c088 0004 0014 8744 3000 3000 3000 3000 3000 3800 3000 3400 3000 3000 3000 3000 .... .... .... .... .... .... .... .... .... .... .... .... 3000 0024 02e0');

function errantes(a9) {
  let o = una(a9.d, SOLTAR_NUEVO);
  if (o >= 0 && o % 4 === 0) { const l = [0, 1, 2, 3].map(k => ({ s: u16(a9.d, o + 16 + k * 4), n: u16(a9.d, o + 18 + k * 4) })); return l.every(x => valida(x.s) && nivelBueno(x.n)) ? { o, nuevo: true, l } : null; }
  o = una(a9.d, SOLTAR); if (o < 0 || (a9.ram + o) % 4) return null;
  const d = a9.d, lit = q => u32(d, ((q + a9.ram + 4) & ~3) + d[q] * 4 - a9.ram);
  // Raikou y Entei: «movs r6, #especie; movs r5, #nivel». Latias, «movs r6, #95; lsls r6, r6, #2». Latios, de una constante
  const l = [{ s: d[o + 24], n: d[o + 26] }, { s: d[o + 30], n: d[o + 32] }, { s: d[o + 36] << 2, n: d[o + 40] }, { s: lit(o + 44), n: d[o + 46] }];
  return l.every(x => valida(x.s) && nivelBueno(x.n)) ? { o, nuevo: false, l } : null;
}

// Dibujos del mapa: filas «número, modelo, forma de moverse» del overlay 1. El de cada Pokémon es el 428 + su sitio en la lista del arm9
const PRIMERO = 428;
const FILAS = [428 & 255, 428 >> 8, 297 & 255, 297 >> 8, _, _, 429 & 255, 429 >> 8, 298 & 255, 298 >> 8, _, _]; // Bulbasaur e Ivysaur
const LISTA_MAPA = hex('0000 0000 0100 0200 0400 0500 0600 0700');
function dibujos(a9, ov1) {
  const o = una(ov1.d, FILAS), L = buscarTodas(a9.d, LISTA_MAPA).filter(q => u16(a9.d, q + 302) === 152 && u16(a9.d, q + 498) === 282);
  if (o < 0 || L.length !== 1) return null;
  const fila = n => { for (let k = -120; k < 700; k++) if (u16(ov1.d, o + k * 6) === n) return o + k * 6; return -1; };
  return { fila, de: s => fila(PRIMERO + u16(a9.d, L[0] + s * 2)) };
}

export function leerEncuentrosHG({ a9, scr, tratos, soul = false }, especie) {
  const out = [];
  for (const x of FIJOS) {
    if (!mio(x, soul)) continue;
    const c = fijo(scr, x, soul); if (!c) continue;
    out.push({ id: `hgss-fijo-${x.id}`, tipo: x.evento ? 'evento' : 'fijo', lugar: x.lugar, especie: especie(c.s), nivel: c.n, ...(x.leg ? { legendario: true } : {}) });
  }
  const E = errantes(a9);
  if (E) for (const x of ERRANTES) if (mio(x, soul)) out.push({ id: `hgss-errante-${x.id}`, tipo: 'errante', lugar: x.lugar, especie: especie(E.l[x.k].s), nivel: E.l[x.k].n, legendario: true, nivel_propio: true });
  if (tratos?.length === N_TRATOS && tratos.every(d => d.length === LARGO_TRATO && valida(u32(d, 0)) && valida(u32(d, PIDE)))) {
    for (const x of PRESTADOS) { const o = prestamo(scr[x.g], x.k); if (o >= 0) out.push({ id: `hgss-prestado-${x.id}`, tipo: 'prestado', lugar: x.lugar, especie: especie(u32(tratos[x.k], 0)), nivel: scr[x.g][o] }); }
    for (const x of TRATOS) out.push({ id: `hgss-trato-${x.id}`, tipo: 'intercambio', lugar: x.lugar, especie: especie(u32(tratos[x.k], 0)), ...(x.pide === false ? {} : { pide: especie(u32(tratos[x.k], PIDE)) }) });
  }
  return out;
}
export const N_ENCUENTROS_HG = 15 + 3 + 2 + 10; // los de una versión

export const especiesErrantesHG = (a9, soul) => { const E = errantes(a9); return E ? ERRANTES.filter(x => mio(x, soul)).map(x => E.l[x.k].s) : []; };

/** El juego reconoce a los errantes por la especie: con el parche, por ejemplar. C: codigoNDS */
export function distinguirErrantesHG(C) {
  const viejo = CUAL.slice(), nuevo = CUAL_NUEVO.slice(); viejo[50] = 4; nuevo[16] = 3;
  const ov = C.overlay(OV_SALVAJES); if (una(ov.d, nuevo) >= 0) return false;
  const o = una(ov.d, viejo); if (o < 0) throw new Error('no se encuentra el código de los errantes');
  const q = ov.ram + o, en = k => destinoBL(ov.d, o + k, q + k), activo = en(0x0c), cual = en(0x18), dato = en(0x20);
  const llama = buscarTodas(ov.d, hex('381c 0521 0022 .... .... 041c 301c 211c .... ....')).filter(x => destinoBL(ov.d, x + 16, ov.ram + x + 16) === q);
  if (llama.length !== 1) throw new Error('no se encuentra el código de los errantes');
  const valor = destinoBL(ov.d, llama[0] + 6, ov.ram + llama[0] + 6), pon = (k, a) => blThumb(q + k, a).forEach((v, i) => { nuevo[k + i] = v; });
  pon(0x0a, valor); pon(0x16, activo); pon(0x22, cual); pon(0x2a, dato);
  C.poner(OV_SALVAJES, q, nuevo);
  return true;
}

/** textos: { banco, poner, ancho } */
export function escribirEncuentrosHG({ C, scr, tratos, textos, nEspecies = 237, soul = false }, base, editado, { ixEsp, hembra = () => false }) {
  const cambios = [], noAplicados = [], tocado = { guiones: false, tratos: false };
  const bE = new Map((base ?? []).map(x => [x.id, x]));
  const cambia = (editado ?? []).filter(x => { const b = bE.get(x.id); return b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide); });
  const num = id => { const s = ixEsp(id); if (!valida(s)) throw new Error(`«${id}» no existe en este juego`); return s; };
  const nivel = x => { if (!(Number.isInteger(x.nivel) && nivelBueno(x.nivel))) throw new Error('el nivel debe estar entre 1 y 100'); return x.nivel; };
  const limpio = c => (c.at(-1) === 0xffff ? c.slice(0, -1) : c), nombres = abrirTextos4(textos.banco(nEspecies)).l, nom = s => limpio(nombres[s]);
  const frases = (bancos, f) => { for (const k of bancos ?? []) { const t = abrirTextos4(textos.banco(k)); t.l = f(t.l, k); textos.poner(k, cerrarTextos4(t)); } };
  const enTodos = (gs, v, s) => { for (const g of gs) for (const o of gritos(scr[g], v)) w16(scr[g], o, s); };
  const a9 = () => ({ d: C.arm9(), ram: C.base9 });
  const dibujo = (n, s, orig, especieOrig) => { // orig: la fila de siempre, si no era el dibujo de un Pokémon que te sigue
    const ov = C.overlay(OV_CAMPO), D = dibujos(a9(), ov), p = D?.fila(n) ?? -1, q = D?.de(s) ?? -1;
    if (p < 0 || q < 0) throw new Error('no se encuentra su dibujo del mapa');
    const [m, f] = orig && s === especieOrig ? orig : [u16(ov.d, q + 2), u16(ov.d, q + 4)];
    C.poner(OV_CAMPO, ov.ram + p + 2, [m & 255, m >> 8, f & 255, f >> 8]);
  };

  // ---- Combates fijos
  for (const x of cambia.filter(y => y.id.startsWith('hgss-fijo-'))) try {
    const F = FIJOS.find(y => `hgss-fijo-${y.id}` === x.id && mio(y, soul)), c = F && fijo(scr, F, soul);
    if (!c) throw new Error('no se encuentra en la ROM');
    const s = num(x.especie), n = nivel(x);
    if (s !== c.s) {
      const E = una(C.overlay(OV_CAMPO).d, ENTRADA); if (E < 0) throw new Error('no se encuentra el código de la entrada al combate');
      const t = E + 16 + 24, ov = C.overlay(OV_CAMPO);
      if (u16(ov.d, t) !== 0x30) C.poner(OV_CAMPO, ov.ram + t, Array.from({ length: 12 }, () => [0x30, 0]).flat());
      if (F.dib) dibujo(F.dib[0], s, F.dib.length > 1 ? F.dib.slice(1) : null, ixEsp(F.id));
      enTodos([...Object.keys(F.g).map(Number), ...(F.gritos ?? [])], c.s, s);
      frases(F.t, (l, k) => {
        let r = cambiarNombre4(l, [[nom(c.s), nom(s)]], textos.ancho);
        for (const [b, i] of F.voz ?? []) if (b === k) r = r.map((y, j) => { // «HO-OH: ¡Hooo-ooh!» → «¡MEW te mira fijamente!», con el mismo final
          if (j !== i) return y;
          const fin = y.findLastIndex(v => v === 0x1ab); return [...codificar4('¡'), ...nom(s), ...codificar4(' te mira fijamente!'), ...(fin >= 0 ? y.slice(fin + 1) : [0xffff])];
        });
        if (F.rojo) r = cambiarNombre4(r, [[codificar4('rojo'), codificar4('raro')]], textos.ancho); // variocolor, pero de otro color
        return r;
      });
    }
    for (const [g, o] of c.sp) w16(scr[g], o, s);
    for (const [g, o] of c.nv) w16(scr[g], o, n);
    tocado.guiones = true; cambios.push(`Combate fijo (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Combate fijo (${x.lugar}): ${e.message}.`); }

  // ---- Errantes
  const err = cambia.filter(y => y.tipo === 'errante');
  if (err.length) try {
    const E = errantes(a9()); if (!E) throw new Error('no se encuentran en la ROM');
    const l = E.l.map(y => ({ ...y })), de = x => ERRANTES.find(z => `hgss-errante-${z.id}` === x.id);
    for (const x of err) l[de(x).k] = { s: num(x.especie), n: nivel(x) };
    const usados = ERRANTES.filter(y => mio(y, soul)).map(y => l[y.k].s);
    if (new Set(usados).size < usados.length) throw new Error('dos errantes no pueden ser el mismo Pokémon, porque el juego los distingue por la especie');
    const dir = C.base9 + E.o;
    if (!E.nuevo) {
      const o = una(C.arm9(), NUMERO); if (o < 0 || (C.base9 + o) % 4) throw new Error('no se encuentra el código que los distingue');
      const t = dir + 16;
      C.poner(null, C.base9 + o, [...NUMERO_NUEVO, t & 255, (t >> 8) & 255, (t >> 16) & 255, t >>> 24]);
      C.poner(null, dir, SOLTAR_NUEVO);
    }
    // el que no sale en esta versión no puede confundirse con uno de los otros: se queda con el suyo o, si ya está cogido, con otro cualquiera
    const libre = l.findIndex((_x, k) => !mio(ERRANTES[k], soul)); if (libre >= 0 && usados.includes(l[libre].s)) l[libre] = { ...l[libre], s: [380, 381, 243, 244].find(v => !usados.includes(v)) };
    C.poner(null, dir + 16, l.flatMap(y => [y.s & 255, y.s >> 8, y.n, 0]));
    distinguirErrantesHG(C);
    for (const x of err) {
      const y = de(x), s = l[y.k].s, v = E.l[y.k].s;
      if (s !== v) {
        enTodos(y.gritos, v, s);
        if (y.retrato) { const d = scr[y.retrato]; for (const o of ordenes(d, RETRATO, v).filter(q => u16(d, q + 4) <= 1)) { w16(d, o + 2, s); w16(d, o + 4, hembra(x.especie) ? 1 : 0); } }
        if (y.dib) dibujo(y.dib, s);
        frases(y.t, li => cambiarNombre4(li, [[nom(v), nom(s)]], textos.ancho));
        tocado.guiones = true;
      }
      cambios.push(`Errante (${x.lugar}): cambiado`);
    }
  } catch (e) { noAplicados.push(`Errantes: ${e.message}.`); }

  // ---- Prestados
  const mote = (k, s) => { const t = abrirTextos4(textos.banco(MOTES)), v = limpio(t.l[k]); t.l[k] = [...nom(s), 0xffff]; textos.poner(MOTES, cerrarTextos4(t)); return v; };
  for (const x of cambia.filter(y => y.tipo === 'prestado')) try {
    const P = PRESTADOS.find(y => `hgss-prestado-${y.id}` === x.id), o = prestamo(scr[P.g], P.k), d = tratos[P.k];
    if (o < 0) throw new Error('no se encuentra en la ROM');
    const s = num(x.especie), n = nivel(x), v = u32(d, 0);
    if (s !== v) {
      const A = C.arm9(), q = una(A, DEVOLVER);
      if (q >= 0) C.poner(null, C.base9 + q, DEVOLVER_NUEVO); else if (una(A, DEVOLVER_NUEVO) < 0) throw new Error('no se encuentra el código que lo reconoce al devolverlo');
      w16(d, 0, s); w16(d, PIDE, s); tocado.tratos = true;
      const m = mote(P.k, s); frases(P.t, l => cambiarNombre4(l, [[nom(v), nom(s)], [m, nom(s)]], textos.ancho));
    }
    scr[P.g][o] = n; tocado.guiones = true; cambios.push(`Pokémon prestado (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Pokémon prestado (${x.lugar}): ${e.message}.`); }

  // ---- Intercambios
  for (const x of cambia.filter(y => y.tipo === 'intercambio')) try {
    const T = TRATOS.find(y => `hgss-trato-${y.id}` === x.id), d = tratos[T.k], da = num(x.especie), da0 = u32(d, 0), pide0 = u32(d, PIDE), pide = T.pide === false ? pide0 : num(x.pide);
    if (T.pide !== false && da === pide && !T.orden) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
    if (T.sexo && pide !== pide0) { // pedían una hembra: ahora vale cualquiera
      const g = scr[T.sexo], o = ordenes(g, 239, 0x8004, 0x8006, 17, 0x8006, _, 28); if (o.length !== 1) throw new Error('no se encuentra dónde mira si es hembra');
      w16(g, o[0] + 10, 99); tocado.guiones = true;
    }
    w16(d, 0, da); w16(d, PIDE, pide); tocado.tratos = true;
    if (da !== da0) mote(T.k, da);
    frases(T.t, l => {
      if (T.orden && da0 === pide0) return l.map((c, i) => { // piden y dan lo mismo (Pikachu): cada mención, por su orden en la frase
        if (!T.orden[i]) return c;
        const n0 = nom(da0), marca = [0xd000, 0xd001]; let k = 0; const r = [];
        for (let j = 0; j < c.length;) if (n0.every((v, q) => c[j + q] === v)) { r.push(marca[T.orden[i][Math.min(k++, T.orden[i].length - 1)] === 'p' ? 0 : 1]); j += n0.length; } else r.push(c[j++]);
        return cambiarNombre4([r], [[[marca[0]], nom(pide)], [[marca[1]], nom(da)]], textos.ancho)[0];
      });
      const r = cambiarNombre4(l, [[nom(da0), nom(da)], ...(T.pide === false ? [] : [[nom(pide0), nom(pide)]])], textos.ancho);
      return T.sexo && pide !== pide0 ? r.map(c => c.filter(v => v !== 0x1bc && v !== 0xef)) : r; // sin «♀»
    });
    cambios.push(`Intercambio (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Intercambio (${x.lugar}): ${e.message}.`); }
  return { cambios, noAplicados, tocado };
}
