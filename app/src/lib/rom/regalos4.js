// Iniciales, regalos, huevos y fósiles de Platino (v1.53) y de Diamante y Perla (v1.66). Referencia: pret/pokeplatinum.
// Diamante y Perla llevan el mismo código en otro sitio (overlay 64) y otros números de guion y de texto: todo está en JUEGO.
// - Iniciales: la pantalla de elección (overlay 78) lleva las tres especies para dárselas al jugador y, aparte, para el dibujo;
//   se cambia para que el dibujo use la misma lista. La frase con el nombre está en el banco de textos 360.
// - Rival y acompañante (arm9): dos funciones que deducen su inicial del tuyo. Se escriben de nuevo con una lista común.
// - Guiones: preguntan por el inicial del jugador para elegir el equipo del rival (y las máscaras y muñecos de regalo). Cada
//   comparación se identifica por archivo y orden, no solo por especie: así vale aunque haya dos iniciales iguales.
// - Regalos: «GivePokemon especie, nivel, objeto» (150) y «GiveEgg especie, origen» (151). Fósiles: tabla objeto → especie del arm9.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { blThumb, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';

const _ = null;
const hex = s => s.split(' ').flatMap(x => (x === '....' ? [_, _] : [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2), 16)]));
const b16 = l => l.flatMap(v => [v & 255, v >> 8]);
const b32 = l => l.flatMap(v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);

const ELEGIDO = hex('08b5 0028 04d0 0128 04d0 0228 04d0 05e0 0448 08bd 0448 08bd 0448 08bd .... .... 0020 08bd'); // y detrás, 3 × u32
const DIBUJO = hex('8122 9200 a818 291c .... .... .... 8222 9200 a818 291c .... .... .... 8322 9200 a818 291c .... .... ....');
const DIBUJO_NUEVO = hex('0024 201c .... .... 021c 8120 8000 a100 4018 2818 291c .... .... 641c 032c f0db c046 c046 c046 c046 c046');
const RIVAL = hex('08b5 0749 .... .... 064a 9042 01d1 d21c 03e0 d11c 8842 00d1 921d 101c 08bd c046 3040 0000 .... .... 08b5 0749 .... .... 064a 9042 01d1 921d 03e0 d11c 8842 00d0 d21c 101c 08bd c046 3040 0000 .... ....');
const RIVAL_NUEVO = hex('08b5 1249 .... .... .... .... 08bd c046 0c4a 0b49 8842 03d0 9042 0b4a 00d0 0a1c 101c 7047 c046 c046 08b5 0849 .... .... .... .... .... .... 08bd c046 c046 c046');
const COLOR = { grass: 3, bug: 3, fire: 1, fighting: 1, dragon: 1, water: 2, ice: 2, flying: 2 }; // 1 rojo, 2 azul, 3 verde

const INI = [['inicial-1', 'Turtwig (Poké Ball de la izquierda)'], ['inicial-2', 'Chimchar (Poké Ball del centro)'], ['inicial-3', 'Piplup (Poké Ball de la derecha)']];
// comparar: comparaciones con el inicial del jugador en los guiones: archivo → a qué Poké Ball corresponde cada una, en orden
const JUEGO = {
  pt: {
    comparar: { 2: [1, 2, 1, 2], 12: [0, 1, 2], 31: [0, 1, 0, 1], 36: [0, 1], 92: [1, 0], 112: [0, 1], 123: [0, 1, 2, 0, 1], 136: [1, 2, 1, 2], 142: [0, 1, 2], 186: [0, 1], 201: [1, 0], 236: [1, 0], 427: [0, 1], 429: [0, 1], 1064: [0, 1, 2], 1096: [0, 1] },
    textoEleccion: 360, guionInicial: 427, guionMuseo: 65,
    dados: [
      { id: 'regalo-eevee', nombre: 'Eevee de Tecla (Ciudad Corazón)', guion: 117, textos: 126 },
      { id: 'regalo-porygon', nombre: 'Porygon de Ciudad Rocavelo', guion: 153, textos: 159 },
      { id: 'huevo-togepi', nombre: 'Huevo de Togepi de Cintia (Ciudad Vetusta)', guion: 71, huevo: 11 },
      { id: 'huevo-riolu', nombre: 'Huevo de Riolu de Quinoa (Isla Hierro)', guion: 329, huevo: 10 },
    ],
  },
  dp: {
    comparar: { 2: [1, 2, 1, 2], 12: [0, 1, 2], 34: [0, 1], 89: [1, 0], 90: [0, 1, 0, 1], 118: [0, 1, 2, 0, 1], 131: [1, 2, 1, 2], 137: [0, 1, 2], 180: [0, 1], 195: [0, 1], 230: [1, 0], 394: [0, 1] },
    textoEleccion: 320, guionInicial: 342, guionMuseo: 63,
    dados: [
      { id: 'regalo-eevee', nombre: 'Eevee de Tecla (Ciudad Corazón)', guion: 112, textos: 118 },
      { id: 'huevo-happiny', nombre: 'Huevo de Happiny (Ciudad Corazón)', guion: 90, huevo: 9 },
      { id: 'huevo-riolu', nombre: 'Huevo de Riolu de Quinoa (Isla Hierro)', guion: 321, huevo: 10 },
    ],
  },
};
const FOSILES = [[103, 'Aerodactyl', 'Ámbar Viejo'], [101, 'Omanyte', 'Fósil Hélix'], [102, 'Kabuto', 'Fósil Domo'], [99, 'Lileep', 'Fósil Raíz'], [100, 'Anorith', 'Fósil Garra'], [104, 'Shieldon', 'Fósil Coraza'], [105, 'Cranidos', 'Fósil Cráneo']];

