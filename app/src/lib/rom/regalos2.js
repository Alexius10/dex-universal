// Pokémon iniciales y regalos de Cristal (scripts del juego, pret/pokecrystal):
// - givepoke = 0x2D, especie, nivel, objeto, entrenador (0/1); giveegg = 0x2E, especie, nivel.
// - En la elección de inicial, antes del givepoke van pokepic (0x56, especie), cry (0x84, especie u16) y
//   getmonname (0x40, especie, búfer): se cambian también para que la imagen y el grito coincidan.
// Solo se incluyen los regalos cuyo script se ha encontrado exactamente; los que da el código del juego
// (Shuckle, Huevo Raro) y el Spearow de Kenya (su recado depende de la especie) no se tocan.

import { esOroPlata, cmd2 } from './familia2.js';

// op: firma en Oro y Plata si es distinta (null: no está en esos juegos)
const REGALOS = [
  { id: 'cr-inicial-1', nombre: 'Inicial: la Poké Ball de la izquierda (Cyndaquil)', firma: [0x2d, 0x9b, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-inicial-2', nombre: 'Inicial: la Poké Ball del centro (Totodile)', firma: [0x2d, 0x9e, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-inicial-3', nombre: 'Inicial: la Poké Ball de la derecha (Chikorita)', firma: [0x2d, 0x98, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-huevo-togepi', nombre: 'Huevo del Sr. Pokémon (Togepi)', firma: [0x2e, 0xaf, 0x05], huevo: true },
  { id: 'cr-regalo-eevee', nombre: 'Eevee de Bill (Ciudad Trigal)', firma: [0x86, 0x2d, 0x85, 0x14, 0x00, 0x00], op: [0x85, 0x2d, 0x85, 0x14, 0x00, 0x00], desp: 1 },
  { id: 'cr-regalo-tyrogue', nombre: 'Tyrogue del Rey Karateka (Mt. Mortero)', firma: [0x86, 0x2d, 0xec, 0x0a, 0x00, 0x00], op: [0x85, 0x2d, 0xec, 0x0a, 0x00, 0x00], desp: 1 },
  { id: 'cr-regalo-dratini', nombre: 'Dratini de la Guarida Dragón', firma: [0x86, 0x2d, 0x93, 0x0f, 0x00, 0x00], op: null, desp: 1 },
];

function buscar(d, firma) {
  const out = [];
  for (let i = 0; i + firma.length <= d.length; i++) {
    let ok = true;
    for (let k = 0; k < firma.length && ok; k++) ok = d[i + k] === firma[k];
    if (ok) out.push(i);
  }
  return out;
}

// v0.70: las firmas llevan la especie y el nivel originales, así que en una ROM con regalos ya cambiados no se encontraban (no
// se podían volver a editar en un hack sobre otro). Al escribir regalos se guarda una tabla con sus posiciones, con la marca
// «FRGL1» en el espacio libre del banco 0x7D: n, y por regalo índice, posición (3 bytes), n.º de referencias y referencias.
const MARCA = [0x46, 0x52, 0x47, 0x4c, 0x31]; // FRGL1
const BANCO_TABLA = 0x7d;
function tablaGuardada(d) {
  const h = buscar(d, MARCA);
  if (h.length !== 1) return null;
  let q = h[0] + MARCA.length;
  const n = d[q++], r = [];
  const u24 = () => { const v = d[q] | (d[q + 1] << 8) | (d[q + 2] << 16); q += 3; return v; };
  for (let k = 0; k < n; k++) {
    const g = REGALOS[d[q++]], o = u24(), nr = d[q++], refs = [];
    for (let j = 0; j < nr; j++) refs.push(u24());
    if (!g || ![0x2d, 0x2e].includes(d[o]) || refs.some(x => x >= d.length)) return null;
    r.push({ ...g, o, refs });
  }
  return { r, pos: h[0] };
}

/** Posiciones de cada regalo (solo los que aparecen exactamente una vez, o los de la tabla guardada por Fragua) */
export function localizarRegalos2(d) {
  const t = tablaGuardada(d);
  if (t) return t.r;
  const r = [], esOP = esOroPlata(d), PIC = cmd2(d, 0x56), CRY = cmd2(d, 0x84);
  for (const g of REGALOS) {
    const firma = esOP && g.op !== undefined ? g.op : g.firma;
    if (!firma) continue;
    const h = buscar(d, firma);
    if (h.length !== 1) continue;
    const o = h[0] + (g.desp ?? 0);
    // Referencias a la especie en la escena de elección del inicial (pokepic, cry, getmonname), hasta 80 bytes antes
    const refs = [];
    if (g.inicial) {
      const sp = d[o + 1];
      for (let i = o - 80; i < o; i++) {
        if (d[i] === PIC && d[i + 1] === sp) refs.push(i + 1);
        else if ((d[i] === CRY || d[i] === 0x40) && d[i + 1] === sp && d[i + 2] === 0x00) refs.push(i + 1);
      }
    }
    r.push({ ...g, o, refs });
  }
  return r;
}

export function leerRegalos2(d, { especie, objeto }) {
  return localizarRegalos2(d).map(g => ({
    id: g.id, nombre: g.nombre, especie: especie(d[g.o + 1]), nivel: d[g.o + 2],
    ...(g.huevo ? { huevo: true } : { objeto: d[g.o + 3] ? objeto(d[g.o + 3]) : null }),
    ...(g.inicial ? { inicial: true } : {}),
  }));
}

export function escribirRegalos2(d, poner, base, editado, { ixEsp, ixObj, reservar }) {
  const cambios = [], noAplicados = [];
  const lista = localizarRegalos2(d);
  const pos = new Map(lista.map(g => [g.id, g]));
  // Tabla de posiciones para poder releerlos (solo si cambia alguno y la ROM aún no la lleva)
  const cambia = (editado ?? []).some(x => { const b = (base ?? []).find(y => y.id === x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (cambia && reservar && !tablaGuardada(d) && lista.length) {
    const t = [...MARCA, lista.length];
    const b24 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255];
    for (const g of lista) t.push(REGALOS.findIndex(x => x.id === g.id), ...b24(g.o), g.refs.length, ...g.refs.flatMap(b24));
    try { poner(reservar(BANCO_TABLA, t.length), t); } catch { /* sin espacio: solo se pierde poder releerlos */ }
  }
  const bR = new Map((base ?? []).map(x => [x.id, x]));
  for (const x of editado ?? []) {
    const b = bR.get(x.id), g = pos.get(x.id);
    if (!b || !g) { noAplicados.push(`${x.nombre}: no se encuentra en la ROM.`); continue; }
    if (JSON.stringify(b) === JSON.stringify(x)) continue;
    try {
      const sp = ixEsp(x.especie);
      if (!(sp >= 1 && sp <= 251)) throw new Error(`«${x.especie}» no existe en este juego`);
      if (!(Number.isInteger(x.nivel) && x.nivel >= 1 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 1 y 100');
      poner(g.o + 1, [sp, x.nivel]);
      if (!g.huevo) { const it = x.objeto ? ixObj(x.objeto) : 0; if (it == null || it > 254) throw new Error(`el objeto «${x.objeto}» no existe en este juego`); poner(g.o + 3, [it]); }
      for (const q of g.refs) poner(q, [sp]);
      cambios.push(`${x.nombre}: cambiado`);
    } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}
