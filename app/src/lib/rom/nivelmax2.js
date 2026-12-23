// Límite de nivel y Caramelo Raro infinito para Cristal (v0.51).
//
// Límite de nivel: el tope es el del primer «hito» de una lista que todavía no se ha cumplido (bandera de evento,
// o número de medallas de Johto/Kanto). Se aplica en los 4 sitios del juego donde se calcula un nivel a partir de la
// experiencia o se pone un tope a la experiencia:
//  - GiveExperiencePoints y AnimateExpBar: «ld d, MAX_LEVEL / callfar CalcExpAtLevel» (8 bytes) → callfar a una rutina
//    que usa d = max(tope, nivel actual): la experiencia no pasa de la del tope, así que no se sube de nivel.
//  - Las 5 llamadas «callfar CalcLevel» (sacar del PC o de la Guardería, crecimiento en la Guardería, combate) → la
//    rutina limita d a max(tope, nivel guardado): la Guardería tampoco sube por encima del tope.
//  - Caramelo Raro: «ld a,[hl] / cp MAX_LEVEL» → call a una rutina del banco 0 que compara con el tope.
// Caramelo Raro infinito: el «jp UseDisposableItem» final del efecto del Caramelo Raro pasa a «ret».
// Las rutinas y la tabla van al final de un banco con relleno libre (marca «FLVL»); en el banco 0 solo hay 13 bytes.

import { ram2, BANCO0 } from './familia2.js';

const BANCO = 0x4000;
const MARCA1 = [0x46, 0x4c, 0x56, 0x4c]; // «FLVL» (v0.51-v1.49)
const MARCA = [0x46, 0x4c, 0x56, 0x32];  // «FLV2» (v1.50)
const OFS = 0x3c00;                       // dentro del banco: últimos 1024 bytes
// v1.50: las banderas del rival en Pueblo Azalea, el subterráneo y la Calle Victoria las activa el propio juego al empezar la
// partida (sirven para tenerlo escondido), así que el tope saltaba al del Alto Mando desde el principio. Tipos nuevos:
//  - escena: el estado de escena de un mapa (página de RAM fija) ha llegado a un valor; avanza al terminar ese combate.
//  - azalea: bandera de evento cumplida y el rival de Pueblo Azalea ya no está esperando (su escena vuelve a 0 al ganarle).
export const TIPO = { evento: 0, johto: 1, kanto: 2, escena: 3, azalea: 4 };

function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const _ = null;

/** Banco y posición del parche si la ROM ya lo lleva */
function buscarMarca(d) {
  for (let b = 1; b < d.length / BANCO; b++) { const o = b * BANCO + OFS; if (MARCA.every((x, i) => d[o + i] === x)) return { banco: b, viejo: false }; if (MARCA1.every((x, i) => d[o + i] === x)) return { banco: b, viejo: true }; }
  return null;
}

