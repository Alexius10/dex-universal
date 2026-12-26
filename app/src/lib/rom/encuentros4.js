// Combates fijos, errantes e intercambios de Platino (v1.56) y de Diamante y Perla (v1.67). Referencia: pret/pokeplatinum.
// Diamante y Perla: Dialga y Palkia comparten guion (cada versión usa el suyo); solo hay dos errantes, el juego no apunta en ningún
// sitio si los capturaste y la entrada al combate no da problemas en ningún lugar.
// - Fijos: en los guiones, «combate especie, nivel» (292 normal, 701 legendario, 792 encuentro del destino, 793 Giratina en el Mundo
//   Distorsión). Se cambia también el grito que suena antes (76) si era del mismo Pokémon.
// - Errantes: la función del arm9 que los suelta lleva especie y nivel dentro del código; se cambia por una tabla. Otras dos funciones
//   los reconocen solo por la especie: la que apunta que lo capturaste o debilitaste pasa a usar esa misma tabla, y la que decide si
//   el combate era con un errante pasa a mirar qué ejemplar es (si no, capturar uno normal de la misma especie borraría al errante).
// - Intercambios: archivo con lo que dan y lo que piden, mote (banco 370) y frases de cada casa.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { blThumb, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { cambiarNombre4 } from './regalos4.js';

export const RUTA_TRATOS4 = 'resource/spa/pokemon_trade/fld_trade.narc';
const _ = null;
const hex = s => s.split(' ').flatMap(x => (x === '....' ? [_, _] : [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2), 16)]));
const b16 = l => l.flatMap(v => [v & 255, v >> 8]);
const una = (d, f) => { const h = buscarTodas(d, f); return h.length === 1 ? h[0] : -1; };
const valida = v => v >= 1 && v <= 493;
const T_ERR = 4; // bytes por errante: especie y nivel

// archivo de guiones, id, lugar, tipo
const FIJOS = [
  [216, 'drifloon', 'Valle Eólico, los viernes', 'fijo'], [441, 'spiritomb', 'torre de piedra de la Ruta 209', 'fijo'], [337, 'rotom', 'televisor de la Vieja Mansión, de noche', 'fijo'],
  [361, 'uxie', 'Caverna Agudeza', 'fijo'], [357, 'azelf', 'Caverna Valor', 'fijo'], [389, 'giratina-origen', 'Mundo Distorsión', 'fijo'], [291, 'giratina', 'Cueva Retorno (si no lo capturaste antes)', 'fijo'],
  [239, 'dialga', 'Columna Lanza, con la Diamansfera', 'fijo'], [240, 'palkia', 'Columna Lanza, con la Lustresfera', 'fijo'], [286, 'heatran', 'Montaña Dura', 'fijo'], [317, 'regigigas', 'Templo Puntaneva (con Regirock, Regice y Registeel en el equipo)', 'evento'],
  [396, 'regirock', 'Ruinas Pico Roca (con un Regigigas de evento)', 'evento'], [394, 'regice', 'Ruinas Iceberg (con un Regigigas de evento)', 'evento'], [392, 'registeel', 'Ruinas Hierro (con un Regigigas de evento)', 'evento'],
  [363, 'darkrai', 'Isla Lunanueva (con el Carné Socio de evento)', 'evento'], [310, 'shaymin', 'Paraíso Floral (con la Carta Pr Oak de evento)', 'evento'], [238, 'arceus', 'Sala del Origen (con la Flauta Azur, que nunca se repartió)', 'evento'],
];
const FIJOS_DP = [
  [210, 'drifloon', 'Valle Eólico, los viernes', 'fijo'], [406, 'spiritomb', 'torre de piedra de la Ruta 209', 'fijo'], [329, 'rotom', 'televisor de la Vieja Mansión, de noche', 'fijo'],
  [352, 'uxie', 'Caverna Agudeza', 'fijo'], [348, 'azelf', 'Caverna Valor', 'fijo'], [230, 'dialga', 'Columna Lanza', 'fijo'], [230, 'palkia', 'Columna Lanza', 'fijo'], [283, 'giratina', 'Cueva Retorno', 'fijo'],
  [278, 'heatran', 'Montaña Dura', 'fijo'], [309, 'regigigas', 'Templo Puntaneva (con Regirock, Regice y Registeel en el equipo)', 'evento'],
  [354, 'darkrai', 'Isla Lunanueva (con el Carné Socio de evento)', 'evento'], [302, 'shaymin', 'Paraíso Floral (con la Carta Pr Oak de evento)', 'evento'], [232, 'arceus', 'Sala del Origen (con la Flauta Azur, que nunca se repartió)', 'evento'],
];
const LEGENDARIO = new Set([...FIJOS, ...FIJOS_DP].map(x => x[1]).filter(x => !['drifloon', 'spiritomb', 'rotom'].includes(x)));
const COMBATES = [292, 701, 792, 793], GRITO = 76, RETRATO = 520;
const ERRANTES = [
  { k: 0, id: 'mesprit', lugar: 'aparece en la Caverna Veraz y huye', guion: 353 }, { k: 1, id: 'cresselia', lugar: 'aparece en la Isla Plenilunio y huye', guion: 282 },
  { k: 3, id: 'moltres', lugar: 'vuela por Sinnoh tras hablar con el Prof. Oak en Ciudad Vetusta (1)' }, { k: 4, id: 'zapdos', lugar: 'vuela por Sinnoh tras hablar con el Prof. Oak en Ciudad Vetusta (2)' }, { k: 5, id: 'articuno', lugar: 'vuela por Sinnoh tras hablar con el Prof. Oak en Ciudad Vetusta (3)' },
];
const TRATOS = [[0, 'kazza', 'Amanda, en Ciudad Pirita'], [1, 'charap', 'Alfio, en Ciudad Vetusta'], [2, 'gaspar', 'Regla, en Ciudad Puntaneva'], [3, 'foppa', 'Meister, en la Ruta 226']];
// casas: banco de textos de cada intercambio; motes: banco con los motes; ranuras: errantes que admite el juego
const JUEGO = {
  pt: { fijos: () => FIJOS, errantes: ERRANTES, casas: [74, 97, 180, 643], motes: 370, ranuras: 6 },
  dp: { fijos: perla => FIJOS_DP.filter(x => x[1] !== (perla ? 'dialga' : 'palkia')), errantes: [{ ...ERRANTES[0], guion: 344 }, { ...ERRANTES[1], guion: 274 }], casas: [67, 89, 171, 584], motes: 326, ranuras: 3 },
};

