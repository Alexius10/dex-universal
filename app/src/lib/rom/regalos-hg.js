// Iniciales, regalos, huevos, fósiles y premios de los Casinos de HeartGold y SoulSilver (v1.75). Referencia: pret/pokeheartgold.
// - Iniciales: una lista en el arm9 (los crea) y otra en el overlay 61 (los gritos). La frase del Prof. Elm está en el banco 190.
//   Ocho guiones preguntan por el inicial para elegir el equipo del rival; comparan con los dos primeros.
// - En los guiones de los demás, la especie se repite varias veces (dibujo, grito, bola que se esconde, precio…): cada sitio se
//   identifica por la orden y su lugar en el archivo, no por la especie, y así vale para un hack de otro hack.
// - Huevo de Togepi: lo da el código (overlay 1). Para que Elm lo reconozca al nacer se cambian también esa comprobación y su guion.
// Los préstamos (Shuckle y Spearow) y los intercambios van en otro archivo.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { blThumb, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { cambiarNombre4, ajustarLineas } from './regalos4.js';
import { codificar4 } from './nds.js';

const _ = null, V4 = 0x8004, RES = 0x800c, TEMP2 = 0x4002;
const b16 = l => l.flatMap(v => [v & 255, v >> 8]), b32 = l => l.flatMap(v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);
const una = (d, f) => { const h = d ? buscarTodas(d, f) : []; return h.length === 1 ? h[0] : -1; };
const especieValida = v => v >= 1 && v <= 493;
const quitarFin = c => (c.at(-1) === 0xffff ? c.slice(0, -1) : c);

export const OV_HG = { grito: 61, fosiles: 21, regalos: 1 };
const RIVAL = [7, 23, 96, 110, 111, 819, 850, 866]; // guiones que miran el inicial
const INI = [['inicial-1', 'Chikorita'], ['inicial-2', 'Cyndaquil'], ['inicial-3', 'Totodile']];
const FOSILES = [[103, 'Aerodactyl', 'Ámbar Viejo'], [101, 'Omanyte', 'Fósil Hélix'], [102, 'Kabuto', 'Fósil Domo'], [99, 'Lileep', 'Fósil Raíz'], [100, 'Anorith', 'Fósil Garra'], [104, 'Shieldon', 'Fósil Coraza'], [105, 'Cranidos', 'Fósil Cráneo']];
const DADOS = [
  { id: 'regalo-tyrogue', nombre: 'Tyrogue del Rey del Karate (Monte Mortero)', guion: 98, textos: 121 },
  { id: 'regalo-eevee', nombre: 'Eevee de Bill (Ciudad Trigal)', guion: 892, textos: 586 },
  { id: 'regalo-tentacool', nombre: 'Tentacool del Centro Pokémon de Ciudad Orquídea', guion: 878, textos: 575 },
  { id: 'regalo-dratini', nombre: 'Dratini de la Guarida Dragón', guion: 112, textos: 130 },
];
const PRIMO = [['huevo-mareep', 'Mareep'], ['huevo-wooper', 'Wooper'], ['huevo-slugma', 'Slugma']];
const TOGEPI = [0x03, 0x21, 0x00, 0x91, 0x01, 0x90, 0x28, 0x1c, _, _, _, _, 0x23, 0x1c]; // SetEggStats(huevo, r1 = especie, r2 = 1, …)
const DE_TOGEPI = [0x00, 0x04, 0x01, 0x0c, 0xaf, 0x29, _, _, 0xb0, 0x29, 0x06, 0xd0, 0x75, 0x20, 0x80, 0x00, 0x81, 0x42, 0x02, 0xd0]; // ¿Togepi, Togetic o Togekiss?
// SetMonData… CreateMon(mon, especie[i], 5, 32, …) de los iniciales: el nivel es el primer byte de «movs r2, #5»
const CREAR = [0x31, 0x68, _, _, _, 0x22, 0x20, 0x23];

