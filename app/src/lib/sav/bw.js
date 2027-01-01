// Partidas de Pokémon Negro/Blanco y, desde la v2.06, Negro 2/Blanco 2 (.sav de 512 KB). Cajas, equipo, entrenador y mochila están en el mismo sitio en
// los cuatro juegos; cambian los bloques con suma de control, la tabla de sumas, el dinero y dónde empieza la copia de respaldo.
import { descifrar, cifrar, leerCampos, textoUTF16, aJuego, rd16, rd32, wr16 } from './pk5.js';

const EQUIPO = 0x18e00, CAJAS = 0x400, ENTRENADOR = 0x19400, CAJAS_VISIBLES = 0x3dd;

export function crc16(d, off, len) {
  let c = 0xffff;
  for (let i = off; i < off + len; i++) {
    c ^= d[i] << 8;
    for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}

export function leerSavBW(buf) {
  const s = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (s.length < 0x80000) throw new Error('Este archivo no es una partida de Negro, Blanco, Negro 2 o Blanco 2: ocupa ' + Math.round(s.length / 1024).toLocaleString('es-ES') + ' KB y debería ocupar 512 KB.');
  const avisos = [], f = formatoDe(s);
  if (!f) throw new Error('Esta partida no es de Negro, Blanco, Negro 2 ni Blanco 2, o está dañada. No se puede editar con seguridad.');
  const DINERO = f.dinero;
  if (crc16(s, EQUIPO, 0x534) !== rd16(s, EQUIPO + 0x534 + 2)) avisos.push('La suma de control del equipo no coincide: puede que la partida esté dañada.');
  const entrenador = {
    nombre: textoUTF16(s, ENTRENADOR + 4, 8), tid: rd16(s, ENTRENADOR + 0x14), sid: rd16(s, ENTRENADOR + 0x16), chica: !!(s[ENTRENADOR + 0x21] & 1),
    dinero: rd32(s, DINERO), medallas: [...Array(8)].map((_, i) => !!(s[DINERO + 4] & (1 << i))).filter(Boolean).length,
  };
  const n = Math.min(6, rd32(s, EQUIPO + 4));
  const equipo = [];
  for (let i = 0; i < n; i++) {
    const off = EQUIPO + 8 + i * 220;
    equipo.push({ lugar: { tipo: 'equipo', i }, off, ...leerCampos(descifrar(s.subarray(off, off + 220))) });
  }
  const cajas = [];
  for (let b = 0; b < 24; b++) {
    const nombre = textoUTF16(s, 4 + b * 0x28, 20) || `Caja ${b + 1}`;
    const pk = [];
    for (let k = 0; k < 30; k++) {
      const off = CAJAS + b * 0x1000 + k * 136;
      const datos = s.subarray(off, off + 136);
      if (datos.every(x => x === 0)) continue;
      const c = leerCampos(descifrar(datos));
      if (!c.especie) continue; // hueco vacío
      pk.push({ lugar: { tipo: 'caja', caja: b, i: k }, off, ...c });
    }
    cajas.push({ nombre, pokemon: pk });
  }
  const sumasMal = comprobarSumas(s);
  if (sumasMal.length) avisos.push('Algunas sumas de control de la partida no coinciden; al guardar se recalculan las de los datos que cambies.');
  return { entrenador, equipo, cajas, mochila: leerMochila(s), avisos, sumasMal, juego: f.clave, maxObjeto: f.maxObjeto };
}

// Bloques con suma de control (orden de la tabla en 0x23F00)
// Tabla de bloques de Negro/Blanco (offset, longitud); la suma va en offset+longitud+2 y en 0x23F00+2*índice.
// Fuente de las posiciones: documentación de la estructura de partidas de Project Pokémon / PKHeX (datos, no código).
const BLOQUES_BW = [[0, 0x3e0], ...Array.from({ length: 24 }, (_, b) => [CAJAS + b * 0x1000, 0xff0]), [0x18400, 0x9c0], [EQUIPO, 0x534], [ENTRENADOR, 0x68],
  [0x19500, 0x9c], [0x19600, 0x1338], [0x1aa00, 0x7c4], [0x1b200, 0xd54], [0x1c000, 0x2c], [0x1c100, 0x658], [0x1c800, 0xa94], [0x1d300, 0x1ac],
  [0x1d500, 0x3ec], [0x1d900, 0x5c], [0x1da00, 0x1e0], [0x1dc00, 0xa8], [0x1dd00, 0x460], [0x1e200, 0x1400], [0x1f700, 0x2a4], [0x1fa00, 0x2dc],
  [0x1fd00, 0x34c], [0x20100, 0x3ec], [0x20500, 0xf8], [0x20600, 0x2fc], [0x20900, 0x94], [0x20a00, 0x35c], [0x20e00, 0x1cc], [0x21000, 0x168],
  [0x21200, 0xec], [0x21300, 0x1b0], [0x21500, 0x1c], [0x21600, 0x4d4], [0x21b00, 0x34], [0x21c00, 0x3c], [0x21d00, 0x1ac], [0x21f00, 0xb90],
  [0x22b00, 0x9c], [0x22c00, 0x850], [0x23500, 0x28], [0x23600, 0x284], [0x23900, 0x10], [0x23a00, 0x5c], [0x23b00, 0x16c], [0x23d00, 0x40], [0x23e00, 0xfc]];
// Negro 2/Blanco 2: deducidos de partidas propias, comparando cada zona con su suma (pruebas/ds/bloques-b2w2.mjs)
const BLOQUES_B2W2 = [[0, 0x3e0], ...Array.from({ length: 24 }, (_, b) => [CAJAS + b * 0x1000, 0xff0]), [0x18400, 0x9ec], [EQUIPO, 0x534], [ENTRENADOR, 0xb0],
  [0x19500, 0xa8], [0x19600, 0x1338], [0x1aa00, 0x7c4], [0x1b200, 0xd54], [0x1c000, 0x94], [0x1c100, 0x658], [0x1c800, 0xa94], [0x1d300, 0x1ac], [0x1d500, 0x3ec], [0x1d900, 0x5c], [0x1da00, 0x1e0], [0x1dc00, 0xa8],
  [0x1dd00, 0x460], [0x1e200, 0x1400], [0x1f700, 0x2a4], [0x1fa00, 0xe0], [0x1fb00, 0x34c], [0x1ff00, 0x4e0], [0x20400, 0xf8], [0x20500, 0x2fc], [0x20800, 0x94], [0x20900, 0x35c], [0x20d00, 0x1d4], [0x20f00, 0x1e0],
  [0x21100, 0xf0], [0x21200, 0x1b4], [0x21400, 0x4dc], [0x21900, 0x34], [0x21a00, 0x3c], [0x21b00, 0x1ac], [0x21d00, 0xb90], [0x22900, 0xac], [0x22a00, 0x850], [0x23300, 0x284], [0x23600, 0x10], [0x23700, 0xa8],
  [0x23800, 0x16c], [0x23a00, 0x80], [0x23b00, 0xfc], [0x23c00, 0x16a8], [0x25300, 0x498], [0x25800, 0x60], [0x25900, 0xfc], [0x25a00, 0x3e4], [0x25e00, 0xf0]];
const B_MOCHILA = 25;
const bloqueDe = (f, off) => f.bloques.findIndex(b => b[0] === off);
/** maxObjeto: el último objeto que existe en el juego */
export const FORMATOS = {
  bw: { clave: 'bw', nombre: 'Negro y Blanco', oficial: 'negro-blanco', bloques: BLOQUES_BW, tabla: 0x23f00, tamTabla: 0x8c, respaldo: 0x24000, dinero: 0x21200, maxObjeto: 626 },
  b2w2: { clave: 'b2w2', nombre: 'Negro 2 y Blanco 2', oficial: 'negro2-blanco2', bloques: BLOQUES_B2W2, tabla: 0x25f00, tamTabla: 0x94, respaldo: 0x26000, dinero: 0x21100, maxObjeto: 638 },
};
const malas = (s, f) => { const mal = []; f.bloques.forEach(([off, len], i) => { const c = crc16(s, off, len); if (c !== rd16(s, off + len + 2) || c !== rd16(s, f.tabla + 2 * i)) mal.push(i); }); if (!tablaBien(s, f)) mal.push('tabla'); return mal; };
const tablaBien = (s, f) => crc16(s, f.tabla, f.tamTabla) === rd16(s, f.tabla + f.tamTabla + 0xe);
/** De qué juegos es la partida: por su tabla de sumas y, si está dañada, por los bloques que sí cuadran (con más de tres mal, ninguno) */
export function formatoDe(s) {
  const fs = Object.values(FORMATOS), bien = fs.filter(f => tablaBien(s, f));
  return (bien.length === 1 ? bien : fs).find(f => malas(s, f).length <= 3) ?? null;
}
// Al escribir, la partida ya se ha reconocido al abrirla: basta con la tabla
const formatoRapido = s => Object.values(FORMATOS).find(f => tablaBien(s, f)) ?? formatoDe(s) ?? FORMATOS.bw;
const respaldar = (s, f) => s.copyWithin(f.respaldo, 0, f.respaldo);

function actualizarBloque(s, i, f) {
  const [off, len] = f.bloques[i];
  const c = crc16(s, off, len);
  wr16(s, off + len + 2, c);
  wr16(s, f.tabla + 2 * i, c);
  wr16(s, f.tabla + f.tamTabla + 0xe, crc16(s, f.tabla, f.tamTabla));
}

/** Devuelve una copia del .sav con el Pokémon (descifrado) escrito en su lugar y todas las sumas al día. */
export function escribirPokemon(buf, lugar, plano) {
  const s = new Uint8Array(buf), f = formatoRapido(s);
  const cif = cifrar(plano);
  let off, bloque;
  if (lugar.tipo === 'equipo') { off = EQUIPO + 8 + lugar.i * 220; bloque = 26; }
  else { off = CAJAS + lugar.caja * 0x1000 + lugar.i * 136; bloque = 1 + lugar.caja; }
  s.set(cif.subarray(0, lugar.tipo === 'equipo' ? 220 : 136), off);
  actualizarBloque(s, bloque, f);
  respaldar(s, f);
  return s;
}

export const comprobarSumas = s => malas(s, formatoRapido(s));

export function plano(buf, lugar) {
  const s = buf;
  const off = lugar.tipo === 'equipo' ? EQUIPO + 8 + lugar.i * 220 : CAJAS + lugar.caja * 0x1000 + lugar.i * 136;
  return descifrar(s.subarray(off, off + (lugar.tipo === 'equipo' ? 220 : 136)));
}

// ---------- mochila y dinero
const MOCHILA = 0x18400;
export const BOLSILLOS = [
  { id: 'objetos', nombre: 'Objetos', off: 0x000, huecos: 310, max: 999 },
  { id: 'medicinas', nombre: 'Medicinas', off: 0x7d8, huecos: 48, max: 999 },
  { id: 'mt', nombre: 'MT y MO', off: 0x624, huecos: 109, max: 999 },
  { id: 'bayas', nombre: 'Bayas', off: 0x898, huecos: 64, max: 999 },
  { id: 'clave', nombre: 'Objetos clave', off: 0x4d8, huecos: 83, max: 999 },
];
export const DINERO_MAX = 9999999; // v2.06: el tope de 5.ª (visto en las fichas de entrenador)

export function leerMochila(s) {
  return BOLSILLOS.map(b => {
    const items = [];
    for (let i = 0; i < b.huecos; i++) {
      const o = MOCHILA + b.off + i * 4, ind = rd16(s, o), n = rd16(s, o + 2);
      if (ind) items.push({ indice: ind, cantidad: n });
    }
    return { ...b, items };
  });
}

/** Escribe la mochila completa (lista de bolsillos con items) y actualiza sumas. */
export function escribirMochila(buf, bolsillos) {
  const s = new Uint8Array(buf), f = formatoRapido(s);
  for (const b of bolsillos) {
    const def = BOLSILLOS.find(x => x.id === b.id);
    if (b.items.length > def.huecos) throw new Error(`${def.nombre}: máximo ${def.huecos} objetos distintos.`);
    for (let i = 0; i < def.huecos; i++) {
      const o = MOCHILA + def.off + i * 4, it = b.items[i];
      wr16(s, o, it ? it.indice : 0); wr16(s, o + 2, it ? it.cantidad : 0);
    }
  }
  actualizarBloque(s, B_MOCHILA, f);
  respaldar(s, f);
  return s;
}

export function escribirDinero(buf, cantidad) {
  if (!Number.isInteger(cantidad) || cantidad < 0 || cantidad > DINERO_MAX) throw new Error(`El dinero debe estar entre 0 y ${DINERO_MAX}.`);
  const s = new Uint8Array(buf), f = formatoRapido(s);
  for (let i = 0; i < 4; i++) s[f.dinero + i] = (cantidad >>> (8 * i)) & 0xff;
  actualizarBloque(s, bloqueDe(f, f.dinero), f);
  respaldar(s, f);
  return s;
}

// ---------- crear Pokémon
export function huecosCaja(s, caja) {
  const libres = [];
  for (let k = 0; k < 30; k++) {
    const off = CAJAS + caja * 0x1000 + k * 136;
    const d = s.subarray(off, off + 136);
    if (d.every(x => x === 0) || rd16(descifrar(d), 0x08) === 0) libres.push(k);
  }
  return libres;
}
export const tamEquipo = s => Math.min(6, rd32(s, EQUIPO + 4));

/** Añade un Pokémon (descifrado, 220 bytes) al final del equipo. */
export function anadirAlEquipo(buf, plano220) {
  const s = new Uint8Array(buf), f = formatoRapido(s);
  const n = tamEquipo(s);
  if (n >= 6) throw new Error('El equipo ya tiene 6 Pokémon.');
  s.set(cifrar(plano220), EQUIPO + 8 + n * 220);
  s[EQUIPO + 4] = n + 1; s[EQUIPO + 5] = 0; s[EQUIPO + 6] = 0; s[EQUIPO + 7] = 0;
  actualizarBloque(s, 26, f);
  respaldar(s, f);
  return { buf: s, lugar: { tipo: 'equipo', i: n } };
}

// ---------- v2.05: llenar cajas de Huevos
export const cajasVacias = s => Array.from({ length: 24 }, (_, b) => b).filter(b => huecosCaja(s, b).length === 30);
/** Datos del entrenador que van en los Pokémon que recibe */
export const datosEntrenador = s => ({ tid: rd16(s, ENTRENADOR + 0x14), sid: rd16(s, ENTRENADOR + 0x16), idioma: s[ENTRENADOR + 0x1e], version: s[ENTRENADOR + 0x1f], chica: !!(s[ENTRENADOR + 0x21] & 1), nombreCrudo: s.slice(ENTRENADOR + 4, ENTRENADOR + 0x14) });
/** Vacía una caja que solo tiene Huevos (para volver a llenarla) */
export function vaciarCajaHuevos(buf, caja) {
  const s = new Uint8Array(buf), f = formatoRapido(s), hueco = cifrar(new Uint8Array(136)), libres = new Set(huecosCaja(s, caja));
  for (let k = 0; k < 30; k++) if (!libres.has(k) && !leerCampos(plano(s, { tipo: 'caja', caja, i: k })).huevo) throw new Error('En esa caja hay Pokémon que no son Huevos.');
  for (let k = 0; k < 30; k++) s.set(hueco, CAJAS + caja * 0x1000 + k * 136);
  actualizarBloque(s, 1 + caja, f); respaldar(s, f);
  return s;
}
/** Escribe cajas enteras: [{ caja, pk: [30 Pokémon descifrados] }]. Solo en cajas vacías. El PC enseña 8, 16 o 24 cajas: si se usa una que aún no se ve, se abre su grupo */
export function escribirCajas(buf, lista) {
  const s = new Uint8Array(buf), f = formatoRapido(s), vacias = new Set(cajasVacias(s));
  for (const { caja, pk } of lista) {
    if (!vacias.delete(caja)) throw new Error(`La caja ${caja + 1} no está vacía.`);
    pk.forEach((d, i) => s.set(cifrar(d).subarray(0, 136), CAJAS + caja * 0x1000 + i * 136));
    actualizarBloque(s, 1 + caja, f);
  }
  const ver = Math.min(24, Math.ceil((Math.max(-1, ...lista.map(x => x.caja)) + 1) / 8) * 8);
  if (s[CAJAS_VISIBLES] < ver) { s[CAJAS_VISIBLES] = ver; actualizarBloque(s, 0, f); }
  respaldar(s, f);
  return s;
}

// ---------- v2.06: organizar equipo y cajas
const MAX_NOMBRE_CAJA = 8;
/** Cambia el nombre de una caja */
export function nombrarCaja(buf, caja, nombre) {
  const n = [...nombre.trim()]; if (!n.length) throw new Error('Escribe un nombre para la caja.'); if (n.length > MAX_NOMBRE_CAJA) throw new Error(`El nombre de una caja admite como máximo ${MAX_NOMBRE_CAJA} caracteres.`);
  const s = new Uint8Array(buf), f = formatoRapido(s), o = 4 + caja * 0x28;
  for (let i = 0; i < 20; i++) wr16(s, o + i * 2, i < n.length ? aJuego(n[i]) : i === n.length ? 0xffff : 0);
  actualizarBloque(s, 0, f); respaldar(s, f);
  return s;
}
const vacio = (s, l) => (l.tipo === 'equipo' ? l.i >= tamEquipo(s) : rd16(plano(s, l), 0x08) === 0);
const esHuevo = d => !!(rd32(d, 0x38) & 0x40000000), CARTAS = [137, 148];
const clonar = s => Array.from({ length: tamEquipo(s) }, (_, i) => plano(s, { tipo: 'equipo', i }));
/** Escribe cambios en equipo y cajas de una vez. equipo: lista de Pokémon de 220 bytes (o null, sin tocar); cajas: [[lugar, Pokémon o null]] */
function escribirLugares(buf, equipo, cajas) {
  const s = new Uint8Array(buf), f = formatoRapido(s);
  if (equipo) {
    if (equipo.length > 6) throw new Error('El equipo ya tiene 6 Pokémon.');
    if (!equipo.some(d => !esHuevo(d))) throw new Error('En el equipo tiene que quedar al menos un Pokémon que no sea un Huevo.');
    const hueco = cifrar(new Uint8Array(220));
    for (let i = 0; i < 6; i++) s.set(equipo[i] ? cifrar(equipo[i]) : hueco, EQUIPO + 8 + i * 220);
    s.set([equipo.length, 0, 0, 0], EQUIPO + 4); actualizarBloque(s, 26, f);
  }
  const hueco = cifrar(new Uint8Array(136)); let ultima = -1;
  for (const [l, d] of cajas) { s.set(d ? cifrar(d.subarray(0, 136)) : hueco, CAJAS + l.caja * 0x1000 + l.i * 136); if (d) ultima = Math.max(ultima, l.caja); }
  for (const c of new Set(cajas.map(([l]) => l.caja))) actualizarBloque(s, 1 + c, f);
  const ver = Math.min(24, Math.ceil((ultima + 1) / 8) * 8);
  if (s[CAJAS_VISIBLES] < ver) { s[CAJAS_VISIBLES] = ver; actualizarBloque(s, 0, f); }
  respaldar(s, f);
  return s;
}
const aCaja = d => { const o = rd16(d, 0x0a); if (o >= CARTAS[0] && o <= CARTAS[1]) throw new Error('Ese Pokémon lleva una carta. Quítasela en el juego antes de dejarlo en una caja.'); return d.subarray(0, 136); };
/**
 * Lleva un Pokémon a otro lugar; si hay otro, se intercambian. completar(d): de 136 a 220 bytes, con nivel y estadísticas (para entrar en el equipo).
 * Devuelve { buf, lugar } con el lugar donde ha quedado (el equipo no deja huecos en medio).
 */
export function moverPk(buf, de, a, completar) {
  if (vacio(buf, de)) throw new Error('Ahí no hay ningún Pokémon.');
  if (de.tipo === a.tipo && de.i === a.i && de.caja === a.caja) return { buf, lugar: de };
  const E = clonar(buf), x = plano(buf, de), y = vacio(buf, a) ? null : plano(buf, a), cajas = [];
  let lugar = a;
  if (de.tipo === 'equipo' && a.tipo === 'equipo') { if (y) { E[de.i] = y; E[a.i] = x; } else { E.splice(de.i, 1); E.push(x); lugar = { tipo: 'equipo', i: E.length - 1 }; } }
  else if (de.tipo === 'caja' && a.tipo === 'caja') cajas.push([a, x], [de, y]);
  else if (de.tipo === 'caja') { if (y) { E[a.i] = completar(x); cajas.push([de, aCaja(y)]); } else { E.push(completar(x)); cajas.push([de, null]); lugar = { tipo: 'equipo', i: E.length - 1 }; } }
  else { cajas.push([a, aCaja(x)]); if (y) E[de.i] = completar(y); else E.splice(de.i, 1); }
  return { buf: escribirLugares(buf, de.tipo === 'equipo' || a.tipo === 'equipo' ? E : null, cajas), lugar };
}
export function soltarPk(buf, l) {
  if (l.tipo === 'caja') return escribirLugares(buf, null, [[l, null]]);
  const E = clonar(buf); E.splice(l.i, 1); return escribirLugares(buf, E, []);
}
/** Primer hueco, empezando por la caja que se está viendo */
export function primerHueco(s, caja = 0) {
  for (let k = 0; k < 24; k++) { const c = (caja + k) % 24, h = huecosCaja(s, c)[0]; if (h != null) return { tipo: 'caja', caja: c, i: h }; }
  throw new Error('No queda ningún hueco en las cajas.');
}
/** Deja un Pokémon (descifrado) en el primer hueco a partir de la caja dada */
export function dejarPk(buf, d, caja) { const lugar = primerHueco(buf, caja); return { buf: escribirLugares(buf, null, [[lugar, aCaja(d)]]), lugar }; }