const una = (d, f) => { const h = buscarTodas(d, f); return h.length === 1 ? h[0] : -1; };
const especieValida = v => v >= 1 && v <= 493;

/** GivePokemon con especie y nivel fijos (o con la especie en una variable) */
function dar(d, variable = null) {
  const h = [];
  for (let o = 0; o + 10 <= d.length; o++) if (d[o] === 150 && d[o + 1] === 0 && (variable == null ? especieValida(u16(d, o + 2)) : u16(d, o + 2) === variable) && u16(d, o + 4) >= 1 && u16(d, o + 4) <= 100 && u16(d, o + 6) < 468 && u16(d, o + 8) === 0x800c) h.push(o);
  return h.length === 1 ? h[0] : -1;
}
function darHuevo(d, origen) {
  const h = [];
  for (let o = 0; o + 6 <= d.length; o++) if (d[o] === 151 && d[o + 1] === 0 && especieValida(u16(d, o + 2)) && u16(d, o + 4) === origen) h.push(o);
  return h.length === 1 ? h[0] : -1;
}
/** Comparaciones con los iniciales en un guion: [desplazamiento de la especie] o null si no son las esperadas. Se buscan por lo que
 *  las rodea y no por la especie (v1.54): con un inicial de número bajo, como Bulbasaur (1), hay más comparaciones iguales. */
function comparaciones(d, k, S, G) {
  const l = G.comparar[k], h = [], es = (o, v) => o + 8 <= d.length && u16(d, o) === 17 && u16(d, o + 2) === v && (u16(d, o + 6) === 28 || u16(d, o + 6) === 29);
  if (k === 1064 && G === JUEGO.pt) { // tres seguidas que saltan al mismo sitio
    const a = o => o + 13 + (u32(d, o + 9) | 0);
    for (let o = 0; o + 39 <= d.length; o++) if (es(o, 0x8008) && es(o + 13, 0x8008) && es(o + 26, 0x8008) && a(o) === a(o + 13) && a(o) === a(o + 26)) h.push(o + 4, o + 17, o + 30);
  } else for (let o = 0; o + 12 <= d.length; o++) if (u16(d, o) === 222 && u16(d, o + 2) === 0x800c) { // GetPlayerStarterSpecies; a veces con un SetVar delante de cada una
    const paso = u16(d, o + 4) === 17 ? 13 : 19;
    for (let q = o + paso - 9; es(q, 0x800c); q += paso) h.push(q + 4);
  }
  return h.length === l.length && h.every((o, i) => u16(d, o) === S[l[i]]) ? h : null;
}