/** Órdenes de un guion: posiciones donde aparece la secuencia de medias palabras (null = cualquiera) */
function ordenes(d, ...l) {
  if (!d) return [];
  const r = [];
  for (let o = 0; o + l.length * 2 <= d.length; o++) if (l.every((v, k) => v == null || u16(d, o + k * 2) === v)) r.push(o);
  return r;
}
const dar = (d, variable) => { const l = ordenes(d, 137, variable, _, _, 0, 0, RES).filter(o => (variable != null || especieValida(u16(d, o + 2))) && u16(d, o + 4) >= 1 && u16(d, o + 4) <= 100 && u16(d, o + 6) <= 536); return l.length === 1 ? l[0] : -1; };
// «Compare variable, valor» (17) seguido de un salto condicional (28 o 29)
const comparar = (d, variable) => ordenes(d, 17, variable).filter(o => u16(d, o + 6) === 28 || u16(d, o + 6) === 29);
const poniendo = (d, orden, variable) => ordenes(d, orden, variable).filter(o => especieValida(u16(d, o + 4)));
const iguales = l => l.every(v => v === l[0]);

/** Sitios de un grupo de tres o cuatro Pokémon que comparten guion: [{ sitios: [desplazamiento…] }…] o null si no es lo esperado */
function grupoKanto(d) {
  if (!d) return null;
  const dib = ordenes(d, 452, _, 0, 76, _, 0).filter(o => especieValida(u16(d, o + 2)) && u16(d, o + 2) === u16(d, o + 8));
  const pon = poniendo(d, 41, V4).filter(o => u16(d, o + 6) === 41 && u16(d, o + 8) === 0x8006), cmp = comparar(d, V4), niv = dar(d, V4);
  if (dib.length !== 3 || pon.length !== 3 || cmp.length !== 4 || niv < 0) return null; // dos al esconder la bola y dos al preguntar por el mote
  const r = [0, 1, 2].map(k => [dib[k] + 2, dib[k] + 8, pon[k] + 4]);
  r[0].push(cmp[0] + 4, cmp[2] + 4); r[1].push(cmp[1] + 4, cmp[3] + 4);
  return r.every(l => iguales(l.map(o => u16(d, o)))) ? { sitios: r, nivel: niv + 4 } : null;
}
function grupoHoenn(d) {
  if (!d) return null;
  const pon = poniendo(d, 41, V4).filter(o => u16(d, o + 6) === 22 || u16(d, o + 6) === 202), niv = dar(d, V4); // seguido de un salto o de «el nombre es…»
  return pon.length === 3 && niv >= 0 ? { sitios: pon.map(o => [o + 4]), nivel: niv + 4 } : null;
}
/** n premios; el último no se compara nunca (es «lo demás») */
function grupoCasino(d, n) {
  if (!d) return null;
  const pon = poniendo(d, 43, TEMP2), cmp = comparar(d, TEMP2).filter(o => o > pon[0]) /* las de antes son del menú; v1.75: por el sitio, no por el número, o Bulbasaur…Blastoise no valían */, niv = dar(d, TEMP2);
  if (pon.length !== n || cmp.length !== 2 * (n - 1) || niv < 0) return null;
  const orden = n === 4 ? [0, 1, 3, 2] : [0, 1, 2]; // en Trigal: Abra, Ekans, Dratini (sin comparar) y Sandshrew
  const r = pon.map(o => [o + 4]);
  for (let k = 0; k < n - 1; k++) r[orden[k]].push(cmp[k] + 4, cmp[n - 1 + k] + 4);
  return r.every(l => iguales(l.map(o => u16(d, o)))) ? { sitios: r, nivel: niv + 4 } : null;
}

