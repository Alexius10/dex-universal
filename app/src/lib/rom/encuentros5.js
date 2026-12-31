// v1.87: combates fijos, errante e intercambios de Negro y Blanco. Guiones, textos y mapas son los mismos en las dos versiones; solo cambian el
// errante, un intercambio y el legendario que le toca a cada una.
// - Cada combate se busca por su orden en el guion (la primera orden «combate» con un Pokémon escrito, el segundo grito…), nunca por la especie.
// - Dibujo del mapa: el juego trae el de los 493 primeros Pokémon y el de algunos de Teselia. Para los demás se hace uno con su icono, en el
//   sitio de las letras de Unown, que el juego no usa en ningún mapa.
// - Errante: el juego lo reconoce por la especie al acabar el combate; se cambia para que lo reconozca por el ejemplar.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { ordenes5 } from './guiones5.js';
import { abrirTextos5, cerrarTextos5, codificar5, ajustar5, plano5 } from './textos5.js';
import { renombrar5, reNombres5 } from './nombres5.js';

export const RUTA_TRATOS5 = 'a/1/6/5', RUTA_DIBUJOS5 = 'a/0/4/8', RUTA_MODELOS5 = 'a/0/4/9', RUTA_ICONOS5 = 'a/0/0/7', OV_CAMPO5 = 10;
const _ = null, GRITO = 0xab, COMBATE = 0x178, NOMBRE = 0x57, PONER = 0x28, VAR = 0x09, VALOR = 0x08, PERSONA = 0x69;
const ESP5 = 70, MAX = 649, N_TRATOS = 13, LARGO_TRATO = 108;
const hex = s => s.replaceAll(' ', '').match(/../g).map(x => (x === '..' ? _ : parseInt(x, 16)));
const una = (d, f) => { const h = d ? buscarTodas(d, f) : []; return h.length === 1 ? h[0] : -1; };
const valida = v => v >= 1 && v <= MAX, nivelBueno = n => n >= 1 && n <= 100;

/** g: guion; c y b: cuáles de sus gritos y combates con Pokémon escrito son los suyos. m: [mapa, personaje] que lo dibuja; gira: se vuelve hacia
 *  el jugador. t: textos con su nombre [banco, frases]; voz: la frase con el sonido que hace. solo: 0 Negro, 1 Blanco */
