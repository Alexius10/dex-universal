// v2.07: Pokémon de 4.ª generación (136 bytes en caja, 236 en el equipo). Mismo cifrado y casi los mismos campos que en 5.ª (pk5.js). Cambia:
// la naturaleza sale del número de personalidad (resto de 25) y la habilidad propia, de su último bit; los textos usan la tabla del juego; no hay
// habilidad oculta; el Huevo guarda el lugar en dos sitios (Diamante/Perla y Platino/HeartGold/SoulSilver) y nivel de encuentro 0.
// Fuente de la estructura: pret/pokeplatinum (include/struct_defs/pokemon.h), comprobada con partidas reales.
import { leerCampos, aplicarCambios, rd16, rd32, wr16, wr32, sumaPK, descifrar, calcularStats, nivelDeExp, aplicarIdentidad } from './pk5.js';
import { codificar4, letra4 } from '../rom/nds.js';
const LUGAR_GUARDERIA4 = 2000, TAM_EQUIPO4 = 236;

export function texto4(b, o, max) { let s = ''; for (let i = 0; i < max; i++) { const c = rd16(b, o + i * 2); if (c === 0xffff || c === 0) break; s += letra4(c) ?? '?'; } return s; }
/** Escribe un texto de max letras (y el cierre). Con letras que el juego no tiene, avisa */
export function ponerTexto4(d, o, s, max) {
  const c = codificar4([...s].slice(0, max).join('')); if (!c) throw new Error(`«${s}» tiene alguna letra que este juego no puede escribir.`);
  for (let i = 0; i <= max; i++) wr16(d, o + i * 2, c[i] ?? 0xffff);
}
export const naturaleza4 = pid => pid % 25;
/** De HeartGold o SoulSilver: guardan la Ball también en 0x86, y las suyas (17 a 24) solo ahí */
const deJohto = d => d[0x5f] === 7 || d[0x5f] === 8;
export function leerCampos4(d) {
  const c = leerCampos(d);
  return { ...c, ball: deJohto(d) && d[0x86] ? d[0x86] : c.ball, naturaleza: naturaleza4(c.pid), habOculta: false, mote: texto4(d, 0x48, 11), entrenador: texto4(d, 0x68, 8) };
}
/** Como en 5.ª; la naturaleza no: va en el número de personalidad (generarPID4) */
export function aplicarCambios4(plano, { mote, naturaleza, habOculta, eo, ball, ...c }) {
  const d = aplicarCambios(plano, c);
  if (ball != null && ball !== leerCampos4(d).ball) {
    if (ball > 16 && !deJohto(d)) throw new Error('Esa Ball solo la puede llevar un Pokémon conseguido en HeartGold o SoulSilver.');
    d[0x83] = ball > 16 ? 4 : ball; if (deJohto(d)) d[0x86] = ball;
  }
  if (eo) { wr16(d, 0x0c, eo.tid); wr16(d, 0x0e, eo.sid); d[0x84] = (d[0x84] & 0x7f) | (eo.chica ? 0x80 : 0); if (eo.nombre !== texto4(d, 0x68, 8)) ponerTexto4(d, 0x68, eo.nombre, 7); }
  if (mote != null && mote !== texto4(d, 0x48, 11)) ponerTexto4(d, 0x48, mote, 10);
  return d;
}
// La opción «variocolor» de Fragua decide con el propio número si un Pokémon que se crea sale variocolor, y al eclosionar el juego lo crea otra vez.
// Un Huevo normal lleva un número que nunca toca, menos con «todos» (tools/vario.h)
const inmune = p => (Math.imul((p ^ (p >>> 15)) >>> 0, 0x9e3779b1) >>> 16) >= 32768;
/** Número de personalidad con género, bit de habilidad, naturaleza y variocolor pedidos */
export function generarPID4({ tid, sid, variocolor, umbral, genero, bitHab, naturaleza, huevo = false }) {
  const r16 = () => Math.floor(Math.random() * 0x10000), x = (tid ^ sid) & 0xffff;
  for (let n = 0; n < 2e6; n++) {
    let bajo = r16();
    if (genero && umbral !== 255 && umbral !== 0 && umbral !== 254) { const b = genero === 'hembra' ? Math.floor(Math.random() * umbral) : umbral + Math.floor(Math.random() * (256 - umbral)); bajo = (bajo & 0xff00) | b; }
    if (bitHab != null && (bajo & 1) !== (bitHab & 1)) continue;
    const alto = variocolor ? (x ^ bajo) ^ Math.floor(Math.random() * 8) : r16(), pid = ((alto << 16) | bajo) >>> 0;
    if (!pid || (naturaleza != null && pid % 25 !== naturaleza)) continue;
    if (!variocolor && (((x ^ bajo ^ alto) & 0xffff) < 8 || (huevo && !inmune(pid)))) continue;
    return pid;
  }
  throw new Error('No se pudo generar un número de personalidad válido.');
}
export function aplicarIdentidad4(plano, x) { return aplicarIdentidad(plano, x); }
/** Pokémon nuevo a partir de uno del jugador: conserva entrenador, idioma, juego y lugar de captura */
export function plantillaNueva4(tmpl, nivel) {
  const d = new Uint8Array(136); d.set(tmpl.subarray(0, 136)); const cero = (a, b) => d.fill(0, a, b);
  cero(0x0a, 0x0c); d[0x14] = 70; d[0x16] = 0; cero(0x18, 0x28); cero(0x34, 0x38); cero(0x3c, 0x40); cero(0x41, 0x46); cero(0x60, 0x68); cero(0x78, 0x7b); cero(0x7e, 0x80); d[0x82] = 0; d[0x83] = 4; d[0x84] = (d[0x84] & 0x80) | (nivel & 0x7f); cero(0x86, 0x88); if (deJohto(d)) d[0x86] = 4;
  return d;
}
/** De caja a equipo. Detrás de las estadísticas van la carta (vacía, como la deja el juego) y la cápsula de sellos */
export function completarPK4(d, e) {
  const c = leerCampos4(d), nivel = c.huevo ? 1 : nivelDeExp(e.crecimiento, c.exp), st = calcularStats(e.stats, c.iv, c.ev, nivel, c.naturaleza), o = new Uint8Array(TAM_EQUIPO4);
  o.set(d.subarray(0, 136)); o[0xa1] = d[0x17]; o[0xa2] = d[0x5f]; o.fill(0xff, 0xa3, 0xba); o.fill(0xff, 0xbc, 0xd4);
  return aplicarCambios(o, { nivel, stats: st, ps: st.ps });
}
/** Archivo .pk4: 136 o 236 bytes, sin cifrar (como los de PKHeX) o cifrado */
export function leerArchivoPK4(b) {
  const NO = () => { throw new Error('no es un Pokémon de 4.ª generación (archivo .pk4)'); };
  if (b.length !== 136 && b.length !== TAM_EQUIPO4) NO();
  for (const d of [new Uint8Array(b), descifrar(new Uint8Array(b))]) { const e = rd16(d, 0x08), v = d[0x5f]; if (sumaPK(d) === rd16(d, 6) && !(rd16(d, 4) & ~3) && e >= 1 && e <= 493 && v >= 1 && v <= 15 && rd32(d, 0)) { const r = d.slice(0, 136); wr16(r, 4, 0); return r; } }
  return NO();
}
const MOTE4 = { 2: 'Egg', 3: 'Œuf', 4: 'Uovo', 5: 'Ei' };
/** Huevo de 4.ª, descifrado. Al eclosionar, el juego crea el Pokémon de nuevo con su número: la habilidad sale siempre de su especie */
export function huevoPK4(h, ent, fecha = new Date()) {
  const d = new Uint8Array(136);
  wr32(d, 0, generarPID4({ tid: ent.tid, sid: ent.sid, variocolor: h.variocolor, umbral: h.umbral, genero: h.genero, bitHab: h.bitHab, naturaleza: h.naturaleza, huevo: true }));
  wr16(d, 0x08, h.especie); wr16(d, 0x0c, ent.tid); wr16(d, 0x0e, ent.sid);
  d[0x14] = 0; d[0x15] = h.habilidad; d[0x17] = ent.idioma; // 0x14: cuentas que le faltan; con 0, eclosiona en la siguiente (cada 255 pasos)
  h.movimientos.forEach((m, i) => { wr16(d, 0x28 + i * 2, m); d[0x30 + i] = h.pp[i]; });
  let w = 0; h.iv.forEach((v, i) => { w |= v << (5 * i); }); wr32(d, 0x38, (w | 0x40000000) >>> 0);
  d[0x40] = (h.genero === 'hembra' ? 2 : 0) | (h.genero == null ? 4 : 0) | (h.forma << 3);
  if (ent.version !== 10 && ent.version !== 11) wr16(d, 0x44, LUGAR_GUARDERIA4); ponerTexto4(d, 0x48, MOTE4[ent.idioma] ?? 'Huevo', 10);
  d[0x5f] = ent.version; d.set(ent.nombreCrudo.subarray(0, 16), 0x68);
  d[0x78] = Math.max(0, Math.min(99, fecha.getFullYear() - 2000)); d[0x79] = fecha.getMonth() + 1; d[0x7a] = fecha.getDate();
  wr16(d, 0x7e, LUGAR_GUARDERIA4); d[0x83] = 4; d[0x84] = ent.chica ? 0x80 : 0; if (deJohto(d)) d[0x86] = 4;
  return d;
}
