// v1.98: combates fijos e intercambios de Negro 2 y Blanco 2 (los de Negro y Blanco, en encuentros5.js). No tienen Pokémon errantes.
// - Los guiones son los mismos en las dos versiones: llevan los dos Pokémon cuando cambia con la versión, y cada uno se cambia por separado.
// - Cada combate se busca por su orden en el guion, nunca por la especie. Órdenes: 0x174 (especie, nivel, extras) y 0x297 (con forma).
// - Extras del combate: 2, variocolor; 8, habilidad oculta; 0x20 y 0x40, macho o hembra (Jellicent). Se quitan si el nuevo no los admite.
// - Dibujo del mapa: el juego trae los 493 primeros y bastantes de Teselia; para los demás se hace uno con el icono (dibujante5).
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { ordenes5, B2W2 } from './guiones5.js';
import { dibujante5, frases5, DE_FRENTE } from './encuentros5.js';
import { plano5 } from './textos5.js';

export const RUTA_TRATOS5B = 'a/1/6/3', RUTA_DIBUJOS5B = 'a/0/4/7', RUTA_MODELOS5B = 'a/0/4/8', ICONO5B = 8; // en a/0/0/7, el primer icono
export const HUECO_ZORUA = 26; // el del regalo de N
const GRITO = 0xab, COMBATE = 0x174, CON_FORMA = 0x297, PONER = 0x28, SUMAR = 0x13, LLEVAS = 0x114, PERSONA = 0x69, VAR_DIBUJO = 0x4020;
const ESP = 90, MOTES = 37, MAX = 649, N_TRATOS = 31, LARGO_TRATO = 108, HAXORUS = 612;
const valida = v => v >= 1 && v <= MAX, nivelBueno = n => n >= 1 && n <= 100;

/** g: guiones; b: [cuáles de sus combates, cuántos hay]; c: igual con los gritos; otros: más sitios con su número [guion, orden, cuál, cuántos].
 *  dif: el segundo combate es el mismo Pokémon más fuerte, con tantos niveles de más. m: [mapa, personaje]; v: [guion, cuáles, cuántos] si el
 *  dibujo sale de una variable; p: igual si lo pone una orden. suyo: [especie, dibujo] del original; ruge: allí se mueve, y solo los
 *  dragones tienen ese movimiento. t: [banco, frases con su nombre]; voz: [banco,
 *  frase]. solo: 0 Negro 2, 1 Blanco 2; h: hueco si hay que hacerle un dibujo */