const FIJOS = [
  { id: 'musharna', lugar: 'Solar de los Sueños, en el sótano (los viernes, después de la Liga)', g: 306, c: [0], b: [0], m: [153, 0], t: [[161, [1]]], voz: [161, 0] },
  { id: 'darmanitan', lugar: 'las cinco estatuas de la Zona Desierto', g: 316, c: [], b: [0, 1, 2, 3, 4], t: [[166, [2, 4, 8]]] },
  { id: 'foongus', lugar: 'falsas Poké Balls de las Rutas 6 y 10 (nivel 20 y 30)', g: 897, c: [], b: [0], nv: 20 },
  { id: 'amoonguss', lugar: 'falsa Poké Ball de la Ruta 10', g: 897, c: [], b: [1], nv: 40 },
  { id: 'cobalion', lugar: 'Estancia Orientación (Cueva Loza)', g: 670, c: [0], b: [0], m: [335, 2], gira: true, t: [[363, [0, 1]], [367, [3, 4, 5, 6, 8]]], voz: [367, 0], leg: true },
  { id: 'terrakion', lugar: 'Cámara de Pruebas (Calle Victoria)', g: 458, c: [0], b: [0], m: [229, 0], gira: true, t: [[367, [5, 6, 8]]], voz: [237, 0], leg: true },
  { id: 'virizion', lugar: 'Claro Filosofía (Bosque Azulejo)', g: 312, c: [0], b: [0], m: [156, 0], gira: true, t: [[367, [5, 6, 8]]], voz: [164, 0], leg: true },
  { id: 'reshiram', lugar: 'Palacio de N, antes de luchar contra él', solo: 0, dragon: true, leg: true },
  { id: 'zekrom', lugar: 'Palacio de N, antes de luchar contra él', solo: 1, dragon: true, leg: true },
  { id: 'volcarona', lugar: 'fondo del Castillo Ancestral', g: 364, c: [0], b: [0], m: [182, 0], t: [[189, [0]]], voz: [190, 0] },
  { id: 'kyurem', lugar: 'Boquete Gigante', g: 468, c: [0], b: [0], otros: [[464, 0]], m: [234, 0], voz: [242, 0], leg: true },
  { id: 'landorus', lugar: 'Santuario Abundancia, llevando a Tornadus y a Thundurus', g: 752, c: [0, 1], b: [0], m: [376, 3], t: [[408, [0, 4, 5, 7, 9, 15]], [409, [0, 1]]], voz: [408, 14], leg: true, evento: true },
  { id: 'victini', lugar: 'Isla Libertad, con el T. Libertad de un evento', g: 474, c: [0], b: [0], m: [237, 1], gira: true, t: [[245, [0, 1, 2, 3, 5, 6, 8]]], voz: [245, 7], leg: true, evento: true },
  { id: 'zoroark', lugar: 'Bosque Perdidos, llevando a un Raikou, Entei o Suicune de evento', g: 770, c: [0], b: [0], t: [[97, [2]], [417, [4, 5, 6, 7]]], voz: [417, 3], evento: true },
];
const mio = (x, v) => x.solo == null || x.solo === v;
// El dragón de cada versión: [guion, orden, cuál] en Negro y en Blanco; la frase con su nombre es la que sale en esa versión
const DRAGON = [
  { s: [[426, GRITO, 1], [426, COMBATE, 0], [556, GRITO, 3], [556, COMBATE, 0], [556, PONER, 1]], t: [[301, [27]]] },
  { s: [[426, GRITO, 0], [426, COMBATE, 1], [556, GRITO, 2], [556, COMBATE, 1], [556, PONER, 0]], t: [[301, [26]]] },
];
// [Negro, Blanco]. k: su número en la lista de errantes; g: sus gritos en la escena de la Ruta 7; p: cuál de los dos personajes de la escena es
const ERRANTE = [{ id: 'tornadus', n: 'Tornadus', k: 1, g: [0, 2], p: 0, exige: 0, t: [[376, [6, 14, 17]], [408, [7, 9, 13]], [409, [1]]], voz: [369, 9] },
  { id: 'thundurus', n: 'Thundurus', k: 0, g: [1, 3], p: 1, exige: 1, t: [[376, [5, 13, 16]], [408, [7, 9, 13]], [409, [1]]], voz: [369, 8] }];
const LUGAR_ERRANTE = 'por Teselia, tras la tormenta de la Ruta 7', ESCENA = 674, SANTUARIO = 752;
// k: registro de cada versión; da y pide: qué órdenes «el nombre n es…» de su guion son las del que dan y las del que piden
const TRATOS = [
  { id: 'esmalte', lugar: 'Ciudad Esmalte', k: [0, 1], g: 46, da: [[1], [3]], pide: [[0], [2]] },
  { id: 'fayenza', lugar: 'Ciudad Fayenza', k: [2, 3], g: 202, da: [[0], [0]], pide: [[1, 2, 3], [1, 2, 3]] },
  { id: 'ruta7', lugar: 'Ruta 7', k: [4, 4], g: 686, da: [[0], [0]], pide: [[1], [1]] },
  { id: 'arenisca', lugar: 'Pueblo Arenisca', k: [5, 5], g: 830, da: [[0, 2, 4], [0, 2, 4]], pide: [[1, 3, 5], [1, 3, 5]] },
  { id: 'ruta15', lugar: 'Ruta 15', k: [6, 6], g: 764, da: [[0], [0]], pide: [[1], [1]] },
];
const MOTES5 = 35, MOTE = 100, DA = 4, FORMA = 8, HAB = 40, SEXO = 48, PIDE = 92, PIDE_SEXO = 96;