/** Sitios del código original. null si la ROM no tiene la forma esperada. */
export function localizarNivelMax2(d) {
  const marca = buscarMarca(d), R = ram2(d), STUB0 = BANCO0(d).caramelo;
  // Caramelo Raro: ld a,[hl] / cp 100 / jp nc,NoEffect / inc a / ld [hl],a / ld [wCurPartyLevel],a
  const caramelo = todos(d, [0x7e, 0xfe, 0x64, 0xd2, _, _, 0x3c, 0x77, 0xea, ...R.curPartyLevel]);
  const carameloParcheado = todos(d, [0xcd, STUB0 & 255, STUB0 >> 8, 0xd2, _, _, 0x3c, 0x77, 0xea, ...R.curPartyLevel]);
  // Final del Caramelo Raro: xor a / ld [wForceEvolution],a / farcall EvolvePokemon / jp UseDisposableItem (o ret si ya es infinito)
  const fin = todos(d, [0xaf, 0xea, ...R.forceEvolution, _, _, _, _, _, _]).filter(o => d[o + 10] === 0xc3 || (d[o + 10] === 0xc9 && d[o + 11] === 0 && d[o + 12] === 0));
  const finCaramelo = fin.filter(o => (o >> 14) === ((caramelo[0] ?? carameloParcheado[0] ?? -1) >> 14) && Math.abs(o - (caramelo[0] ?? carameloParcheado[0])) < 0x200).map(o => o + 10);
  if (marca) return { parcheado: true, ...marca, finCaramelo: finCaramelo[0] ?? null };
  // Exp. al tope: ld d,100 / callfar CalcExpAtLevel (ld hl,X / ld a,B / rst 08)
  const exp = todos(d, [0x16, 0x64, 0x21, _, _, 0x3e, _, 0xcf]);
  if (exp.length !== 2 || caramelo.length !== 1 || finCaramelo.length !== 1) return null;
  const calcExp = { dir: d[exp[0] + 3] | (d[exp[0] + 4] << 8), banco: d[exp[0] + 6] };
  // El primero (precedido de push bc) es GiveExperiencePoints (bc = Pokémon del equipo); el segundo, AnimateExpBar
  if (d[exp[0] - 1] !== 0xc5) return null;
  // CalcLevel: está justo antes de CalcExpAtLevel en el mismo banco; se reconoce por «ld a,[wTempMonSpecies]»
  const ini = calcExp.banco * BANCO;
  const cl = todos(d, [0xfa, ...R.tempMonSpecies, 0xea, _, _, 0xcd, _, _, 0x16, 0x01], ini, ini + BANCO);
  if (cl.length !== 1) return null;
  const calcLevel = (cl[0] % BANCO) + 0x4000;
  const nivel = todos(d, [0x21, calcLevel & 255, calcLevel >> 8, 0x3e, calcExp.banco, 0xcf]);
  if (nivel.length !== 5) return null;
  // Hueco: último KB de un banco con relleno (de los que más tienen), sin usar los que toca Fragua para otras cosas
  const usados = new Set([0x05, 0x0e, 0x72, 0x7a]);
  let destino = -1;
  for (const b of [0x7c, 0x79, 0x11, 0x7b, 0x78]) {
    if (usados.has(b) || (b + 1) * BANCO > d.length) continue;
    if (d.subarray(b * BANCO + OFS - 0x100, (b + 1) * BANCO).every(x => x === 0)) { destino = b; break; }
  }
  for (let i = STUB0; i < STUB0 + 13; i++) if (d[i] !== 0 && d[i] !== 0xff) return null;
  if (destino < 0) return null;
  return { parcheado: false, banco: destino, exp, nivel, caramelo: caramelo[0], finCaramelo: finCaramelo[0], calcExp, calcLevel };
}

// Ensamblador mínimo: lista de bytes con etiquetas («@nombre») y saltos relativos («jr:nombre») o absolutos («abs:nombre»)
function ensamblar(origen, prog) {
  const pos = {}, out = [];
  let p = 0;
  for (const x of prog) { if (typeof x === 'string' && x[0] === '@') pos[x.slice(1)] = p; else p += typeof x === 'string' && x.startsWith('abs:') ? 2 : 1; }
  for (const x of prog) {
    if (typeof x === 'number') out.push(x);
    else if (x.startsWith('jr:')) { const t = pos[x.slice(3)]; out.push((t - (out.length + 1)) & 255); }
    else if (x.startsWith('abs:')) { const t = origen + pos[x.slice(4)]; out.push(t & 255, t >> 8); }
  }
  return { bytes: out, pos: Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, origen + v])) };
}