const TRIO = [[543, [5]], [558, [3, 6]], [656, [3]]];
const FIJOS = [
  { id: 'mandibuzz', h: 0, solo: 0, lugar: 'Ruta 4, los jueves', g: [652], b: [[0], 1], c: [[0], 1], extra: [0], m: [[326, 25]], suyo: [630, 348], t: [[525, [12]]], voz: [[525, 11]] },
  { id: 'braviary', h: 0, solo: 1, lugar: 'Ruta 4, los lunes', g: [1102], b: [[0], 1], c: [[0], 1], extra: [0], m: [[551, 12]], suyo: [628, 4712], t: [[540, [12]]], voz: [[540, 11]] },
  { id: 'volcarona', h: 1, lugar: 'fondo del Castillo Ancestral (después de la Liga, 30 niveles más)', g: [364], b: [[0, 1], 2], c: [[0], 1], dif: 30, m: [[182, 0]], suyo: [637, 124], t: [[240, [1]]], voz: [[240, 0]] },
  { id: 'jellicent-n', h: 2, solo: 0, lugar: 'Bahía Arenisca, los lunes', g: [480], b: [[0], 2], c: [[0], 2], extra: [0], sexo: [1, 0x20], v: [480, [0], 2], suyo: [593, 323], t: [[305, [1]], [641, [17]]], voz: [[305, 0]] },
  { id: 'jellicent-b', h: 2, solo: 1, lugar: 'Bahía Arenisca, los jueves', g: [480], b: [[1], 2], c: [[1], 2], extra: [2], sexo: [3, 0x40], v: [480, [1], 2], suyo: [593, 324], t: [[305, [3]], [641, [17]]], voz: [[305, 2]] },
  { id: 'crustle', h: 3, lugar: 'Gruta Marina', g: [1030], b: [[0], 1], c: [[3], 4], m: [[515, 9]], suyo: [558, 326], t: [[399, [11]], [353, [48]]] },
  { id: 'foongus', lugar: 'falsas Poké Balls de las Rutas 6 y 7 (nivel 29 y 36)', g: [1273], b: [[0], 2], c: [[], 0], nv: 29 },
  { id: 'amoonguss', lugar: 'falsas Poké Balls de las Rutas 11, 22 y 23 (nivel 43, 47 y 56)', g: [1273], b: [[1], 2], c: [[], 0], nv: 43 },
  { id: 'haxorus', h: 4, lugar: 'Reserva Natural (siempre variocolor)', g: [1168], orden: CON_FORMA, b: [[0], 1], c: [[0], 1], m: [[584, 1]], suyo: [HAXORUS, 344], t: [[403, [1]]], voz: [[403, 0]] },
  { id: 'cobalion', h: 5, leg: true, lugar: 'Ruta 13 (después de la Liga, 20 niveles más)', g: [740], b: [[0, 1], 2], c: [[0, 1], 2], dif: 20, m: [[370, 21]], p: [662, [0], 1], suyo: [638, 115], suyoP: 369, otros: [[662, GRITO, 0, 2], [662, GRITO, 1, 2]], t: [[582, [1]], [543, [3, 4, 10]], [547, [0, 1]], ...TRIO], voz: [[582, 0], [543, 1]] },
  { id: 'terrakion', h: 6, leg: true, lugar: 'Ruta 22 (después de la Liga, 20 niveles más)', g: [948], b: [[0, 1], 2], c: [[0], 1], dif: 20, m: [[474, 6]], suyo: [639, 116], t: [[605, [1, 2, 3]], ...TRIO], voz: [[605, 0]] },
  { id: 'virizion', h: 7, leg: true, lugar: 'Ruta 11 (después de la Liga, 20 niveles más)', g: [730], b: [[0, 1], 2], c: [[0, 1], 2], dif: 20, m: [[365, 0]], suyo: [640, 117], t: [[577, [1]], [214, [2]], ...TRIO], voz: [[577, 0]] },
  { id: 'zekrom', h: 8, solo: 0, leg: true, lugar: 'Torre Duodraco, con el Orbe Oscuro', g: [426], b: [[0], 2], c: [[0], 2], v: [426, [0, 2], 4], ruge: true, suyo: [644, 365], t: [[272, [4, 10, 11, 12]]], voz: [[272, 3]] },
  { id: 'reshiram', h: 8, solo: 1, leg: true, lugar: 'Torre Duodraco, con el Orbe Claro', g: [426], b: [[1], 2], c: [[1], 2], v: [426, [1, 3], 4], ruge: true, suyo: [643, 364], t: [[272, [9, 13, 14, 15]]], voz: [[272, 8]] },
  { id: 'kyurem', h: 9, leg: true, lugar: 'Boquete Gigante, después de la Liga', g: [1208], b: [[0], 1], c: [[11], 12], m: [[604, 8]], suyo: [646, 121], t: [[294, [62]], [479, [13]]], voz: [[294, 61]] },
  { id: 'latios', h: 10, solo: 0, leg: true, lugar: 'Solar de los Sueños, después de la Liga', g: [304], b: [[0], 2], c: [[0, 2, 4, 6, 8, 10, 12, 14, 16], 18], v: [304, [0], 2], t: [[210, [2]], [15, [2]]], voz: [[210, 0], [210, 1]] },
  { id: 'latias', h: 10, solo: 1, leg: true, lugar: 'Solar de los Sueños, después de la Liga', g: [304], b: [[1], 2], c: [[1, 3, 5, 7, 9, 11, 13, 15, 17], 18], v: [304, [1], 2], t: [[210, [5]], [15, [3]]], voz: [[210, 3], [210, 4]] },
  { id: 'uxie', h: 11, leg: true, lugar: 'Ciudad Esmalte, delante del museo, después de verlo en la Cueva Psique', g: [32], b: [[0], 1], c: [[0, 1], 2], otros: [[1034, GRITO, 0, 3]], m: [[16, 0], [517, 2]], t: [[22, [2]], [401, [4, 9, 12]], [173, [50]]], voz: [[22, 1], [401, 3]] },
  { id: 'mesprit', h: 12, leg: true, lugar: 'Torre de los Cielos, después de verlo en la Cueva Psique', g: [684], b: [[0], 1], c: [[0, 1], 2], otros: [[1034, GRITO, 1, 3]], m: [[342, 0], [517, 3]], t: [[554, [2]], [401, [6, 10, 12]], [173, [50]]], voz: [[554, 1], [401, 5]] },
  { id: 'azelf', h: 13, leg: true, lugar: 'Ruta 23, después de verlo en la Cueva Psique', g: [950], b: [[0], 1], c: [[0, 1], 2], otros: [[1034, GRITO, 2, 3]], m: [[475, 16], [517, 1]], t: [[606, [2]], [401, [8, 11, 12]], [173, [50]]], voz: [[606, 1], [401, 7]] },
  { id: 'heatran', h: 14, leg: true, lugar: 'Montaña Reversia, con la Piedra Magma', g: [1068, 1080], b: [[0], 1], c: [[0, 1], 2], m: [[534, 0], [540, 0]], suyo: [485, 349],
    t: [321, 327].map(b => [b, [14, 15, 17]]).concat([322, 328].map(b => [b, [0, 1, 4]]), [324, 330].map(b => [b, [1, 2, 4]])), voz: [[322, 3], [328, 3]] },
  { id: 'cresselia', h: 15, leg: true, lugar: 'Puente Progreso, con la Pluma Lunar', g: [526], b: [[0], 1], c: [[0, 1], 2], m: [[263, 2]], suyo: [488, 347], t: [[430, [2]], [332, [0]], [334, [0]]], voz: [[430, 1]] },
  { id: 'regirock', h: 16, leg: true, lugar: 'Sala Pico Roca (Ruinas Subterráneas)', g: [1222], b: [[0], 1], c: [[0], 1], otros: [[1018, LLEVAS, 1, 3]], m: [[611, 0]], suyo: [377, 350], t: [[384, [2]]], voz: [[384, 1]] },
  { id: 'regice', h: 17, leg: true, lugar: 'Sala Iceberg (Ruinas Subterráneas, con la Clave Iceberg)', g: [1224], b: [[0], 1], c: [[0], 1], otros: [[1018, LLEVAS, 0, 3]], m: [[612, 0]], suyo: [378, 351], t: [[385, [2]]], voz: [[385, 1]] },
  { id: 'registeel', h: 18, leg: true, lugar: 'Sala Hierro (Ruinas Subterráneas, con la Clave Hierro)', g: [1226], b: [[0], 1], c: [[0], 1], otros: [[1018, LLEVAS, 2, 3]], m: [[613, 0]], suyo: [379, 352], t: [[386, [2]]], voz: [[386, 1]] },
  { id: 'regigigas', h: 19, leg: true, lugar: 'Monte Tuerca, llevando a los de las tres salas de las Ruinas Subterráneas', g: [1018], b: [[0], 1], c: [[0], 1], m: [[509, 3]], suyo: [486, 356], t: [[262, [3]]], voz: [[262, 2]] },
];
const mio = (x, v) => x.solo == null || x.solo === v;
// k: registro de cada versión (null: no está); g: guiones, para comprobar que lo usan; da y pide: frases con el nombre de cada uno; mote: el original
const TRATOS = [
  { id: 'ruta4', lugar: 'Ruta 4', k: [24, 25], g: [1040, 1056], da: [[[529, [2, 4]]], [[537, [2, 4]]]], pide: [[[529, [2, 4, 5]]], [[537, [2, 4, 5]]]], mote: [[548, 'Pettulip'], [546, 'Cotona']] },
  { id: 'ruta7', lugar: 'Ruta 7', k: [26, 26], g: [686, 686], da: [[555, [0, 2]]], pide: [[555, [0, 3]]], mote: [526, 'Gigalith'] },
  { id: 'marga', lugar: 'Ciudad Marga', k: [27, 27], g: [934, 934], da: [[193, [0, 2]]], pide: [[193, [0, 2, 3]]], mote: [465, 'Tangles'] },
  { id: 'ruta15', lugar: 'Ruta 15', k: [28, 28], g: [764, 764], da: [[594, [0, 2, 5]]], pide: [[594, [0, 2, 3, 5]]], mote: [479, 'Bucky'] },
  { id: 'terracota', lugar: 'Pueblo Terracota', k: [29, 29], g: [798, 798], da: [[628, [4, 6]]], pide: [[628, [4, 6, 8, 10]]], mote: [424, 'Ambidexter'], solo: [[628, [6]], 'conoce el movimiento Maquinación', 'es de lo mejorcito'] },
  { id: 'terracota-2', lugar: 'Pueblo Terracota, después del primero', k: [30, 30], g: [798, 798], da: [[628, [12, 14]]], pide: [[628, [12, 14, 16, 18]]], mote: [65, 'Beardy'], solo: [[628, [14]], 'sabe usar Psico-corte', 'es de lo mejorcito'] },
];
const CAMBIAR = 0x1b4, DA = 4, FORMA = 8, HAB = 40, SEXO = 48, PIDE = 92, PIDE_SEXO = 96, MOTE = 100, OCULTA = 2, CUALQUIERA = 255;
// Corina lucha después con el que le has dado: el juego guarda su mote y su nivel, pero la especie la tiene escrita en el código (546, 548, 530 y 450).
const RETO = [0x03, 0x29, 0x12, 0xd8, 0x48, 0x18, 0x78, 0x44, 0xc0, 0x88, 0x00, 0x04, 0x00, 0x14, 0x87, 0x44], AMIGA = { terracota: 0x34, 'terracota-2': 0x38 };
const NORIA = Array.from({ length: 24 }, (_, k) => ({ id: `noria-${k}`, k, lugar: `noria de Ciudad Mayólica (${k < 12 ? 'Julián' : 'Belinda'}, n.º ${k % 12 + 1})` }));