const lee = (scr, memo = new Map()) => g => { if (!memo.has(g)) memo.set(g, ordenes5(scr[g]) ?? []); return memo.get(g); };
const DATO = { [GRITO]: 0, [COMBATE]: 0, [NOMBRE]: 1, [PONER]: 2, [VALOR]: 0 };
/** Posiciones de las órdenes c del guion g que llevan un Pokémon escrito */
const escritos = (scr, L, g, c) => L(g).filter((x, k, l) => x.c === c && valida(u16(scr[g], x.a + DATO[c])) && (c !== PONER || u16(scr[g], x.a) === 0x8030) && (c !== VALOR || (l[k - 1]?.c === VAR && u16(scr[g], l[k - 1].a) === 0x802a))).map(x => x.a + DATO[c]); // en el santuario, 0x802a es cada Pokémon del equipo
const todosIguales = (scr, l) => l.every(([g, o]) => u16(scr[g], o) === u16(scr[l[0][0]], l[0][1]));

/** { sp: [[guion, posición]…], nv: [[guion, posición]…], s, n } o null si algo no está como se espera */
function fijo(scr, L, x, lado) {
  let sp = [], nv = [];
  const cuantos = (g, c, n) => { const l = escritos(scr, L, g, c); return l.length === n ? l : null; };
  if (x.dragon) {
    for (const [g, c, k] of DRAGON[lado].s) { const l = cuantos(g, c, g === 556 && c === GRITO ? 4 : 2); if (!l) return null; sp.push([g, l[k]]); if (c === COMBATE) nv.push([g, l[k] + 2]); }
  } else {
    const b = cuantos(x.g, COMBATE, x.g === 897 ? 2 : x.b.length), c = cuantos(x.g, GRITO, x.c.length); if (!b || !c) return null;
    sp = [...x.b.map(k => [x.g, b[k]]), ...c.map(o => [x.g, o])]; nv = x.b.map(k => [x.g, b[k] + 2]);
    for (const [g, k] of x.otros ?? []) { const l = escritos(scr, L, g, GRITO); if (l[k] == null) return null; sp.push([g, l[k]]); }
  }
  if (!todosIguales(scr, sp) || !todosIguales(scr, nv)) return null;
  const [g, o] = nv[0], v = u16(scr[g], o), n = v >= 0x4000 && x.nv ? x.nv : v;
  return nivelBueno(n) ? { sp, nv, s: u16(scr[sp[0][0]], sp[0][1]), n } : null;
}

