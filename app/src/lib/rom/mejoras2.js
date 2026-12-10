// Mejoras pequeñas del juego para Cristal (v0.53 en adelante).
//
// Correr con B (v0.53): en DoPlayerMovement, el paso normal a pie («.walk: ld a,STEP_WALK / call .DoStep / scf / ret»)
// pasa a «call stub / scf / ret». El stub lee wCurInput: con B pulsado usa la velocidad de la bici (STEP_BIKE), si no la
// normal, y salta a .DoStep. No afecta a la bici, al surf ni al hielo. El stub va al espacio libre del mismo banco.

const BANCO = 0x4000;
const W_INPUT = [0x3e, 0xd0]; // wCurInput (igual en la versión española)
const STEP_WALK = 1, STEP_BIKE = 2, STEP_ICE = 4, B_BOTON = 0x02;
const _ = null;

function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const dir = o => (o % BANCO) + 0x4000;

/** .fast / .walk / .ice de DoPlayerMovement. { andar, doStep, parcheado } o null */
export function localizarCorrer2(d) {
  const orig = todos(d, [0x3e, STEP_BIKE, 0xcd, _, _, 0x37, 0xc9, 0x3e, STEP_WALK, 0xcd, _, _, 0x37, 0xc9, 0x3e, STEP_ICE, 0xcd]);
  const parch = todos(d, [0x3e, STEP_BIKE, 0xcd, _, _, 0x37, 0xc9, 0xcd, _, _, 0x37, 0xc9, 0x00, 0x00, 0x3e, STEP_ICE, 0xcd]);
  if (orig.length + parch.length !== 1) return null;
  const o = (orig[0] ?? parch[0]);
  const doStep = [d[o + 3], d[o + 4]];
  // .DoStep tiene que ser la misma rutina en los tres
  if (d[o + 17] !== doStep[0] || d[o + 18] !== doStep[1]) return null;
  return { andar: o + 7, doStep, parcheado: !!parch.length };
}

export const leerCorrer2 = d => !!localizarCorrer2(d)?.parcheado;

export function escribirCorrer2(d, loc, poner, reservar) {
  if (loc.parcheado) return;
  const stub = [0xfa, ...W_INPUT, 0xe6, B_BOTON, 0x3e, STEP_WALK, 0x28, 0x02, 0x3e, STEP_BIKE, 0xc3, ...loc.doStep];
  const p = reservar(loc.andar >> 14, stub.length), a = dir(p);
  poner(p, stub);
  poner(loc.andar, [0xcd, a & 255, a >> 8, 0x37, 0xc9, 0x00, 0x00]);
}

// MT reutilizables (v0.55): en TeachTM, tras aprender el movimiento con una MT (las MO ya salían antes con «ret c»),
// la llamada a ConsumeTM se cambia por 3 nop. La cantidad de la MT no baja.
const MT_ORIG = [0xfa, 0x06, 0xd1, 0xcd, _, _, 0xd8, 0x0e, 0x05, 0x21, _, _, 0x3e, _, 0xcf, 0xcd, _, _, 0x18];
const MT_PARCH = [0xfa, 0x06, 0xd1, 0xcd, _, _, 0xd8, 0x0e, 0x05, 0x21, _, _, 0x3e, _, 0xcf, 0x00, 0x00, 0x00, 0x18];
export function localizarMT2(d) {
  const o = todos(d, MT_ORIG), p = todos(d, MT_PARCH);
  if (o.length + p.length !== 1) return null;
  const x = o[0] ?? p[0];
  if (o.length) {
    // ConsumeTM: call ConvertCurItemIntoCurTMHM / ld a,[wTempTMHM] / dec a / ld hl,wTMsHMs
    const t = (x >> 14) * BANCO + (d[x + 16] | (d[x + 17] << 8)) - 0x4000;
    if (!(d[t] === 0xcd && d[t + 3] === 0xfa && d[t + 6] === 0x3d && d[t + 7] === 0x21)) return null;
  }
  return { sitio: x + 15, parcheado: !!p.length };
}
export const leerMT2 = d => !!localizarMT2(d)?.parcheado;
export function escribirMT2(d, loc, poner) { if (!loc.parcheado) poner(loc.sitio, [0, 0, 0]); }