// RoamingPokemon_ActivateSlot: «switch (slot)» con especie y nivel. Detrás de las direcciones, 6 casos y la salida
const SOLTAR = hex('0528 1ed8 0018 7844 c088 0004 0014 8744 0a00 1000 1800 1e00 2400 2a00 .... .... 13e0 .... .... .... 0fe0 .... .... 0ce0 .... .... 09e0 .... .... 06e0 .... .... 03e0');
const SOLTAR_NUEVO = hex('0528 1ed8 8000 02a1 0918 0c88 4d88 1ce0');
// SystemVars_SetRoamingSpeciesState(vars, especie, estado)
const ESTADO_ORIG = hex('08b5 134b 9942 0adc 0dda 9229 1edc 9029 1cdb 18d0 9129 12d0 9229 0cd0 08bd db1d 9942 04d0 08bd 111c .... .... 08bd 111c .... .... 08bd 111c .... .... 08bd 111c .... .... 08bd 111c .... .... 08bd c046 e101 0000');
// GetBattledRoamer (overlay 6): por especie → por ejemplar
export const CUAL = hex('f8b5 051c 0e1c 0024 281c 211c .... .... 0028 0bd0 281c 211c .... .... 0421 071c .... .... 8642 01d1 381c f8bd 601c 0006 040e 062c e8d3 0020 f8bd 0000');
export const CUAL_NUEVO = hex('f8b5 051c 381c 0021 0022 .... .... 061c 0524 281c 211c .... .... 0028 09d0 281c 211c .... .... 0321 071c .... .... 8642 02d0 013c edd5 0027 381c f8bd');
// CutInEffects_ForBattle (overlay 5): elige la entrada al combate según el terreno. En los especiales (Mundo Distorsión, Alto Mando…) no
// pone ningún valor, porque Giratina y los entrenadores de allí tienen entrada propia: con otro Pokémon, el juego se queda colgado.
const ENTRADA = hex('1829 23d8 4918 7944 c988 0904 0914 8f44 3000 3000 3000 3000 3000 3800 3000 3400 3000 3000 3000 3000 .... .... .... .... .... .... .... .... .... .... .... .... 3000 0024 02e0 0224 00e0 0424');