// «si es el 0, r7 = Thundurus; si es el 1, r7 = Tornadus; nivel 40»
const SOLTAR = hex('002d 03d0 012d 03d0 09b0 f0bd ..4f 00e0 ..4f ..20 0590 0126 201c 0421');
const ACABA = hex('0521 0022 041c .... .... 0004 070c 201c a021 0022'), ACABA_NUEVO = hex('0021 0022 041c .... .... 071c c046 201c a021 0022');
const CUAL = hex('381c .... .... 8c35 2968 071c 481e 0128'), CUAL_NUEVO = hex('201c .... .... 8c35 2968 071c 481e 0128');
const BUSCA = hex('281c 211c .... .... 0421 071c .... .... 8642 01d1 381c f8bd'), BUSCA_NUEVO = hex('281c 211c .... .... 0321 071c .... .... 8642 01d1 381c f8bd');
const NUMERO = hex('0549 8842 04d0 491c 8842 03d1 0020 7047 0120 7047 0220 7047'), NUMERO_NUEVO = hex('0549 8089 8842 01d0 0020 7047 0120 7047 c046 c046 c046 c046');
/** l[0] y l[1]: los dos errantes, por su número en el juego */
function errantes(ov) {
  const o = una(ov.d, SOLTAR); if (o < 0) return null;
  const lit = q => ((q + ov.ram + 4) & ~3) + ov.d[q] * 4 - ov.ram, p = [lit(o + 12), lit(o + 16)], l = p.map(q => u32(ov.d, q)), n = ov.d[o + 18];
  return l.every(valida) && nivelBueno(n) ? { p, l, n: o + 18, nivel: n } : null;
}
export const especiesErrantes5 = (ov, blanco) => { const E = errantes(ov); return E ? [E.l[ERRANTE[blanco ? 1 : 0].k]] : []; };
/** El juego reconoce al errante por la especie: con esto, por el ejemplar. Devuelve si ha cambiado algo */
export function distinguirErrantes5(C) {
  const ov = C.overlay(OV_CAMPO5), E = errantes(ov); if (!E) throw new Error('no se encuentra el código del errante');
  let n = una(ov.d, NUMERO_NUEVO); const hecho = n >= 0; if (!hecho) n = una(ov.d, NUMERO);
  const sitios = hecho ? [] : [[ACABA, ACABA_NUEVO], [CUAL, CUAL_NUEVO], [BUSCA, BUSCA_NUEVO]].map(([v, x]) => [una(ov.d, v), x]);
  if (n < 0 || sitios.some(([o]) => o < 0)) throw new Error('no se encuentra el código del errante');
  if (!hecho) { sitios.push([n, NUMERO_NUEVO]); for (const [o, x] of sitios) C.poner(OV_CAMPO5, ov.ram + o, x.map((v, k) => v ?? ov.d[o + k])); }
  C.poner(OV_CAMPO5, ov.ram + n + 24, [E.l[1] & 255, E.l[1] >> 8, 0, 0]);
  return !hecho;
}

/** Los dos personajes de la escena de la Ruta 7: posición de su dibujo */
const escena = (scr, L) => { const l = L(ESCENA).filter(x => x.c === PERSONA && u16(scr[ESCENA], x.a + 6) === 251).map(x => x.a + 8); return l.length === 3 ? l.slice(1) : null; }; // el primero es otra escena
const erranteEn = (scr, L, y) => {
  const g = escritos(scr, L, ESCENA, GRITO), e = escritos(scr, L, SANTUARIO, VALOR), p = escena(scr, L);
  return g.length === 4 && e.length === 2 && p ? { gritos: y.g.map(k => [ESCENA, g[k]]), exige: [SANTUARIO, e[y.exige]], persona: p[y.p] } : null;
};
function trato(scr, L, tratos, x, lado) {
  const d = tratos[x.k[lado]], n = escritos(scr, L, x.g, NOMBRE), da = x.da[lado].map(k => [x.g, n[k]]), pide = x.pide[lado].map(k => [x.g, n[k]]);
  if ([...da, ...pide].some(([, o]) => o == null) || da.some(([g, o]) => u16(scr[g], o) !== u32(d, DA)) || pide.some(([g, o]) => u16(scr[g], o) !== u32(d, PIDE))) return null;
  return { d, da, pide };
}
const tratosBien = t => t?.length === N_TRATOS && t.every(d => d.length === LARGO_TRATO && valida(u32(d, DA)) && valida(u32(d, PIDE)));

export const N_ENCUENTROS5 = FIJOS.length - 1 + 1 + TRATOS.length; // los de una versión
export function leerEncuentros5({ ov, scr, tratos, blanco = false }, especie) {
  const out = [], L = lee(scr), lado = blanco ? 1 : 0;
  for (const x of FIJOS) {
    if (!mio(x, lado)) continue;
    const c = fijo(scr, L, x, lado); if (!c) continue;
    out.push({ id: `bw-fijo-${x.id}`, tipo: x.evento ? 'evento' : 'fijo', lugar: x.lugar, especie: especie(c.s), nivel: c.n, ...(x.leg ? { legendario: true } : {}) });
  }
  const E = errantes(ov), y = ERRANTE[lado];
  if (E && erranteEn(scr, L, y)) out.push({ id: `bw-errante-${y.id}`, tipo: 'errante', lugar: LUGAR_ERRANTE, especie: especie(E.l[y.k]), nivel: E.nivel, legendario: true, nivel_propio: true });
  if (tratosBien(tratos)) for (const x of TRATOS) { const t = trato(scr, L, tratos, x, lado); if (t) out.push({ id: `bw-trato-${x.id}`, tipo: 'intercambio', lugar: x.lugar, especie: especie(u32(t.d, DA)), pide: especie(u32(t.d, PIDE)) }); }
  return out;
}