function codigo(loc, R, viejo = false) {
  const { calcExp, calcLevel } = loc, W_EVENTOS = R.num.eventos, W_JOHTO = R.num.medallas, W_TEMPNIVEL = R.num.tempMonLevel, W_AZALEA = R.num.escenaAzalea;
  const org = 0x4000 + OFS;
  const lo = x => x & 255, hi = x => x >> 8;
  return ensamblar(org, [
    ...(viejo ? MARCA1 : MARCA),
    // GetCapE: e = tope actual. Conserva bc, d, hl. La tabla va del último hito al primero, precedida del tope final:
    // el primer hito cumplido que se encuentra (el más avanzado) da el tope del hito siguiente, así que si se
    // salta uno (por ejemplo, un combate opcional) no se queda bloqueado.
    '@getcap', 0xe5, 0xc5, 0x21, 'abs:tabla', 0x5e, 0x23,
    '@bucle', 0x2a, 0xfe, 0xff, 0x28, 'jr:fin', 0x47, 0x2a, 0x4f, 0x2a, 0xe5, 0xd5, 0xcd, 'abs:cumplido', 0xd1, 0xe1, 0x20, 'jr:fin', 0x5e, 0x23, 0x18, 'jr:bucle',
    '@fin', 0xc1, 0xe1, 0xc9,
    // Cumplido: b = tipo, c = número bajo, a = número alto → nz si cumplido
    '@cumplido', 0x57, 0x78, 0xa7, ...(viejo ? [0x20, 'jr:medallas'] : [
      0x28, 'jr:evento', 0xfe, 0x03, 0x38, 'jr:medallas', 0x28, 'jr:escena',
      0xfa, lo(W_AZALEA), hi(W_AZALEA), 0x3d, 0x28, 'jr:no']), // azalea: con la escena a 1, el combate está pendiente
    '@evento', 0x79, 0xe6, 0x07, 0xf5, 0xcb, 0x3a, 0xcb, 0x19, 0xcb, 0x3a, 0xcb, 0x19, 0xcb, 0x3a, 0xcb, 0x19, 0x59,
    0x21, lo(W_EVENTOS), hi(W_EVENTOS), 0x19, 0xf1, 0x47, 0x7e, 0x04,
    '@rot', 0x05, 0x28, 'jr:ya', 0x0f, 0x18, 'jr:rot',
    '@ya', 0xe6, 0x01, 0xc9,
    '@medallas', 0x21, lo(W_JOHTO), hi(W_JOHTO), 0x3d, 0x28, 'jr:johto', 0x23,
    '@johto', 0x7e, 0x06, 0x00, 0x1e, 0x08,
    '@cuenta', 0x0f, 0x30, 0x01, 0x04, 0x1d, 0x20, 'jr:cuenta',
    0x78, 0xb9, 0x38, 'jr:no', 0x3e, 0x01, 0xa7, 0xc9,
    '@no', 0xaf, 0xc9,
    // Escena: c = byte bajo, d = valor mínimo
    ...(viejo ? [] : ['@escena', 0x26, hi(W_AZALEA), 0x69, 0x7e, 0xba, 0x38, 'jr:no', 0x3e, 0x01, 0xa7, 0xc9]),
    // ExpEquipo (bc = Pokémon del equipo): d = max(tope, nivel) y CalcExpAtLevel
    '@expequipo', 0xcd, 'abs:getcap', 0x21, 0x1f, 0x00, 0x09, 0x7e, 0xbb, 0x38, 'jr:ee', 0x5f,
    '@ee', 0x53, 0x21, lo(calcExp.dir), hi(calcExp.dir), 0x3e, calcExp.banco, 0xcf, 0xc9,
    // ExpTemp (Pokémon en wTempMon): igual con wTempMonLevel
    '@exptemp', 0xcd, 'abs:getcap', 0xfa, lo(W_TEMPNIVEL), hi(W_TEMPNIVEL), 0xbb, 0x38, 'jr:et', 0x5f,
    '@et', 0x53, 0x21, lo(calcExp.dir), hi(calcExp.dir), 0x3e, calcExp.banco, 0xcf, 0xc9,
    // NivelTope: CalcLevel y d = min(d, max(tope, wTempMonLevel))
    '@niveltope', 0x21, lo(calcLevel), hi(calcLevel), 0x3e, calcExp.banco, 0xcf, 0xcd, 'abs:getcap',
    0xfa, lo(W_TEMPNIVEL), hi(W_TEMPNIVEL), 0xbb, 0x38, 'jr:nt', 0x5f,
    '@nt', 0x7a, 0xbb, 0xd8, 0x53, 0xc9,
    // Tabla: tope final; hitos del último al primero, 4 bytes (tipo, número bajo, número alto, tope); 0xFF al final
    '@tabla',
  ]);
}

const TABLA_MAX = 48; // hitos

/** Hitos del parche (para leer una ROM ya generada) */
export function leerNivelMax2(d) {
  const m = buscarMarca(d);
  if (!m) return null;
  const b = m.banco;
  // La tabla empieza tras el código; se recalcula con datos ficticios para saber dónde
  const c = codigo({ calcExp: { dir: 0, banco: 0 }, calcLevel: 0 }, ram2(d), m.viejo);
  let o = b * BANCO + (c.pos.tabla - 0x4000);
  const final = d[o++], hitos = [];
  for (let k = 0; k < TABLA_MAX + 1 && d[o] !== 0xff; k++, o += 4) hitos.unshift({ tipo: d[o], numero: d[o + 1] | (d[o + 2] << 8), tope: d[o + 3] });
  return { hitos, final, viejo: m.viejo };
}

