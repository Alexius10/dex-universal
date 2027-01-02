// v2.10: Pokémon de 3.ª generación (80 bytes en caja, 100 en el equipo). Descifrado queda como los .pk3 de PKHeX: los cuatro bloques en orden.
// Lo que cambia frente a los juegos de DS: el número interno de las especies no es el de la Pokédex a partir de la 252; la habilidad no se guarda,
// solo si usa la primera o la segunda de su especie (numHab); no hay marca de mote; y los textos ocupan un byte por letra.
// Fuente: pret/pokeemerald y pret/pokeruby (include/pokemon.h, src/pokemon.c, src/daycare.c), comprobada con partidas de los juegos.
import { rd16, rd32, wr16, wr32, calcularStats, nivelDeExp, umbralGenero, generoDePID } from './pk5.js';
import { generarPID4, naturaleza4 } from './pk4.js';
import { texto3, codificarTexto3 } from '../rom/gba.js';

export const CAJA3 = 80, EQUIPO3 = 100;
const ORDENES = ['ABCD', 'ABDC', 'ACBD', 'ACDB', 'ADBC', 'ADCB', 'BACD', 'BADC', 'BCAD', 'BCDA', 'BDAC', 'BDCA', 'CABD', 'CADB', 'CBAD', 'CBDA', 'CDAB', 'CDBA', 'DABC', 'DACB', 'DBAC', 'DBCA', 'DCAB', 'DCBA'];
const STATS = ['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];
// Número interno de las especies 252 a 386 (Treecko a Deoxys)
const INTERNO3 = [277, 278, 279, 280, 281, 282, 283, 284, 285, 286, 287, 288, 289, 290, 291, 292, 293, 294, 295, 296, 297, 298, 299, 300, 304, 305, 309, 310, 392, 393, 394, 311, 312, 306, 307, 364, 365, 366, 301, 302, 303, 370, 371, 372, 335, 336, 350,
  320, 315, 316, 322, 355, 382, 383, 384, 356, 357, 337, 338, 353, 354, 386, 387, 363, 367, 368, 330, 331, 313, 314, 339, 340, 321, 351, 352, 308, 332, 333, 334, 344, 345, 358, 359, 380, 379, 348, 349, 323, 324, 326, 327, 318, 319, 388, 389, 390, 391,
  328, 329, 385, 317, 377, 378, 361, 362, 369, 411, 376, 360, 346, 347, 341, 342, 343, 373, 374, 375, 381, 325, 395, 396, 397, 398, 399, 400, 401, 402, 403, 407, 408, 404, 405, 406, 409, 410];
/** Número con el que el juego guarda una especie. Los datos leídos de una ROM ya lo traen */
export const numEn = (e, gen) => e.indice_juego ?? (gen === 3 && e.numero > 251 ? INTERNO3[e.numero - 252] : e.numero);

const suma = d => { let s = 0; for (let i = 32; i < CAJA3; i += 2) s = (s + rd16(d, i)) & 0xffff; return s; };
const mezcla = (o, pid, tid) => { const k = (pid ^ tid) >>> 0; for (let i = 32; i < CAJA3; i += 4) wr32(o, i, (rd32(o, i) ^ k) >>> 0); };
export function descifrar3(pk) {
  const c = new Uint8Array(pk), pid = rd32(c, 0), orden = ORDENES[pid % 24]; mezcla(c, pid, rd32(c, 4));
  const d = new Uint8Array(c); for (let i = 0; i < 4; i++) d.set(c.subarray(32 + i * 12, 44 + i * 12), 32 + 'ABCD'.indexOf(orden[i]) * 12); return d;
}
/** Un hueco vacío va a ceros, como lo deja el juego */
export function cifrar3(plano) {
  if (!rd16(plano, 0x20)) { const v = new Uint8Array(plano.length); if (v.length > CAJA3) v[0x55] = 0xff; return v; }
  const p = new Uint8Array(plano), pid = rd32(p, 0), orden = ORDENES[pid % 24]; wr16(p, 0x1c, suma(p));
  const o = new Uint8Array(p); for (let i = 0; i < 4; i++) { const k = 'ABCD'.indexOf(orden[i]); o.set(p.subarray(32 + k * 12, 44 + k * 12), 32 + i * 12); } mezcla(o, pid, rd32(p, 4)); return o;
}
export const texto3sav = (b, o, n) => texto3(b, o, n);
/** Escribe un texto de n bytes, relleno con 0xFF. Con letras que el juego no tiene, avisa */
export function ponerTexto3(d, o, s, n) {
  const t = [...s.replaceAll("'", '’')].slice(0, n), c = codificarTexto3(t.join('')); if (t.some((x, i) => x !== ' ' && !c[i])) throw new Error(`«${s}» tiene alguna letra que este juego no puede escribir.`);
  for (let i = 0; i < n; i++) d[o + i] = c[i] ?? 0xff;
}
export function leerCampos3(d) {
  const pid = rd32(d, 0), tid = rd16(d, 4), sid = rd16(d, 6), w = rd32(d, 0x48), o = rd16(d, 0x46), iv = {}, ev = {}, g = pid & 0xff; STATS.forEach((s, i) => { iv[s] = (w >>> (5 * i)) & 31; ev[s] = d[0x38 + i]; });
  const c = {
    pid, especie: rd16(d, 0x20), objeto: rd16(d, 0x22), tid, sid, exp: rd32(d, 0x24), amistad: d[0x29], numHab: w >>> 31, habOculta: false, idioma: d[0x12], ev, iv,
    movimientos: [0, 1, 2, 3].map(i => rd16(d, 0x2c + i * 2)), pp: [0, 1, 2, 3].map(i => d[0x34 + i]), ppMas: [0, 1, 2, 3].map(i => (d[0x28] >> (2 * i)) & 3),
    huevo: !!(w & 0x40000000), conMote: null, fateful: !!(d[0x4f] & 0x80), bajoGenero: g, forma: 0, naturaleza: naturaleza4(pid), mote: w & 0x40000000 ? 'Huevo' : texto3sav(d, 8, 10), entrenador: texto3sav(d, 0x14, 7),
    ball: (o >> 11) & 15, version: (o >> 7) & 15, nivelEncuentro: o & 0x7f, chicaEO: !!(o >> 15), pokerus: d[0x44], variocolor: ((tid ^ sid ^ (pid >>> 16) ^ (pid & 0xffff)) >>> 0) < 8, sumaOk: suma(d) === rd16(d, 0x1c) && !(d[0x13] & 1),
  };
  if (d.length > CAJA3) { c.nivel = d[0x54]; c.psActual = rd16(d, 0x56); c.statsGuardados = { ps: rd16(d, 0x58), ataque: rd16(d, 0x5a), defensa: rd16(d, 0x5c), velocidad: rd16(d, 0x5e), at_esp: rd16(d, 0x60), def_esp: rd16(d, 0x62) }; }
  return c;
}
export function aplicarCambios3(plano, c) {
  const d = new Uint8Array(plano);
  if (c.exp != null) wr32(d, 0x24, c.exp); if (c.objeto != null) wr16(d, 0x22, c.objeto); if (c.amistad != null) d[0x29] = c.amistad; if (c.pokerus != null) d[0x44] = c.pokerus;
  if (c.movimientos) c.movimientos.forEach((m, i) => wr16(d, 0x2c + i * 2, m)); if (c.pp) c.pp.forEach((v, i) => { d[0x34 + i] = v; }); if (c.ppMas) d[0x28] = c.ppMas.reduce((a, v, i) => a | ((v & 3) << (2 * i)), 0);
  if (c.ev) STATS.forEach((s, i) => { d[0x38 + i] = c.ev[s]; });
  if (c.iv || c.numHab != null) { let w = rd32(d, 0x48); if (c.iv) { w &= 0xc0000000; STATS.forEach((s, i) => { w |= (c.iv[s] & 31) << (5 * i); }); } if (c.numHab != null) w = (w & 0x7fffffff) | (c.numHab ? 0x80000000 : 0); wr32(d, 0x48, w >>> 0); }
  if (c.ball != null) { if (c.ball > 15) throw new Error('Este juego no tiene esa Ball.'); wr16(d, 0x46, (rd16(d, 0x46) & ~0x7800) | (c.ball << 11)); }
  if (c.eo) { wr16(d, 4, c.eo.tid); wr16(d, 6, c.eo.sid); wr16(d, 0x46, (rd16(d, 0x46) & 0x7fff) | (c.eo.chica ? 0x8000 : 0)); if (c.eo.nombre !== texto3sav(d, 0x14, 7)) ponerTexto3(d, 0x14, c.eo.nombre, 7); }
  if (c.mote != null && c.mote !== texto3sav(d, 8, 10)) ponerTexto3(d, 8, c.mote, 10);
  if (d.length > CAJA3) { if (c.nivel != null) d[0x54] = c.nivel; if (c.stats) ['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'].forEach((s, i) => wr16(d, 0x58 + i * 2, c.stats[s])); if (c.ps != null) wr16(d, 0x56, c.ps); }
  return d;
}
/** Mew y Deoxys (410) solo obedecen si llevan la marca de su evento: en Esmeralda, Rojo Fuego y Verde Hoja desobedecen siempre sin ella */
const marcaEvento = d => { if ([151, 410].includes(rd16(d, 0x20))) d[0x4f] |= 0x80; return d; };
export function aplicarIdentidad3(plano, { pid, especie }) { const d = new Uint8Array(plano); if (pid != null) wr32(d, 0, pid); if (especie != null) wr16(d, 0x20, especie); d[0x13] |= 2; return marcaEvento(d); }
export const generarPID3 = generarPID4; // mismas reglas: naturaleza, sexo, habilidad y variocolor salen del número
/** Pokémon nuevo a partir de uno del jugador: conserva entrenador, idioma, juego y lugar de captura */
export function plantillaNueva3(tmpl, nivel) {
  const d = new Uint8Array(CAJA3); d.set(tmpl.subarray(0, CAJA3)); d[0x13] = 2; d[0x1b] = 0; wr16(d, 0x1e, 0); wr16(d, 0x22, 0); d[0x28] = 0; d[0x29] = 70; wr16(d, 0x2a, 0); d.fill(0, 0x38, 0x45);
  wr16(d, 0x46, (rd16(d, 0x46) & 0x8780) | (4 << 11) | nivel); wr32(d, 0x48, 0); wr32(d, 0x4c, 0); return d;
}
/** De caja a equipo: sin problema de estado y sin carta */
export function completarPK3(d, e) {
  const c = leerCampos3(d), nivel = c.huevo ? 5 : nivelDeExp(e.crecimiento, c.exp), st = calcularStats(e.stats, c.iv, c.ev, nivel, c.naturaleza), o = new Uint8Array(EQUIPO3);
  o.set(d.subarray(0, CAJA3)); o[0x55] = 0xff; return aplicarCambios3(o, { nivel, stats: st, ps: st.ps });
}
/** Archivo .pk3: 80 o 100 bytes, sin cifrar (como los de PKHeX) o cifrado */
export function leerArchivoPK3(b) {
  const NO = () => { throw new Error('no es un Pokémon de 3.ª generación (archivo .pk3)'); }; if (b.length !== CAJA3 && b.length !== EQUIPO3) NO();
  for (const d of [new Uint8Array(b), descifrar3(new Uint8Array(b))]) { const e = rd16(d, 0x20); if (suma(d) === rd16(d, 0x1c) && e >= 1 && e <= 411 && !(e > 251 && e < 277) && !(d[0x13] & 1) && rd32(d, 0)) return marcaEvento(d.slice(0, CAJA3)); }
  return NO();
}
const TAMAGO = [0x60, 0x6f, 0x8b]; // «タマゴ»: el juego llama así a los Huevos en todos los idiomas, y los marca como japoneses hasta que nacen
/** Huevo de 3.ª, descifrado. dosHabs: si su especie tiene dos habilidades (al nacer, el juego vuelve a sacar cuál usa del número) */
export function huevoPK3(h, ent) {
  const d = new Uint8Array(CAJA3), pid = generarPID3({ tid: ent.tid, sid: ent.sid, variocolor: h.variocolor, umbral: h.umbral, genero: h.genero, bitHab: h.dosHabs ? h.bitHab : null, naturaleza: h.naturaleza, huevo: true });
  wr32(d, 0, pid); wr16(d, 4, ent.tid); wr16(d, 6, ent.sid); d.fill(0xff, 8, 18); d.set(TAMAGO, 8); d[0x12] = 1; d[0x13] = 6; d.set(ent.nombreCrudo.subarray(0, 7), 0x14);
  wr16(d, 0x20, h.especie); wr32(d, 0x24, h.exp5 ?? 0); d[0x29] = 0; // cuentas que le faltan; con 0, eclosiona en la siguiente (cada 255 pasos)
  h.movimientos.forEach((m, i) => { wr16(d, 0x2c + i * 2, m); d[0x34 + i] = h.pp[i]; });
  d[0x45] = ent.lugar ?? 0; wr16(d, 0x46, (ent.version << 7) | (4 << 11) | (ent.chica ? 0x8000 : 0)); let w = 0; h.iv.forEach((v, i) => { w |= v << (5 * i); }); wr32(d, 0x48, (w | 0x40000000 | (h.dosHabs && (pid & 1) ? 0x80000000 : 0)) >>> 0);
  return marcaEvento(d);
}

// ---------- lo que en 3.ª depende de los datos de la especie (en las demás, el Pokémon ya lo lleva)
const normales = e => (e?.habilidades ?? []).filter(h => !h.oculta);
/** Si su especie puede usar dos habilidades */
export const dosHabs = e => normales(e).length > 1;
/** Identificador de la habilidad de un Pokémon */
export const habilidadDe = (pk, e, mapa) => (pk.numHab == null ? mapa.habilidades[pk.habilidad] : normales(e)[pk.numHab]?.id);
/** 'macho', 'hembra' o null (sin sexo) */
export const generoDe = (pk, e) => (pk.bajoGenero == null ? (pk.sinGenero ? null : pk.hembra ? 'hembra' : 'macho') : e ? generoDePID(pk.pid, umbralGenero(e.ratio_hembra)) : null);