// ---- Dibujos del mapa
const SALTOS = { 4: 1, 26: 1, 155: 1, 173: 1, 202: 27, 203: 1, 209: 1, 215: 1, 387: 3, 413: 2, 414: 2, 416: 1, 423: 1, 424: 1, 444: 1, 445: 1, 446: 1, 450: 1, 451: 1, 480: 5, 488: 1, 493: 1 }; // hembras y formas del anterior
const PRIMERO = 4096, UNOWN = 201;
export const dibujoDe5 = s => PRIMERO + s - 1 + Object.entries(SALTOS).reduce((t, [k, n]) => t + (+k <= s ? n : 0), 0);
// Los de Teselia que ya trae: { Pokémon: dibujo }. De frente: solo tienen esa cara, así que no valen donde se vuelve hacia el jugador
const PROPIOS = { 494: 125, 504: 128, 517: 126, 518: 127, 548: 129, 570: 195, 572: 130, 638: 115, 639: 116, 640: 117, 647: 122, 648: 123 };
export const DE_FRENTE = { 637: 124, 641: 113, 642: 114, 643: 211, 644: 213, 645: 120, 646: 121 };
// Paleta de cada icono (arm9), por número de Pokémon desde el 0
const PALETAS = hex('0011 1111 0000 0000 2222 1111 0011 2222 0000 0022 1100 0022');
/** El icono de un Pokémon como dibujo del mapa: sobre un archivo de 6 dibujos de 32 × 32 y 16 colores (dos de espaldas, dos de frente, dos de lado) */
export function dibujoDeIcono5(molde, icono, paletas, pal) {
  const r = molde.slice(), t = u32(r, 16), tex = t + u32(r, t + 20), cols = t + u32(r, t + 56);
  if (u32(r, 0) !== 0x30585442 || u32(r, t) !== 0x30584554 || cols - tex !== 6 * 512 || icono.length < 48 + 1024) throw new Error('el dibujo del mapa no es como se esperaba');
  for (let k = 0; k < 6; k++) for (let b = 0; b < 16; b++) for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) r[tex + k * 512 + ((b >> 2) * 8 + y) * 16 + (b & 3) * 4 + x] = icono[48 + (k & 1) * 512 + b * 32 + y * 4 + x];
  for (const q of [0, 32]) for (let i = 0; i < 32; i++) r[cols + q + i] = paletas[40 + pal * 32 + i];
  return r;
}