const lector = (scr, memo = new Map()) => g => { if (!memo.has(g)) memo.set(g, ordenes5(scr[g], B2W2, g) ?? []); return memo.get(g); };
/** Dónde están los datos de las órdenes c del guion g que llevan un Pokémon escrito; null si no son las que se esperan */
const escritos = (scr, L, g, c, n) => { const l = L(g).filter(x => x.c === c && valida(u16(scr[g], x.a))).map(x => x.a); return l.length === n ? l : null; };
const enDibujo = (scr, L, [g, l, n]) => { const o = L(g).filter(x => x.c === PONER && u16(scr[g], x.a) === VAR_DIBUJO).map(x => x.a + 2); return o.length === n ? l.map(k => [g, o[k]]) : null; };
const enPersona = (scr, L, [g, l, n]) => { const o = L(g).filter(x => x.c === PERSONA).map(x => x.a + 8); return o.length === n ? l.map(k => [g, o[k]]) : null; };

/** { sp y nv: [[guion, posición]…], s, n, ext, dib } o null si algo no está como se espera */
function fijo(scr, L, x) {
  const sp = [], nv = [], mas = [];
  for (const g of x.g) {
    const b = escritos(scr, L, g, x.orden ?? COMBATE, x.b[1]), c = escritos(scr, L, g, GRITO, x.c[1]); if (!b || !c) return null;
    sp.push(...x.b[0].map(k => [g, b[k]]), ...x.c[0].map(k => [g, c[k]])); (x.dif ? [x.b[0][0]] : x.b[0]).forEach(k => nv.push([g, b[k] + 2])); if (x.dif) mas.push([g, b[x.b[0][1]] + 2]);
  }
  for (const [g, c, k, n] of x.otros ?? []) { const l = escritos(scr, L, g, c, n); if (!l) return null; sp.push([g, l[k]]); }
  const val = ([g, o]) => u16(scr[g], o), s = val(sp[0]), v = val(nv[0]); if (sp.some(p => val(p) !== s) || nv.some(p => val(p) !== v)) return null;
  const n = v >= 0x4000 && x.nv ? x.nv : v; if (!nivelBueno(n) || mas.some(p => val(p) !== Math.min(100, n + x.dif))) return null;
  const e = x.extra || x.sexo ? L(x.g[0]).filter(y => y.c === SUMAR).map(y => y.a + 2) : [], dib = [...(x.v ? enDibujo(scr, L, x.v) ?? [null] : [])], per = x.p ? enPersona(scr, L, x.p) ?? [null] : [];
  if (dib.includes(null) || per.includes(null) || [...(x.extra ?? []), ...(x.sexo ? [x.sexo[0]] : [])].some(k => e[k] == null)) return null;
  return { sp, nv, mas, s, n, e, dib, per };
}
const gira = (L, x) => x.g.some(g => L(g).some(o => o.c === 0x74)) || !!x.p || (x.otros ?? []).some(([, c]) => c === GRITO); // 0x74: se vuelve hacia el jugador
const tratosBien = t => t?.length === N_TRATOS && t.every(d => d.length === LARGO_TRATO && valida(u32(d, DA)) && valida(u32(d, PIDE)));
const usado = (scr, L, T, lado) => L(T.g[lado]).some(x => x.c === CAMBIAR && u16(scr[T.g[lado]], x.a) === T.k[lado]);