/** Overlay de la pantalla de elección */
export const OV_ELECCION = { pt: 78, dp: 64 };
/** a9: arm9; ov: overlay de la elección; ambos { d, ram }. scr: guiones; juego: 'pt' o 'dp' */
export function localizarRegalos4({ a9, ov, scr, juego = 'pt' }) {
  const G = JUEGO[juego];
  const r = { ini: null, dados: {}, fosiles: null };
  const e = una(ov.d, ELEGIDO), riv = Math.max(una(a9.d, RIVAL), una(a9.d, RIVAL_NUEVO));
  let dib = una(ov.d, DIBUJO), nuevo = false;
  if (dib < 0) { dib = una(ov.d, DIBUJO_NUEVO); nuevo = true; }
  const gi = scr[G.guionInicial] ? dar(scr[G.guionInicial], 0x8000) : -1;
  if (e >= 0 && riv >= 0 && dib >= 0 && gi >= 0) {
    const S = [0, 1, 2].map(k => u32(ov.d, e + ELEGIDO.length + 4 * k));
    const guiones = {}; let bien = S.every(especieValida);
    for (const k of Object.keys(G.comparar)) { guiones[k] = scr[k] ? comparaciones(scr[k], +k, S, G) : null; bien &&= !!guiones[k]; }
    if (bien) r.ini = { S, elegido: e, dibujo: dib, dibujoNuevo: nuevo, rival: riv, guiones, nivel: gi + 4 };
  }
  for (const g of G.dados) {
    const d = scr[g.guion]; if (!d) continue;
    const o = g.huevo ? darHuevo(d, g.huevo) : dar(d);
    if (o >= 0) r.dados[g.id] = o + 2;
  }
  const f = una(a9.d, FOSILES.flatMap(([it]) => [it, 0, _, _])), gm = scr[G.guionMuseo] ? dar(scr[G.guionMuseo], 16564) : -1;
  if (f >= 0 && gm >= 0 && FOSILES.every((x, k) => especieValida(u16(a9.d, f + 4 * k + 2)))) r.fosiles = { tabla: f, nivel: gm + 4 };
  return r;
}

export function leerRegalos4(ctx, { especie, objeto }) {
  const L = localizarRegalos4(ctx), { scr, a9, juego = 'pt' } = ctx, G = JUEGO[juego], out = [];
  if (L.ini) INI.forEach(([id, n], k) => out.push({ id: `${juego}-${id}`, nombre: `Inicial: ${n}`, especie: especie(L.ini.S[k]), nivel: u16(scr[G.guionInicial], L.ini.nivel), objeto: null, inicial: true, sin_objeto: true, nivel_comun: 'iniciales' }));
  for (const g of G.dados) {
    const o = L.dados[g.id]; if (o == null) continue;
    const d = scr[g.guion];
    out.push(g.huevo ? { id: `${juego}-${g.id}`, nombre: g.nombre, especie: especie(u16(d, o)), nivel: 1, huevo: true, sin_nivel: true }
      : { id: `${juego}-${g.id}`, nombre: g.nombre, especie: especie(u16(d, o)), nivel: u16(d, o + 2), objeto: u16(d, o + 4) ? objeto(u16(d, o + 4)) : null });
  }
  if (L.fosiles) FOSILES.forEach(([, p, f], k) => out.push({ id: `${juego}-fosil-${p.toLowerCase()}`, nombre: `${p} del ${f} (Museo Minero, Ciudad Pirita)`, especie: especie(u16(a9.d, L.fosiles.tabla + 4 * k + 2)), nivel: u16(scr[G.guionMuseo], L.fosiles.nivel), objeto: null, sin_objeto: true, nivel_comun: 'fosiles' }));
  return out;
}