// Diamante y Perla: «cmp ranura, 0/1/2» con especie y nivel dentro; detrás quedan 34 bytes para una tabla. Y las tres ranuras de errantes
const SOLTAR_DP = hex('002d 04d0 012d 05d0 022d 07d0 09e0 324f .... 0ae0 7a27 bf00 .... 06e0 304f .... 03e0');
const SOLTAR_DP_NUEVO = hex('022d 0ed8 a800 02a1 0918 0f88 4e88 0ce0 c046');

export const destinoBL = (d, o, dir) => { let v = ((u16(d, o) & 0x7ff) << 12) | ((u16(d, o + 2) & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000; return dir + 4 + v; };

/** Columna Lanza de Diamante y Perla: el combate usa una variable que se rellena según la versión con uno de estos dos valores, y antes
 *  suena su grito. Devuelve { nivel, l: [posiciones de la especie] } */
function columnaDP(d, perla) {
  const l = [], niv = [];
  for (let o = 0; o + 24 <= (d?.length ?? 0); o++) {
    if (u16(d, o) === 40 && u16(d, o + 2) === 0x8005 && u16(d, o + 6) === 40 && u16(d, o + 8) === 0x8006 && u16(d, o + 12) === 26 && (u16(d, o + 18) === GRITO || u16(d, o + 18) === 30)) l.push(o + (perla ? 10 : 4));
    if (u16(d, o) === 701 && u16(d, o + 2) === 0x8004 && u16(d, o + 4) >= 1 && u16(d, o + 4) <= 100 && u16(d, o + 6) === 31) niv.push(o + 4);
  }
  return l.length === 5 && niv.length === 2 && l.every(o => valida(u16(d, o)) && u16(d, o) === u16(d, l[0])) ? { l, niv } : null;
}
function combate(d) {
  const h = [];
  for (let o = 0; o + 8 <= (d?.length ?? 0); o++) if (COMBATES.includes(u16(d, o)) && valida(u16(d, o + 2)) && u16(d, o + 4) >= 1 && u16(d, o + 4) <= 100 && [31, 142, 236].includes(u16(d, o + 6))) { h.push(o); o += 5; } // sin mirar dentro de lo encontrado: Shedinja (292) tiene el número de una de las órdenes
  return h.length === 1 ? h[0] : -1;
}
/** Dónde suena el grito de esa especie: orden 76, especie, 0 */
const gritos = (d, s) => { const r = []; for (let o = 0; o + 6 <= d.length; o++) if (u16(d, o) === GRITO && u16(d, o + 2) === s && u16(d, o + 4) === 0) r.push(o + 2); return r; };
const retratos = (d, s) => { const r = []; for (let o = 0; o + 6 <= d.length; o++) if (u16(d, o) === RETRATO && u16(d, o + 2) === s && u16(d, o + 4) <= 1) r.push(o + 2); return r; };

/** Tabla de errantes: { o, nuevo, l: [{ s, n }] × ranuras } */
function errantes(a9, juego = 'pt') {
  if (juego === 'dp') {
    let o = una(a9.d, SOLTAR_DP_NUEVO);
    if (o >= 0) return { o, nuevo: true, l: [0, 1, 2].map(k => ({ s: u16(a9.d, o + 18 + k * T_ERR), n: u16(a9.d, o + 20 + k * T_ERR) })) };
    o = una(a9.d, SOLTAR_DP); if (o < 0) return null;
    const lit = q => u32(a9.d, ((q + a9.ram + 4) & ~3) + a9.d[q] * 4 - a9.ram);
    const l = [{ s: lit(o + 14), n: a9.d[o + 16] }, { s: a9.d[o + 20] << 2, n: a9.d[o + 24] }, { s: lit(o + 28), n: a9.d[o + 30] }];
    return l.every(x => valida(x.s) && x.n >= 1 && x.n <= 100) ? { o, nuevo: false, l } : null;
  }
  let o = una(a9.d, SOLTAR_NUEVO);
  if (o >= 0) return { o, nuevo: true, l: [0, 1, 2, 3, 4, 5].map(k => ({ s: u16(a9.d, o + 16 + k * T_ERR), n: u16(a9.d, o + 18 + k * T_ERR) })) };
  o = una(a9.d, SOLTAR);
  if (o < 0) return null;
  const l = [0, 1, 2, 3, 4, 5].map(k => {
    let q = o + 18 + u16(a9.d, o + 16 + k * 2), s = 0, n = null; // las distancias se cuentan desde la primera
    for (let i = 0; i < 4 && n == null; i++, q += 2) {
      const v = u16(a9.d, q), c = v >> 8;
      if (c === 0x4c) s = u32(a9.d, ((q + a9.ram + 4) & ~3) + (v & 255) * 4 - a9.ram);
      else if (c === 0x24) s = v & 255;
      else if ((v & 0xf83f) === 0x0024) s <<= (v >> 6) & 31;
      else if (c === 0x25) n = v & 255;
      else return null;
    }
    return { s, n };
  });
  return l.every(x => x && valida(x.s) && x.n >= 1 && x.n <= 100) ? { o, nuevo: false, l } : null;
}

export function leerEncuentros4({ a9, scr, tratos, juego = 'pt', perla = false }, especie) {
  const out = [], J = JUEGO[juego];
  for (const [g, id, lugar, tipo] of J.fijos(perla)) {
    const col = g === 230 && juego === 'dp' ? columnaDP(scr[g], perla) : null;
    if (col) { out.push({ id: `${juego}-fijo-${id}`, tipo, lugar, especie: especie(u16(scr[g], col.l[0])), nivel: u16(scr[g], col.niv[0]), legendario: true }); continue; }
    const o = combate(scr[g]); if (o < 0) continue;
    out.push({ id: `${juego}-fijo-${id}`, tipo, lugar, especie: especie(u16(scr[g], o + 2)), nivel: u16(scr[g], o + 4), ...(LEGENDARIO.has(id) ? { legendario: true } : {}) });
  }
  const E = errantes(a9, juego);
  if (E) for (const x of J.errantes) out.push({ id: `${juego}-errante-${x.id}`, tipo: 'errante', lugar: x.lugar, especie: especie(E.l[x.k].s), nivel: E.l[x.k].n, legendario: true, nivel_propio: true });
  if (tratos?.length === 4 && tratos.every(d => d.length === 80 && valida(u32(d, 0)) && valida(u32(d, 76)))) for (const [k, id, lugar] of TRATOS) out.push({ id: `${juego}-trato-${id}`, tipo: 'intercambio', lugar, especie: especie(u32(tratos[k], 0)), pide: especie(u32(tratos[k], 76)) });
  return out;
}

/** El juego reconoce a los errantes por la especie: con el parche, por ejemplar. C: codigoNDS */
export function distinguirErrantes4(C, juego = 'pt') {
  // entre juegos cambia cuántas ranuras mira y el registro donde está el Pokémon rival
  const n = JUEGO[juego].ranuras, viejo = CUAL.slice(), nuevo = CUAL_NUEVO.slice(); viejo[50] = n; nuevo[16] = n - 1;
  const dp = juego === 'dp'; if (dp) nuevo[4] = 0x30; // ahí el Pokémon rival está en r6 y no en r7
  const ov = C.overlay(6);
  if (una(ov.d, nuevo) >= 0) return false;
  const o = una(ov.d, viejo); if (o < 0) throw new Error('no se encuentra el código de los errantes');
  const q = ov.ram + o, activo = destinoBL(ov.d, o + 0x0c, q + 0x0c), cual = destinoBL(ov.d, o + 0x18, q + 0x18), dato = destinoBL(ov.d, o + 0x20, q + 0x20);
  // Pokemon_GetValue: la llamada que saca la especie justo antes de llamar a esta función (movs r1,#5; movs r2,#0; bl)
  const salto = dp ? 14 : 16, llama = buscarTodas(ov.d, hex(dp ? '301c 0521 0022 .... .... 011c 381c .... ....' : '381c 0521 0022 .... .... 061c 0198 311c .... ....')).filter(x => destinoBL(ov.d, x + salto, ov.ram + x + salto) === q);
  if (llama.length !== 1) throw new Error('no se encuentra el código de los errantes');
  const valor = destinoBL(ov.d, llama[0] + 6, ov.ram + llama[0] + 6);
  const b = nuevo, pon = (k, a) => blThumb(q + k, a).forEach((v, i) => { b[k + i] = v; });
  pon(0x0a, valor); pon(0x16, activo); pon(0x22, cual); pon(0x2a, dato);
  C.poner(6, q, b);
  return true;
}

/** Especies de los errantes en esta ROM (números) */
export const especiesErrantes4 = (a9, juego = 'pt') => { const E = errantes(a9, juego); return E ? JUEGO[juego].errantes.map(x => E.l[x.k].s) : []; };

/** textos: { banco, poner, ancho }; hembra(id): si el Pokémon solo puede ser hembra */
export function escribirEncuentros4({ C, scr, tratos, textos, nEspecies = 412, juego = 'pt', perla = false }, base, editado, { ixEsp, hembra = () => false }) {
  const J = JUEGO[juego], FIJ = J.fijos(perla), ERR = J.errantes, MOTES = J.motes;
  const cambios = [], noAplicados = [], tocado = { guiones: false, tratos: false };
  const bE = new Map((base ?? []).map(x => [x.id, x]));
  const cambia = (editado ?? []).filter(x => { const b = bE.get(x.id); return b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide); });
  const num = id => { const s = ixEsp(id); if (!valida(s)) throw new Error(`«${id}» no existe en este juego`); return s; };
  const nivel = x => { if (!(Number.isInteger(x.nivel) && x.nivel >= 1 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 1 y 100'); return x.nivel; };
  const w = (d, o, v) => { d[o] = v & 255; d[o + 1] = v >> 8; };

  // ---- Combates fijos
  for (const x of cambia.filter(y => y.id.startsWith(`${juego}-fijo-`))) try {
    const g = FIJ.find(y => `${juego}-fijo-${y[1]}` === x.id)?.[0], d = scr[g], col = g === 230 && juego === 'dp' ? columnaDP(d, perla) : null;
    if (col) {
      const s = num(x.especie), n = nivel(x);
      for (const q of col.l) w(d, q, s);
      for (const q of col.niv) w(d, q, n);
      tocado.guiones = true; cambios.push(`Combate fijo (${x.lugar}): cambiado`); continue;
    }
    const o = combate(d);
    if (o < 0) throw new Error('no se encuentra en la ROM');
    const s = num(x.especie), n = nivel(x), viejo = u16(d, o + 2);
    if (s !== viejo) for (const q of gritos(d, viejo)) w(d, q, s);
    w(d, o + 2, s); w(d, o + 4, n);
    tocado.guiones = true; cambios.push(`Combate fijo (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Combate fijo (${x.lugar}): ${e.message}.`); }

  if (tocado.guiones && juego === 'pt') try {
    const ov = C.overlay(5), o = una(ov.d, ENTRADA); if (o < 0) throw new Error('no se encuentra el código de la entrada al combate');
    const t = [12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23].map(k => (k === 17 || k === 23 ? 0x38 : 0x30)), q = o + 16 + 24; // Mundo Distorsión, como en las cuevas
    if (t.some((v, k) => u16(ov.d, q + k * 2) !== v)) C.poner(5, ov.ram + q, b16(t));
  } catch (e) { // sin ese arreglo, el del Mundo Distorsión colgaría el juego: se deja como estaba
    const d = scr[389], o = combate(d), b = bE.get('pt-fijo-giratina-origen'), x = cambia.find(y => y.id === 'pt-fijo-giratina-origen');
    if (x) { const s = num(x.especie), v = num(b.especie); for (const q of gritos(d, s)) w(d, q, v); w(d, o + 2, v); }
    noAplicados.push(`Combate fijo (Mundo Distorsión): ${e.message}.`);
  }

  // ---- Errantes
  const err = cambia.filter(y => y.tipo === 'errante');
  if (err.length) try {
    const a9 = { d: C.arm9(), ram: C.base9 }, E = errantes(a9, juego);
    if (!E) throw new Error('no se encuentran en la ROM');
    const l = E.l.map(y => ({ ...y }));
    for (const x of err) { const y = ERR.find(z => `${juego}-errante-${z.id}` === x.id); l[y.k] = { s: num(x.especie), n: nivel(x) }; }
    const usados = ERR.map(y => l[y.k].s);
    if (new Set(usados).size < usados.length) throw new Error('dos errantes no pueden ser el mismo Pokémon, porque el juego los distingue por la especie');
    const tabla = l.flatMap(y => b16([y.s, y.n])), dir = a9.ram + E.o;
    if (juego === 'dp') { // la tabla cabe en el hueco de lo que se quita
      if (!E.nuevo) C.poner(null, dir, SOLTAR_DP_NUEVO);
      C.poner(null, dir + 18, tabla);
    } else if (!E.nuevo) {
      const e = una(a9.d, ESTADO_ORIG); if (e < 0) throw new Error('no se encuentra el código que apunta si lo capturaste');
      // Cada caso llama a una función «ldr r3,=poner; r2 = estado; ldr r1,=variable; bx r3»
      const caso = k => { const q = destinoBL(a9.d, e + k, a9.ram + e + k) - a9.ram; if (u16(a9.d, q) !== 0x4b01 || u16(a9.d, q + 4) !== 0x4901) throw new Error('el código que apunta si lo capturaste no es el esperado'); return { poner: u32(a9.d, q + 8) & ~1, v: u32(a9.d, q + 12) }; };
      const c = { 0: caso(0x28), 1: caso(0x30), 3: caso(0x38), 4: caso(0x40), 5: caso(0x48) }, vars = [0, 1, 2, 3, 4, 5].map(k => c[k]?.v ?? 0);
      const q = a9.ram + e, b = [...b16([0xb530, 0x4b0a, 0x2400, 0x881d, 0x428d, 0xd004, 0x3304, 0x3401, 0x2c06, 0xd1f8, 0xbd30]),
        ...b16([0xa306, 0x0064, 0x5b19, 0x2900, 0xd001]), ...blThumb(q + 0x20, c[0].poner), ...b16([0xbd30, 0x46c0, 0x46c0, 0x46c0]), ...[dir + 16].flatMap(v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]), ...b16(vars)];
      if (b.length > ESTADO_ORIG.length) throw new Error('no cabe');
      C.poner(null, q, b);
      C.poner(null, dir, [...SOLTAR_NUEVO, ...tabla]);
    } else C.poner(null, dir + 16, tabla);
    distinguirErrantes4(C, juego);
    for (const x of err) {
      const y = ERR.find(z => `${juego}-errante-${z.id}` === x.id), s = l[y.k].s, viejo = E.l[y.k].s;
      if (y.guion != null && s !== viejo) { // el dibujo que se ve al hablarle y su grito
        const d = scr[y.guion];
        for (const o of gritos(d, viejo)) w(d, o, s);
        for (const o of retratos(d, viejo)) { w(d, o, s); w(d, o + 2, hembra(x.especie) ? 1 : 0); }
        tocado.guiones = true;
      }
      cambios.push(`Errante (${x.lugar}): cambiado`);
    }
  } catch (e) { noAplicados.push(`Errantes: ${e.message}.`); }

  // ---- Intercambios
  for (const x of cambia.filter(y => y.tipo === 'intercambio')) try {
    const [k] = TRATOS.find(y => `${juego}-trato-${y[1]}` === x.id), casa = J.casas[k], d = tratos[k], b = bE.get(x.id);
    const da = num(x.especie), pide = num(x.pide), da0 = u32(d, 0), pide0 = u32(d, 76);
    if (da === pide) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
    w(d, 0, da); w(d, 76, pide); tocado.tratos = true;
    const nom = abrirTextos4(textos.banco(nEspecies)).l, limpio = c => (c.at(-1) === 0xffff ? c.slice(0, -1) : c);
    if (da !== da0) { const t = abrirTextos4(textos.banco(MOTES)); t.l[k] = [...limpio(nom[da]), 0xffff]; textos.poner(MOTES, cerrarTextos4(t)); }
    const t = abrirTextos4(textos.banco(casa));
    if (k === 1 && x.especie !== b.especie) { // lo de Cháchara solo vale para Chatot: se quitan esas páginas
      const i = t.l[10].indexOf(0x25bc); if (i > 0) t.l[10] = [...t.l[10].slice(0, i), 0xffff];
      t.l[13] = [0x1aa, 0x13b, 0x159, 0x188, 0x1de, 0x158, 0x145, 0x150, 0x1de, 0x149, 0x157, 0x158, 0x180, 0x1de, ...limpio(nom[da0]), 0x1ac, 0xffff]; // «¿Qué tal está …?»
    }
    t.l = cambiarNombre4(t.l, [[limpio(nom[da0]), limpio(nom[da])], [limpio(nom[pide0]), limpio(nom[pide])]], textos.ancho);
    textos.poner(casa, cerrarTextos4(t));
    cambios.push(`Intercambio (${x.lugar}): cambiado`);
  } catch (e) { noAplicados.push(`Intercambio (${x.lugar}): ${e.message}.`); }
  return { cambios, noAplicados, tocado };
}