const deVersion = lado => FIJOS.filter(x => mio(x, lado));
export const nEncuentros5B = blanco => deVersion(blanco ? 1 : 0).length + TRATOS.length + NORIA.length;
const idFijo = x => `b2-fijo-${x.id.replace(/^jellicent-.$/, 'jellicent')}`;
export function leerEncuentros5B({ scr, tratos, blanco = false }, especie) {
  const out = [], L = lector(scr), lado = blanco ? 1 : 0;
  for (const x of deVersion(lado)) { const c = fijo(scr, L, x); if (c) out.push({ id: idFijo(x), tipo: 'fijo', lugar: x.lugar, especie: especie(c.s), nivel: c.n, ...(x.leg ? { legendario: true } : {}) }); }
  if (!tratosBien(tratos)) return out;
  for (const T of TRATOS) if (usado(scr, L, T, lado)) { const d = tratos[T.k[lado]]; out.push({ id: `b2-trato-${T.id}`, tipo: 'intercambio', lugar: T.lugar, especie: especie(u32(d, DA)), pide: especie(u32(d, PIDE)) }); }
  for (const x of NORIA) out.push({ id: `b2-trato-${x.id}`, tipo: 'intercambio', lugar: x.lugar, especie: especie(u32(tratos[x.k], DA)) }); // aceptan cualquiera
  return out;
}