/** a9: arm9; ov: Map número → { d, ram }; scr: guiones */
export function localizarRegalosHG({ a9, ov, scr }) {
  const r = { ini: null, dados: {}, grupos: {}, primo: null, togepi: null, fosiles: null };
  // Iniciales: la lista del overlay va seguida de ceros; con sus tres valores se encuentra la del arm9
  const g = ov.get(OV_HG.grito), nivel = buscarTodas(a9.d, CREAR).filter(o => a9.d[o + 4] >= 1 && a9.d[o + 4] <= 100);
  const guiones = {}; let S = null, bien = nivel.length === 1;
  for (const k of RIVAL) {
    const d = scr[k], l = [];
    for (const o of ordenes(d, 206)) { const v = u16(d, o + 2); if (v !== RES && v !== 0x4000) continue; const c = comparar(d, v).filter(q => q > o).slice(0, 2); if (c[0] === o + 4 && c.length === 2 && c[1] - c[0] < 60) l.push(c[0] + 4, c[1] + 4); }
    guiones[k] = l; bien &&= l.length === 2;
  }
  if (bien) {
    const [p, q] = guiones[RIVAL[0]].map(o => u16(scr[RIVAL[0]], o));
    bien = RIVAL.every(k => u16(scr[k], guiones[k][0]) === p && u16(scr[k], guiones[k][1]) === q);
    const f = [...b32([p, q]), _, _, 0, 0];
    const h9 = buscarTodas(a9.d, f).filter(o => o % 4 === 0 && especieValida(u32(a9.d, o + 8)) && buscarTodas(a9.d, b32([a9.ram + o])).length === 1);
    const hg = g ? buscarTodas(g.d, f).filter(o => o % 4 === 0 && h9.length === 1 && u32(g.d, o + 8) === u32(a9.d, h9[0] + 8)) : [];
    if (bien && h9.length === 1 && hg.length === 1) { S = [p, q, u32(a9.d, h9[0] + 8)]; r.ini = { S, lista: h9[0], grito: hg[0], nivel: nivel[0] + 4, guiones }; }
  }
  for (const x of DADOS) { const o = dar(scr[x.guion]); if (o >= 0) r.dados[x.id] = o + 2; }
  const poner = (k, v) => { if (v) r.grupos[k] = v; };
  poner('kanto', grupoKanto(scr[740])); poner('hoenn', grupoHoenn(scr[837])); poner('azulona', grupoCasino(scr[804], 3)); poner('trigal', grupoCasino(scr[910], 4));
  { // Primo: «BufferSpeciesName 1, especie, 0, 0» y «GiveEgg especie, origen»
    const d = scr[860], l = d ? buscarTodas(d, [202, 0, 1, _, _, 0, 0, 0, 138, 0, _, _]).filter(o => especieValida(u16(d, o + 3)) && u16(d, o + 3) === u16(d, o + 10)) : [];
    if (l.length === 3) r.primo = l.map(o => [o + 3, o + 10]);
  }
  { // Togepi: el código, en qué se fija el juego cuando nace y las tres comparaciones del laboratorio
    const t = ov.get(OV_HG.regalos), h = t ? buscarTodas(t.d, TOGEPI) : [], d = scr[843], c = comparar(d ?? new Uint8Array(0), 0x4001).slice(-3);
    const m = una(a9.d, DE_TOGEPI);
    if (h.length === 1 && m >= 0 && c.length === 3 && c[1] === c[0] + 13 && c[2] === c[1] + 13) {
      const o = h[0] + 8, s = t.d[o + 1] === 0x21 && t.d[o + 2] === 1 && t.d[o + 3] === 0x22 ? t.d[o] : u16(d, c[0] + 4);
      if (especieValida(s) && u16(d, c[0] + 4) === s) r.togepi = { S: s, cargar: o, reconocer: m + 6, guion: c.map(q => q + 4) };
    }
  }
  const f = ov.get(OV_HG.fosiles), o = f ? una(f.d, FOSILES.flatMap(([it]) => [it, 0, _, _])) : -1, gm = dar(scr[755], 0x407f);
  if (o >= 0 && gm >= 0 && FOSILES.every((x, k) => especieValida(u16(f.d, o + 4 * k + 2)))) r.fosiles = { tabla: o, nivel: gm + 4 };
  return r;
}

const GRUPOS = {
  kanto: { guion: 740, textos: 451, ids: [['kanto-planta', 'Bulbasaur'], ['kanto-agua', 'Squirtle'], ['kanto-fuego', 'Charmander']], nombre: n => `${n} del Prof. Oak (Pueblo Paleta, tras vencer a Rojo)` },
  hoenn: { guion: 837, ids: [['hoenn-planta', 'Treecko', 'verde'], ['hoenn-fuego', 'Torchic', 'roja'], ['hoenn-agua', 'Mudkip', 'azul']], nombre: (n, p) => `${n} de Máximo (Silph S.A., piedra ${p})` },
  trigal: { guion: 910, textos: 603, ids: [['casino-abra', 'Abra', 200], ['casino-ekans', 'Ekans', 700], ['casino-dratini', 'Dratini', 2100], ['casino-sandshrew', 'Sandshrew', 700]], nombre: (n, p) => `${n} del Casino de Ciudad Trigal (${p} Fichas)` },
  azulona: { guion: 804, textos: 509, ids: [['casino-mr-mime', 'Mr. Mime', 3333], ['casino-eevee', 'Eevee', 6666], ['casino-porygon', 'Porygon', 9999]], nombre: (n, p) => `${n} del Casino de Ciudad Azulona (${p} Fichas)` },
};
const ajeno = (id, soul) => id === (soul ? 'casino-ekans' : 'casino-sandshrew'); // premio de la otra versión