// IA y curas de los jefes (v0.60). TrainerClassAttributes: 7 bytes por clase (objeto 1, objeto 2, dinero, IA de
// movimientos (2 bytes), uso de objetos y cambios (2 bytes)).
//  - IA más lista: a los jefes se les añaden AI_TYPES (evita ataques poco eficaces y busca los súper eficaces; los líderes y el
//    Alto Mando del juego original no la tienen) y AI_OPPORTUNIST (con pocos PS deja de usar movimientos de estado).
//  - Curas: los dos objetos que usa en combate, por tramo: hasta la 3.ª medalla Superpoción; de la 4.ª a la 8.ª Hiperpoción y
//    Cura Total; Alto Mando, Kanto y Rojo Restaurar Todo y Máxima Poción.
const JEFES_CLASES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 14, 15, 16, 17, 18, 19, 21, 26, 35, 42, 46, 51, 55, 63, 64];
const tramoClase = c => ([1, 2, 3, 9].includes(c) ? 0 : [4, 5, 6, 7, 8, 51, 55].includes(c) ? 1 : 2);
const CURAS = [[0x11, 0x00], [0x10, 0x26], [0x0e, 0x0f]];
const AI_TYPES = 0x04, AI_OPPORTUNIST = 0x20;

export function localizarAtributos2(d) {
  const r = todos(d, [_, _, 0x19, _, 0x03, 0x44, 0x00, _, _, 0x19, _, 0x03, 0x44, 0x00, _, _, 0x19, _, 0x03, 0x44, 0x00, _, _, 0x19, _, 0x03, 0x44, 0x00]);
  // Hay varias series de clases seguidas con dinero 25 (líderes de Johto, Alto Mando, líderes de Kanto): la tabla empieza en la
  // que cumple que la clase 9 (rival) da 15 y las 51 y 55 (ejecutivos) dan 18
  const ini = r.find(o => d[o + 8 * 7 + 2] === 0x0f && d[o + 50 * 7 + 2] === 0x12 && d[o + 54 * 7 + 2] === 0x12 && d[o + 62 * 7 + 2] === 0x19);
  if (ini == null) return null;
  return { ini, clase: c => ini + (c - 1) * 7 };
}
export function leerJefes2(d) {
  const l = localizarAtributos2(d);
  if (!l) return null;
  const f = l.clase(1);
  const ia = !!(d[f + 3] & AI_TYPES), curas = d[f] !== 0;
  return ia || curas ? { ia, curas } : null;
}
export function escribirJefes2(d, loc, { ia, curas }, poner) {
  for (const c of JEFES_CLASES) {
    const o = loc.clase(c);
    if (ia) poner(o + 3, [d[o + 3] | AI_TYPES | AI_OPPORTUNIST]);
    if (curas) poner(o, CURAS[tramoClase(c)]);
  }
}

// Texto rápido por defecto (v0.65, J3 sin tocar las animaciones): DefaultOptions (las opciones de una partida nueva cuando
// no hay ninguna guardada) pasa de TEXT_DELAY_MED (3) a TEXT_DELAY_FAST (1). Se localiza por la copia que hace
// TryLoadSaveData.corrupt: ld hl,DefaultOptions / ld de,wOptions / ld bc,8 / call CopyBytes / call ClearClock / ret.
export function localizarTexto2(d) {
  const r = todos(d, [0x21, _, _, 0x11, 0xcc, 0xcf, 0x01, 0x08, 0x00, 0xcd, _, _, 0xcd, _, _, 0xc9, _, 0x00, 0x00, 0x01, 0x40]);
  if (r.length !== 1) return null;
  const o = r[0], ptr = d[o + 1] | (d[o + 2] << 8);
  if ((o % BANCO) + 0x4000 + 16 !== ptr) return null;
  const v = d[o + 16] & 0x07;
  if (v !== 3 && v !== 1) return null;
  return { sitio: o + 16, parcheado: v === 1 };
}
export const leerTexto2 = d => !!localizarTexto2(d)?.parcheado;
export function escribirTexto2(d, loc, poner) { if (!loc.parcheado) poner(loc.sitio, [(d[loc.sitio] & ~0x07) | 0x01]); }

// Obediencia total (v0.66, J4): BattleCommand_CheckObedience sale nada más empezar (ret). Los Pokémon de otro entrenador
// (intercambiados o de regalo con otro número de ID) obedecen siempre, tengas las medallas que tengas.
const OB = [0xa7, 0xc0, 0xcd, _, _, 0xc0, 0xfa, 0xf4, 0xc6, 0xa7, 0xc0, 0xaf, 0xea, 0xf4, 0xc6, 0xfa, 0xdc, 0xc2, 0xa7, 0xc0];
export function localizarObediencia2(d) {
  const o = todos(d, [0xf0, 0xe4, ...OB]), p = todos(d, [0xc9, 0xe4, ...OB]);
  if (o.length + p.length !== 1) return null;
  return { sitio: o[0] ?? p[0], parcheado: !!p.length };
}
export const leerObediencia2 = d => !!localizarObediencia2(d)?.parcheado;
export function escribirObediencia2(d, loc, poner) { if (!loc.parcheado) poner(loc.sitio, [0xc9]); }