/** Dibujo de un Pokémon en el mapa. dibujos: { tabla, modelo(n), ponerModelo(n, u8), icono(especie), paletas }; eventos: { cab, lista (se modifica) } */
export function dibujante5({ C, dibujos, eventos, tocado }, propios = PROPIOS, deFrente = DE_FRENTE) {
  const fila = id => { const n = u32(dibujos.tabla, 0); for (let k = 0; k < n; k++) if (u16(dibujos.tabla, 4 + k * 28) === id) return 4 + k * 28; throw new Error('no se encuentra el dibujo del mapa'); };
  return {
    // hueco: el sitio que le toca a ese combate si hay que hacer uno con el icono
    dibujo(s, hueco, gira) {
      if (s <= 493) return dibujoDe5(s);
      if (propios[s] ?? (!gira && deFrente[s])) return propios[s] ?? deFrente[s];
      const id = dibujoDe5(UNOWN) + 1 + hueco, f = u16(dibujos.tabla, fila(id) + 16), a9 = C.arm9(), p = una(a9, PALETAS); if (p < 0) throw new Error('no se encuentran los colores de los iconos');
      dibujos.ponerModelo(f, dibujoDeIcono5(dibujos.modelo(f), dibujos.icono(s), dibujos.paletas, a9[p + s] & 15)); tocado.dibujos = true;
      return id;
    },
    personaje([mapa, k], id) {
      const e = eventos.lista[u16(eventos.cab, mapa * 48 + 22)], o = 8 + e[4] * 20 + k * 36 + 2; if (k >= e[5]) throw new Error('no se encuentra el dibujo del mapa');
      e[o] = id & 255; e[o + 1] = id >> 8; tocado.eventos = true;
    },
  };
}
/** Los cambios de las frases se apuntan y se hacen todos a la vez en cerrar(): así vale también que dos Pokémon se cambien el sitio.
 *  voces: [banco, frase, especie], la del sonido que hace; motes: [línea, especie o texto], el nombre que trae uno de un intercambio */
export function frases5(textos, NOM) {
  const pend = new Map(), voces = [], motes = [];
  return {
    NOM, voces, motes,
    cambia(t, de, a) { for (const [b, l] of t ?? []) for (const i of l) { const k = `${b}.${i}`; if (!pend.has(k)) pend.set(k, []); pend.get(k).push([de, a]); } },
    cerrar(bancoMotes) {
      const abiertos = new Map(), banco = b => { if (!abiertos.has(b)) abiertos.set(b, abrirTextos5(textos.banco(b))); return abiertos.get(b); };
      for (const [k, pares] of pend) {
        const [b, i] = k.split('.').map(Number), t = banco(b), m = new Map(pares), c = t[i]; if (!c) continue;
        const r = renombrar5(c, m, reNombres5(m.keys())); if (r) t[i] = ajustar5(r, textos.ancho);
      }
      for (const [b, i, s] of voces) { const t = banco(b), r = [...codificar5(`¡${NOM[s]} te mira\nfijamente!`), 0xffff]; if (t[i]) { r.marca = t[i].marca; t[i] = r; } }
      for (const [b, t] of abiertos) textos.poner(b, cerrarTextos5(t));
      if (motes.length) { const t = textos.sistema(bancoMotes); for (const [i, s] of motes) if (t[i]) { const r = [...codificar5(typeof s === 'string' ? s : NOM[s]), 0xffff]; r.marca = t[i].marca; t[i] = r; } textos.ponerSistema(bancoMotes, cerrarTextos5(t)); }
    },
  };
}