export function leerRegalosHG(ctx, { especie, objeto, soul = false }) {
  const L = localizarRegalosHG(ctx), { a9, ov, scr } = ctx, out = [];
  if (L.ini) INI.forEach(([id, n], k) => out.push({ id: `hgss-${id}`, nombre: `Inicial: ${n}`, especie: especie(L.ini.S[k]), nivel: a9.d[L.ini.nivel], objeto: null, inicial: true, sin_objeto: true, nivel_comun: 'iniciales' }));
  if (L.togepi) out.push({ id: 'hgss-huevo-togepi', nombre: 'Huevo de Togepi (ayudante de Elm, Ciudad Malva)', especie: especie(L.togepi.S), nivel: 1, huevo: true, sin_nivel: true });
  if (L.primo) PRIMO.forEach(([id, n], k) => out.push({ id: `hgss-${id}`, nombre: `Huevo de ${n} de Primo (Ciudad Malva, con contraseña)`, especie: especie(u16(scr[860], L.primo[k][0])), nivel: 1, huevo: true, sin_nivel: true }));
  for (const g of DADOS) { const o = L.dados[g.id], d = scr[g.guion]; if (o != null) out.push({ id: `hgss-${g.id}`, nombre: g.nombre, especie: especie(u16(d, o)), nivel: u16(d, o + 2), objeto: u16(d, o + 4) ? objeto(u16(d, o + 4)) : null }); }
  for (const [k, G] of Object.entries(GRUPOS)) {
    const g = L.grupos[k], d = scr[G.guion]; if (!g) continue;
    G.ids.forEach(([id, n, p], i) => { if (!ajeno(id, soul)) out.push({ id: `hgss-${id}`, nombre: G.nombre(n, p), especie: especie(u16(d, g.sitios[i][0])), nivel: u16(d, g.nivel), objeto: null, sin_objeto: true, nivel_comun: k }); });
  }
  if (L.fosiles) FOSILES.forEach(([, p, f], k) => out.push({ id: `hgss-fosil-${p.toLowerCase()}`, nombre: `${p} del ${f} (Museo de Ciudad Plateada)`, especie: especie(u16(ov.get(OV_HG.fosiles).d, L.fosiles.tabla + 4 * k + 2)), nivel: u16(scr[755], L.fosiles.nivel), objeto: null, sin_objeto: true, nivel_comun: 'fosiles' }));
  return out;
}

const TIPO = { normal: 'Normal', fighting: 'Lucha', flying: 'Volador', poison: 'Veneno', ground: 'Tierra', rock: 'Roca', bug: 'Bicho', ghost: 'Fantasma', steel: 'Acero', fire: 'Fuego', water: 'Agua', grass: 'Planta', electric: 'Eléctrico', psychic: 'Psíquico', ice: 'Hielo', dragon: 'Dragón', dark: 'Siniestro', fairy: 'Hada' };
const COLOR = { grass: 3, bug: 3, fire: 1, fighting: 1, dragon: 1, water: 2, ice: 2, flying: 2 }; // 1 rojo, 2 azul, 3 verde