// ---- Dibujos del mapa de los de Teselia que trae el juego (los números, mirando los dibujos uno a uno; los dudosos se han dejado fuera)
export const PROPIOS5B = { 494: 125, 504: 128, 507: 4663, 510: 4664, 511: 4665, 513: 4666, 515: 4667, 517: 126, 518: 127, 519: 4668, 523: 4669, 527: 4671, 529: 4672, 531: 4673, 533: 4674, 535: 4675, 538: 4676, 539: 4677,
  542: 4678, 545: 4679, 546: 4680, 548: 129, 550: 4682, 553: 4684, 556: 4685, 558: 4686, 559: 4687, 561: 4688, 564: 4689, 569: 4690, 570: 195, 571: 196, 572: 130, 573: 376, 575: 4692, 580: 4694, 587: 4696, 588: 4697, 593: 323,
  594: 4698, 596: 4699, 600: 4700, 605: 4701, 607: 4702, 610: 4703, 613: 4704, 616: 4705, 618: 4706, 619: 4707, 621: 4708, 622: 4709, 624: 4710, 626: 4711, 628: 4712, 630: 4713, 631: 4714, 632: 4715, 638: 115, 639: 116, 640: 117,
  647: 122, 648: 123 };
export const DE_FRENTE5B = { ...DE_FRENTE, 643: 364, 644: 365 }; // los dragones de la Torre Duodraco también rugen: los de Negro y Blanco se verían como una raya