/** dibujos: { tabla (u8, se modifica), modelo(n) → u8, ponerModelo(n, u8), icono(especie) → u8, paletas (u8) }; eventos: { cab, lista (se modifica) } */
export function escribirEncuentros5({ C, scr, tratos, textos, dibujos, eventos, blanco = false }, base, editado, { ixEsp, sexo = () => null, dosHab = () => true }) {
  const cambios = [], noAplicados = [], tocado = { guiones: false, tratos: false, eventos: false, dibujos: false };
  const bE = new Map((base ?? []).map(x => [x.id, x])), cambia = (editado ?? []).filter(x => { const b = bE.get(x.id); return b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide); });
  if (!cambia.length) return { cambios, noAplicados, tocado };
  const lado = blanco ? 1 : 0, L = lee(scr), noEsta = 'no se encuentra en la ROM';
  const w16 = ([g, o], v) => { scr[g][o] = v & 255; scr[g][o + 1] = v >> 8; tocado.guiones = true; }, w32 = (d, o, v) => { for (let k = 0; k < 4; k++) d[o + k] = (v >>> (8 * k)) & 255; tocado.tratos = true; };
  const num = id => { const s = ixEsp(id); if (!valida(s)) throw new Error(`«${id}» no existe en este juego`); return s; };
  const nivel = x => { if (!(Number.isInteger(x.nivel) && nivelBueno(x.nivel))) throw new Error('el nivel debe estar entre 1 y 100'); return x.nivel; };
  const F5 = frases5(textos, textos.sistema(ESP5).map(c => plano5(c).s)), { NOM, voces, motes } = F5;
  const renombrar = (t, de, a) => F5.cambia(t, NOM[de], NOM[a]);
  const { dibujo, personaje } = dibujante5({ C, dibujos, eventos, tocado });

  // ---- Combates fijos
  for (const x of cambia.filter(y => y.tipo === 'fijo' || y.tipo === 'evento')) try {
    const hueco = FIJOS.findIndex(y => `bw-fijo-${y.id}` === x.id), F = FIJOS[hueco], c = fijo(scr, L, F, lado); if (!c) throw new Error(noEsta);
    const s = num(x.especie), n = nivel(x);
    if (s !== c.s) {
      if (F.m) personaje(F.m, dibujo(s, hueco, F.gira));
      for (const p of c.sp) w16(p, s);
      renombrar(F.dragon ? DRAGON[lado].t : F.t, c.s, s);
      if (F.voz) voces.push([...F.voz, s]);
    }
    if (n !== bE.get(x.id).nivel) for (const p of c.nv) w16(p, n);
    cambios.push(`Combate fijo (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Combate fijo (${x.lugar}): ${e.message}.`); }

  // ---- Errante
  for (const x of cambia.filter(y => y.tipo === 'errante')) try {
    const y = ERRANTE[lado], ov = C.overlay(OV_CAMPO5), E = errantes(ov), R = erranteEn(scr, L, y); if (!E || !R) throw new Error(noEsta);
    const s = num(x.especie), n = nivel(x), v = E.l[y.k], pon = (k, q) => C.poner(OV_CAMPO5, ov.ram + E.p[k], [q & 255, q >> 8, 0, 0]);
    if (s !== v) {
      const id = dibujo(s, FIJOS.length, false);
      pon(y.k, s); if (E.l[1 - y.k] === s) pon(1 - y.k, v); // el de la otra versión no sale nunca, pero no puede confundirse con este
      distinguirErrantes5(C);
      for (const p of R.gritos) w16(p, s);
      w16(R.exige, s); w16([ESCENA, R.persona], id);
      renombrar(y.t, v, s); voces.push([...y.voz, s]);
    }
    C.poner(OV_CAMPO5, ov.ram + E.n, [n]);
    cambios.push(`Errante (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Errante (${x.lugar}): ${e.message}.`); }

  // ---- Intercambios
  for (const x of cambia.filter(y => y.tipo === 'intercambio')) try {
    const T = TRATOS.find(y => `bw-trato-${y.id}` === x.id), t = tratosBien(tratos) ? trato(scr, L, tratos, T, lado) : null; if (!t) throw new Error(noEsta);
    const da = num(x.especie), pide = num(x.pide); if (da === pide) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
    if (da !== u32(t.d, DA)) {
      w32(t.d, DA, da); w32(t.d, FORMA, 0);
      const g = sexo(x.especie); if (g != null) w32(t.d, SEXO, g); else if (u32(t.d, SEXO) > 1) w32(t.d, SEXO, 0); // 0 macho, 1 hembra, 2 sin sexo
      if (!dosHab(x.especie)) w32(t.d, HAB, 0);
      for (const p of t.da) w16(p, da);
      motes.push([u32(t.d, MOTE), da]);
    }
    if (pide !== u32(t.d, PIDE)) { w32(t.d, PIDE, pide); w32(t.d, PIDE_SEXO, 2); for (const p of t.pide) w16(p, pide); }
    cambios.push(`Intercambio (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Intercambio (${x.lugar}): ${e.message}.`); }

  F5.cerrar(MOTES5);
  return { cambios, noAplicados, tocado };
}