/** C: codigoNDS; scr: guiones (se modifican); textos: { banco, poner, ancho }; tipo(id) → primer tipo; evoluciones(id) → hasta dos evoluciones */
export function escribirRegalosHG({ C, scr, textos, nEspecies, soul = false }, base, editado, { ixEsp, ixObj, tipo, evoluciones }) {
  const cambios = [], noAplicados = []; let guiones = false;
  const bR = new Map((base ?? []).map(x => [x.id, x])), cambia = (editado ?? []).filter(x => { const b = bR.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (!cambia.length) return { cambios, noAplicados, guiones };
  const a9 = { d: C.arm9(), ram: C.base9 }, L = localizarRegalosHG({ a9, ov: new Map(Object.values(OV_HG).map(k => [k, C.overlay(k)])), scr });
  const w = (k, o, v) => { scr[k][o] = v & 255; scr[k][o + 1] = v >> 8; guiones = true; };
  const num = x => { const s = ixEsp(x.especie); if (!especieValida(s)) throw new Error(`«${x.especie}» no existe en este juego`); return s; };
  const nivelBien = n => { if (!(Number.isInteger(n) && n >= 1 && n <= 100)) throw new Error('el nivel debe estar entre 1 y 100'); };
  const nom = abrirTextos4(textos.banco(nEspecies)).l;
  // Niveles comunes: gana el que se haya cambiado
  const comun = {};
  for (const x of cambia) if (x.nivel_comun && x.nivel !== bR.get(x.id).nivel) comun[x.nivel_comun] ??= x.nivel;
  const nivelar = (x, poner) => { const n = comun[x.nivel_comun]; if (n == null) return; nivelBien(n); poner(n); if (x.nivel !== n) noAplicados.push(`${x.nombre}: comparte nivel con los demás de su grupo; se queda en ${n}.`); };
  /** Cambia el nombre y, si la frase lo dice, el tipo («el Pokémon de tipo Planta»). frases: líneas del banco para ese Pokémon */
  const renombrar = (banco, lista) => {
    const t = abrirTextos4(textos.banco(banco));
    for (const { de, a, tDe, tA, frases } of lista) for (const i of frases) {
      let c = t.l[i]; if (!c) continue;
      const v = quitarFin(nom[de]), k = c.findIndex((x, j) => v.length && v.every((y, q) => c[j + q] === y));
      if (k < 0) continue;
      c = [...c.slice(0, k), ...quitarFin(nom[a]), ...c.slice(k + v.length)];
      if (k >= 4 && c[k - 4] === 0xfffe && c[k - 3] === 0xff00 && c[k - 2] === 1) c[k - 1] = COLOR[tA] ?? 1; // color del nombre
      const p = codificar4(TIPO[tDe] ?? '') ?? [], n = codificar4(TIPO[tA] ?? '') ?? [];
      if (p.length && n.length && tDe !== tA) { const q = c.findIndex((x, j) => p.every((y, z) => c[j + z] === y)); if (q >= 0) c = [...c.slice(0, q), ...n, ...c.slice(q + p.length)]; }
      t.l[i] = ajustarLineas(c, textos.ancho);
    }
    textos.poner(banco, cerrarTextos4(t));
  };

  // ---- Iniciales: los tres a la vez
  const ini = cambia.filter(x => x.inicial);
  if (ini.length) try {
    if (!L.ini) throw new Error('no se encuentran en la ROM');
    const I = L.ini, S = [...I.S], T = [null, null, null], T0 = [null, null, null];
    for (const x of ini) { const k = INI.findIndex(([id]) => `hgss-${id}` === x.id); S[k] = num(x); T[k] = tipo(x.especie); T0[k] = tipo(bR.get(x.id).especie, true); }
    if (S[0] === S[1] && S[1] !== S[2] ) noAplicados.push('Iniciales: los dos primeros son iguales; con el segundo, el rival llevará el equipo que le toca con el primero.');
    if (S.some((v, k) => v !== I.S[k])) {
      C.poner(null, a9.ram + I.lista, b32(S)); C.poner(OV_HG.grito, C.overlay(OV_HG.grito).ram + I.grito, b32(S));
      for (const k of RIVAL) I.guiones[k].forEach((o, i) => w(k, o, S[i]));
      renombrar(190, S.map((s, k) => ({ de: I.S[k], a: s, tDe: T0[k], tA: T[k], frases: s === I.S[k] ? [] : [1 + k, 4 + k] })));
    }
    for (const x of ini) nivelar(x, n => C.poner(null, a9.ram + I.nivel, [n]));
    for (const x of ini) cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`Iniciales: ${e.message}.`); }

  // ---- Grupos que comparten guion: cada Pokémon tiene que ser distinto (el juego mira la especie para el precio y la bola)
  for (const [k, G] of Object.entries(GRUPOS)) {
    const l = cambia.filter(x => G.ids.some(([id]) => `hgss-${id}` === x.id)); if (!l.length) continue;
    const titulo = { kanto: 'Pokémon del Prof. Oak', hoenn: 'Pokémon de Máximo', trigal: 'Casino de Ciudad Trigal', azulona: 'Casino de Ciudad Azulona' }[k];
    try {
      const g = L.grupos[k]; if (!g) throw new Error('no se encuentran en la ROM');
      const d = scr[G.guion], antes = g.sitios.map(s => u16(d, s[0])), S = [...antes], i = x => G.ids.findIndex(([id]) => `hgss-${id}` === x.id);
      for (const x of l) S[i(x)] = num(x);
      const mio = G.ids.map(([id]) => !ajeno(id, soul));
      if (k !== 'hoenn' && new Set(S.filter((v, j) => mio[j])).size !== mio.filter(Boolean).length) throw new Error('no puede haber dos iguales: el juego los distingue por la especie');
      // el premio de la otra versión no se puede elegir, pero su comparación cobraría 700 Fichas si coincide con otro
      const otro = mio.indexOf(false); if (otro >= 0 && S.some((v, j) => j !== otro && v === S[otro])) S[otro] = S[otro === 1 ? 3 : 1];
      g.sitios.forEach((s, j) => { if (S[j] !== antes[j]) for (const o of s) w(G.guion, o, S[j]); });
      if (G.textos && S.some((v, j) => v !== antes[j])) {
        if (k === 'kanto') { const FR = [45, 44, 43]; renombrar(451, S.map((s, j) => { const x = l.find(y => i(y) === j); return { de: antes[j], a: s, tDe: x && tipo(bR.get(x.id).especie, true), tA: x && tipo(x.especie), frases: s === antes[j] ? [] : [FR[j]] }; })); }
        else { const t = abrirTextos4(textos.banco(G.textos)); t.l = cambiarNombre4(t.l, S.map((s, j) => [quitarFin(nom[antes[j]]), quitarFin(nom[s])]).filter((x, j) => mio[j]), textos.ancho); textos.poner(G.textos, cerrarTextos4(t)); }
      }
      for (const x of l) nivelar(x, n => w(G.guion, g.nivel, n));
      for (const x of l) cambios.push(`${x.nombre}: cambiado`);
    } catch (e) { noAplicados.push(`${titulo}: ${e.message}.`); }
  }

  // ---- Lo demás
  for (const x of cambia) if (!x.inicial && !Object.values(GRUPOS).some(G => G.ids.some(([id]) => `hgss-${id}` === x.id))) try {
    const b = bR.get(x.id), s = num(x), f = FOSILES.findIndex(([, p]) => `hgss-fosil-${p.toLowerCase()}` === x.id), pr = PRIMO.findIndex(([id]) => `hgss-${id}` === x.id), g = DADOS.find(y => `hgss-${y.id}` === x.id);
    if (f >= 0) {
      if (!L.fosiles) throw new Error('no se encuentra en la ROM');
      if (x.especie !== b.especie) C.poner(OV_HG.fosiles, C.overlay(OV_HG.fosiles).ram + L.fosiles.tabla + 4 * f + 2, b16([s]));
      nivelar(x, n => w(755, L.fosiles.nivel, n));
    } else if (pr >= 0) {
      if (!L.primo) throw new Error('no se encuentra en la ROM');
      for (const o of L.primo[pr]) w(860, o, s);
    } else if (x.id === 'hgss-huevo-togepi') {
      const T = L.togepi; if (!T) throw new Error('no se encuentra en la ROM');
      const dir = C.overlay(OV_HG.regalos).ram + T.cargar;
      if (s < 256) C.poner(OV_HG.regalos, dir, [s, 0x21, 1, 0x22]);
      else { const q = C.reservar(p => [...b16([0x4901, 0x2201, 0x4770, 0x46c0]), ...b32([s])]); C.poner(OV_HG.regalos, dir, blThumb(dir, q)); }
      C.poner(null, a9.ram + T.reconocer, [0x08, 0xe0]); // el del huevo se reconoce por ser ese ejemplar, no por la especie
      const e = [s, ...(evoluciones?.(x.especie) ?? []).map(ixEsp).filter(especieValida)];
      T.guion.forEach((o, k) => w(843, o, e[k] ?? s));
    } else {
      const o = g && L.dados[g.id]; if (o == null) throw new Error('no se encuentra en la ROM');
      const viejo = u16(scr[g.guion], o); nivelBien(x.nivel);
      const it = x.objeto ? ixObj(x.objeto) : 0; if (it == null) throw new Error(`el objeto «${x.objeto}» no existe en este juego`);
      w(g.guion, o, s); w(g.guion, o + 2, x.nivel); w(g.guion, o + 4, it);
      if (s !== viejo) { const t = abrirTextos4(textos.banco(g.textos)); t.l = cambiarNombre4(t.l, [[quitarFin(nom[viejo]), quitarFin(nom[s])]], textos.ancho); textos.poner(g.textos, cerrarTextos4(t)); }
    }
    cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  return { cambios, noAplicados, guiones };
}