/** Como escribirEncuentros5. oculta(id): si tiene habilidad oculta */
export function escribirEncuentros5B({ C, scr, tratos, textos, dibujos, eventos, blanco = false }, base, editado, { ixEsp, sexo = () => null, dosHab = () => true, oculta = () => true }) {
  const cambios = [], noAplicados = [], tocado = { guiones: false, tratos: false, eventos: false, dibujos: false };
  const bE = new Map((base ?? []).map(x => [x.id, x])), cambia = (editado ?? []).filter(x => { const b = bE.get(x.id); return b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide); });
  if (!cambia.length) return { cambios, noAplicados, tocado };
  const lado = blanco ? 1 : 0, L = lector(scr), noEsta = 'no se encuentra en la ROM';
  const w16 = ([g, o], v) => { scr[g][o] = v & 255; scr[g][o + 1] = v >> 8; tocado.guiones = true; }, w32 = (d, o, v) => { for (let k = 0; k < 4; k++) d[o + k] = (v >>> (8 * k)) & 255; tocado.tratos = true; };
  const num = id => { const s = ixEsp(id); if (!valida(s)) throw new Error(`«${id}» no existe en este juego`); return s; };
  const F = frases5(textos, textos.sistema(ESP).map(c => plano5(c).s)), { NOM } = F, { dibujo, personaje } = dibujante5({ C, dibujos, eventos, tocado }, PROPIOS5B, DE_FRENTE5B);

  // ---- Combates fijos
  for (const x of cambia.filter(y => y.tipo === 'fijo')) try {
    const f = deVersion(lado).find(y => idFijo(y) === x.id), c = f && fijo(scr, L, f); if (!c) throw new Error(noEsta);
    const s = num(x.especie), n = x.nivel; if (!(Number.isInteger(n) && nivelBueno(n))) throw new Error('el nivel debe estar entre 1 y 100');
    if (s !== c.s) {
      const id = f.suyo?.[0] === s ? f.suyo[1] : f.m || f.v ? dibujo(s, f.h, gira(L, f) || (f.ruge && s !== 643 && s !== 644)) : 0;
      for (const p of f.m ?? []) personaje(p, id);
      for (const p of c.dib) w16(p, id);
      for (const p of c.per) w16(p, f.suyo[0] === s ? f.suyoP : id);
      for (const p of c.sp) w16(p, s);
      for (const k of f.extra ?? []) w16([f.g[0], c.e[k]], oculta(x.especie) ? 8 : 0);
      if (f.sexo) w16([f.g[0], c.e[f.sexo[0]]], f.suyo[0] === s ? f.sexo[1] : 0);
      const nom = v => (f.id === 'haxorus' && v === HAXORUS ? 'Haxorus negro' : NOM[v]);
      F.cambia(f.t, nom(c.s), nom(s)); for (const v of f.voz ?? []) F.voces.push([...v, s]);
    }
    if (n !== bE.get(x.id).nivel) { for (const p of c.nv) w16(p, n); for (const p of c.mas) w16(p, Math.min(100, n + f.dif)); }
    cambios.push(`Combate fijo (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Combate fijo (${x.lugar}): ${e.message}.`); }

  // ---- Intercambios
  for (const x of cambia.filter(y => y.tipo === 'intercambio')) try {
    const T = TRATOS.find(y => `b2-trato-${y.id}` === x.id), N = NORIA.find(y => `b2-trato-${y.id}` === x.id); if (!tratosBien(tratos) || !(N || (T && usado(scr, L, T, lado)))) throw new Error(noEsta);
    const d = tratos[N ? N.k : T.k[lado]], da = num(x.especie), pide = T ? num(x.pide) : 0; if (da === pide) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
    const deEste = l => (Array.isArray(l?.[0]?.[0]) ? l[lado] : l), va = u32(d, DA), vp = u32(d, PIDE);
    if (da !== va) {
      w32(d, DA, da); w32(d, FORMA, 0);
      if (u32(d, SEXO) !== CUALQUIERA) { const g = sexo(x.especie); if (g != null) w32(d, SEXO, g); else if (u32(d, SEXO) > 1) w32(d, SEXO, 0); } // 0 macho, 1 hembra, 2 sin sexo
      if (N) w32(d, HAB, oculta(x.especie) ? OCULTA : 0); else if (!dosHab(x.especie)) w32(d, HAB, 0); // los de la noria la traen oculta
      if (T) F.cambia(deEste(T.da), NOM[va], NOM[da]);
      const m = T && (Array.isArray(T.mote[0]) ? T.mote[lado] : T.mote); F.motes.push([u32(d, MOTE), m?.[0] === da ? m[1] : da]);
      if (T?.solo && va === m[0]) F.cambia([T.solo[0]], T.solo[1], T.solo[2]); else if (T?.solo && da === m[0]) F.cambia([T.solo[0]], T.solo[2], T.solo[1]); // presume de un movimiento suyo
    }
    if (T && pide !== vp) {
      if (AMIGA[T.id]) { const l = buscarTodas(C.arm9(), RETO); if (l.length !== 1) throw new Error('no se encuentra el combate de Corina'); C.poner(null, C.base9 + l[0] + AMIGA[T.id], [pide & 255, pide >> 8, 0, 0]); }
      w32(d, PIDE, pide); w32(d, PIDE_SEXO, 2); F.cambia(deEste(T.pide), NOM[vp], NOM[pide]); }
    cambios.push(`Intercambio (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Intercambio (${x.lugar}): ${e.message}.`); }

  F.cerrar(MOTES);
  return { cambios, noAplicados, tocado };
}