/** ¿El Caramelo Raro ya es infinito en esta ROM? */
export function carameloInfinito2(d, loc) { return loc?.finCaramelo != null && d[loc.finCaramelo] === 0xc9; }

/**
 * Escribe el parche. hitos: [{tipo, numero, tope}] en orden; final: tope tras el último.
 * conLimite: aplicar el límite; infinito: Caramelo Raro que no se gasta.
 */
export function escribirNivelMax2(d, loc, { conLimite, hitos = [], final = 100, infinito }, poner) {
  // Caramelo Raro infinito: el «jp UseDisposableItem» final pasa a «ret» (no se puede deshacer sobre una ROM que ya lo lleva)
  if (infinito && loc.finCaramelo != null) poner(loc.finCaramelo, [0xc9, 0x00, 0x00]);
  if (!conLimite) return;
  if (hitos.length > TABLA_MAX) throw new Error(`como mucho ${TABLA_MAX} hitos`);
  const R = ram2(d), base = loc.banco * BANCO, STUB0 = BANCO0(d).caramelo;
  let datos = loc;
  if (loc.parcheado) {
    // Las rutinas del juego a las que llama el parche se leen de él: ld hl,CalcExpAtLevel / ld a,banco, y ld hl,CalcLevel
    const a = codigo({ calcExp: { dir: 0, banco: 0 }, calcLevel: 0 }, R, loc.viejo).pos, en = p => base + p - 0x4000;
    const e = en(a.ee) + 1, n = en(a.niveltope);
    datos = { calcExp: { dir: d[e + 1] | (d[e + 2] << 8), banco: d[e + 4] }, calcLevel: d[n + 1] | (d[n + 2] << 8) };
  }
  const c = codigo(datos, R);
  const tope = x => Math.max(1, Math.min(100, Math.round(x)));
  const tabla = [tope(final)];
  for (const h of [...hitos].reverse()) tabla.push(h.tipo, h.numero & 255, h.numero >> 8, tope(h.tope));
  tabla.push(0xff);
  if (!loc.parcheado) {
    poner(base + OFS, c.bytes);
    const fc = (o, rut) => poner(o, [0x21, c.pos[rut] & 255, c.pos[rut] >> 8, 0x3e, loc.banco, 0xcf]);
    // Exp.: 8 bytes → callfar (6) + 2 nop
    fc(loc.exp[0], 'expequipo'); poner(loc.exp[0] + 6, [0, 0]);
    fc(loc.exp[1], 'exptemp'); poner(loc.exp[1] + 6, [0, 0]);
    for (const o of loc.nivel) fc(o, 'niveltope');
    // Banco 0: comparación del Caramelo Raro (a = nivel, flags de «cp tope»)
    const g = c.pos.getcap;
    poner(STUB0, [0xd5, 0xe5, 0x21, g & 255, g >> 8, 0x3e, loc.banco, 0xcf, 0xe1, 0x7e, 0xbb, 0xd1, 0xc9]);
    poner(loc.caramelo, [0xcd, STUB0 & 255, STUB0 >> 8]);
  }
  if (loc.parcheado && loc.viejo) {
    // v1.50: ROM con el parche antiguo: código nuevo, y las llamadas pasan a las direcciones nuevas
    const a = codigo({ calcExp: { dir: 0, banco: 0 }, calcLevel: 0 }, R, true).pos;
    for (const [rut, n] of [['expequipo', 1], ['exptemp', 1], ['niveltope', 5]]) {
      const s = todos(d, [0x21, a[rut] & 255, a[rut] >> 8, 0x3e, loc.banco, 0xcf]);
      if (s.length !== n) throw new Error('el límite de nivel que lleva la ROM no tiene la forma esperada');
      for (const o of s) poner(o + 1, [c.pos[rut] & 255, c.pos[rut] >> 8]);
    }
    poner(STUB0 + 3, [c.pos.getcap & 255, c.pos.getcap >> 8]);
    poner(base + OFS, Array(BANCO - OFS).fill(0));
    poner(base + OFS, c.bytes);
  }
  poner(base + (c.pos.tabla - 0x4000), tabla);
}