/** C: codigoNDS; scr: guiones (se modifican); textos: { banco(n) → bytes, poner(n, bytes), ancho(código) → píxeles }; tipo(id) → primer tipo */
export function escribirRegalos4({ C, scr, textos, nEspecies = 412, nCategorias = 711, juego = 'pt' }, base, editado, { ixEsp, ixObj, tipo }) {
  const cambios = [], noAplicados = [], G = JUEGO[juego], O = OV_ELECCION[juego];
  const bR = new Map((base ?? []).map(x => [x.id, x]));
  const cambia = (editado ?? []).filter(x => { const b = bR.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (!cambia.length) return { cambios, noAplicados, guiones: false };
  const ov = C.overlay(O), a9 = { d: C.arm9(), ram: C.base9 }, L = localizarRegalos4({ a9, ov, scr, juego });
  let guiones = false;
  const w = (k, o, v) => { scr[k][o] = v & 255; scr[k][o + 1] = v >> 8; guiones = true; };
  const num = x => { const s = ixEsp(x.especie); if (!especieValida(s)) throw new Error(`«${x.especie}» no existe en este juego`); return s; };
  const nivelBien = x => { if (!(Number.isInteger(x.nivel) && x.nivel >= 1 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 1 y 100'); };
  const quitarFin = c => (c.at(-1) === 0xffff ? c.slice(0, -1) : c);
  // Niveles comunes: gana el que se haya cambiado
  const comun = {};
  for (const x of cambia) if (x.nivel_comun && x.nivel !== bR.get(x.id).nivel) comun[x.nivel_comun] ??= x.nivel;
  const nivelar = (x, k, o) => { const n = comun[x.nivel_comun]; if (n == null) return; nivelBien({ nivel: n }); w(k, o, n); if (x.nivel !== n) noAplicados.push(`${x.nombre}: comparte nivel con los demás de su grupo; se queda en ${n}.`); };

  // ---- Iniciales: se escriben los tres a la vez
  const ini = cambia.filter(x => x.inicial);
  if (ini.length) try {
    if (!L.ini) throw new Error('no se encuentran en la ROM');
    const I = L.ini, S = [...I.S];
    for (const x of ini) S[INI.findIndex(([id]) => `${juego}-${id}` === x.id)] = num(x);
    if (S.some((v, k) => v !== I.S[k])) {
      const dir = o => ov.ram + o, dir9 = o => a9.ram + o;
      C.poner(O, dir(I.elegido + ELEGIDO.length), b32(S));
      if (!I.dibujoNuevo) {
        // for (k = 0; k < 3; k++) dibujar(&dibujos[k], app, elegido(k))
        const q = dir(I.dibujo), dibujar = destinoBL(ov.d, I.dibujo + 10, q + 10);
        C.poner(O, q, [...b16([0x2400, 0x1c20]), ...blThumb(q + 4, dir(I.elegido)), ...b16([0x1c02, 0x2081, 0x0080, 0x00a1, 0x1840, 0x1828, 0x1c29]), ...blThumb(q + 0x16, dibujar), ...b16([0x1c64, 0x2c03, 0xdbf0, 0x46c0, 0x46c0, 0x46c0, 0x46c0, 0x46c0])]);
      }
      { // rival(x): S0→S1, S1→S2, lo demás→S0; acompañante(x) = rival(rival(x))
        const o = I.rival, q = dir9(o), paso = q + 0x10, leer = [...a9.d.subarray(o + 4, o + 8)], leer2 = [...a9.d.subarray(o + 0x2c, o + 0x30)];
        C.poner(null, q, [
          ...b16([0xb508, 0x4912]), ...leer, ...blThumb(q + 8, paso), ...b16([0xbd08, 0x46c0]),
          ...b16([0x4a0c, 0x490b, 0x4288, 0xd003, 0x4290, 0x4a0b, 0xd000, 0x1c0a, 0x1c10, 0x4770, 0x46c0, 0x46c0]),
          ...b16([0xb508, 0x4908]), ...leer2, ...blThumb(q + 0x30, paso), ...blThumb(q + 0x34, paso), ...b16([0xbd08, 0x46c0, 0x46c0, 0x46c0]),
          ...b32([...S, 0x4030]),
        ]);
      }
      for (const [k, l] of Object.entries(I.guiones)) l.forEach((o, i) => w(k, o, S[G.comparar[k][i]]));
      // «¡Pokémon Hojita TURTWIG!»: lo que va en color se escribe de nuevo con el tipo y el nombre del Pokémon
      const t = abrirTextos4(textos.banco(G.textoEleccion)), nom = abrirTextos4(textos.banco(nEspecies)).l, cat = abrirTextos4(textos.banco(nCategorias)).l;
      let mal = false;
      S.forEach((s, k) => {
        if (s === I.S[k]) return;
        const c = t.l[k + 1], a = c.findIndex((v, i) => v === 0xfffe && c[i + 1] === 0xff00), z = c.findIndex((v, i) => i > a && v === 0xfffe && c[i + 1] === 0xff00);
        if (a < 0 || z < 0) { mal = true; return; }
        t.l[k + 1] = [...c.slice(0, a + 3), COLOR[tipo(s)] ?? c[a + 3], ...quitarFin(cat[s]), 0x1de, ...quitarFin(nom[s]), ...c.slice(z)];
      });
      textos.poner(G.textoEleccion, cerrarTextos4(t));
      if (mal) noAplicados.push('Iniciales: la frase de la pantalla de elección no es la esperada y se queda como estaba.');
    }
    for (const x of ini) nivelar(x, G.guionInicial, I.nivel);
    for (const x of ini) cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`Iniciales: ${e.message}.`); }

  // ---- Regalos, huevos y fósiles
  for (const x of cambia) if (!x.inicial) try {
    const b = bR.get(x.id), f = FOSILES.findIndex(([, p]) => `${juego}-fosil-${p.toLowerCase()}` === x.id);
    if (f >= 0) {
      if (!L.fosiles) throw new Error('no se encuentra en la ROM');
      const s = num(x);
      if (x.especie !== b.especie) C.poner(null, a9.ram + L.fosiles.tabla + 4 * f + 2, b16([s]));
      nivelar(x, G.guionMuseo, L.fosiles.nivel);
    } else {
      const g = G.dados.find(y => `${juego}-${y.id}` === x.id), o = g && L.dados[g.id];
      if (o == null) throw new Error('no se encuentra en la ROM');
      const s = num(x), viejo = u16(scr[g.guion], o);
      let it = null;
      if (!g.huevo) { nivelBien(x); it = x.objeto ? ixObj(x.objeto) : 0; if (it == null) throw new Error(`el objeto «${x.objeto}» no existe en este juego`); }
      w(g.guion, o, s);
      if (!g.huevo) { w(g.guion, o + 2, x.nivel); w(g.guion, o + 4, it); }
      if (g.textos && s !== viejo) { // el nombre, en las frases de esa casa
        const t = abrirTextos4(textos.banco(g.textos)), nom = abrirTextos4(textos.banco(nEspecies)).l, de = quitarFin(nom[viejo]), a = quitarFin(nom[s]);
        t.l = cambiarNombre4(t.l, [[de, a]], textos.ancho);
        textos.poner(g.textos, cerrarTextos4(t));
      }
    }
    cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  return { cambios, noAplicados, guiones };
}

function destinoBL(d, o, dir) {
  const a = u16(d, o), b = u16(d, o + 2);
  if (a >> 11 !== 0x1e || b >> 11 !== 0x1f) throw new Error('la pantalla de elección no es la esperada');
  let v = ((a & 0x7ff) << 12) | ((b & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000;
  return dir + 4 + v;
}

/** Cambia nombres en todas las frases de un banco. pares: [[códigos de antes, códigos de ahora]…] */
export function cambiarNombre4(l, pares, ancho) {
  const ps = pares.filter(([de, a]) => de.length && String(de) !== String(a)).sort((x, y) => y[0].length - x[0].length);
  return l.map(c => {
    const r = []; let hay = false;
    for (let i = 0; i < c.length;) { const p = ps.find(([de]) => de.every((v, k) => c[i + k] === v)); if (p) { r.push(...p[1]); i += p[0].length; hay = true; } else r.push(c[i++]); }
    return hay ? ajustarLineas(r, ancho) : r;
  });
}

/** Si una frase ya no cabe en el cuadro (216 píxeles), reparte de nuevo sus líneas; las que pasan de dos suben solas */
export function ajustarLineas(c, ancho, max = 216) {
  const fin = c.at(-1) === 0xffff, trozos = [[]];
  // fichas: un carácter o una orden completa (0xFFFE, orden, n, datos…), que no ocupa sitio
  for (let i = 0; i < c.length - (fin ? 1 : 0);) {
    if (c[i] === 0x25bc) { trozos.push([]); i++; continue; }
    const n = c[i] === 0xfffe ? 3 + (c[i + 2] ?? 0) : 1;
    trozos.at(-1).push(c.slice(i, i + n)); i += n;
  }
  const w = f => (f.length > 1 || f[0] >= 0xe000 ? 0 : ancho(f[0])), W = l => l.reduce((t, f) => t + w(f), 0);
  const salto = f => f.length === 1 && (f[0] === 0xe000 || f[0] === 0x25bd);
  const partir = (l, es) => l.reduce((r, f) => { if (es(f)) r.push([]); else r.at(-1).push(f); return r; }, [[]]);
  const res = trozos.map(t => {
    if (partir(t, salto).every(l => W(l) <= max)) return t.flat();
    const acaba = t.length && salto(t.at(-1)) ? t.pop() : null, lineas = [];
    for (const p of partir(t, f => salto(f) || (f.length === 1 && f[0] === 0x1de))) {
      const u = lineas.at(-1);
      if (u && W(u) + ancho(0x1de) + W(p) <= max) u.push([0x1de], ...p); else lineas.push(p);
    }
    return [...lineas.flatMap((l, i) => [...(i ? [i === 1 ? 0xe000 : 0x25bd] : []), ...l.flat()]), ...(acaba ?? [])];
  });
  return [...res.flatMap((x, i) => (i ? [0x25bc, ...x] : x)), ...(fin ? [0xffff] : [])];
}
