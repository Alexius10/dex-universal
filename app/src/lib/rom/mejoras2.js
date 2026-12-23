// Mejoras pequeñas del juego para Cristal (v0.53 en adelante).
//
// Correr con B (v0.53): en DoPlayerMovement, el paso normal a pie («.walk: ld a,STEP_WALK / call .DoStep / scf / ret»)
// pasa a «call stub / scf / ret». El stub lee wCurInput: con B pulsado usa la velocidad de la bici (STEP_BIKE), si no la
// normal, y salta a .DoStep. No afecta a la bici, al surf ni al hielo. El stub va al espacio libre del mismo banco.

import { ram2 } from './familia2.js';

const BANCO = 0x4000;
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
  const stub = [0xfa, ...ram2(d).curInput, 0xe6, B_BOTON, 0x3e, STEP_WALK, 0x28, 0x02, 0x3e, STEP_BIKE, 0xc3, ...loc.doStep];
  const p = reservar(loc.andar >> 14, stub.length), a = dir(p);
  poner(p, stub);
  poner(loc.andar, [0xcd, a & 255, a >> 8, 0x37, 0xc9, 0x00, 0x00]);
}

// MT reutilizables (v0.55): en TeachTM, tras aprender el movimiento con una MT (las MO ya salían antes con «ret c»),
// la llamada a ConsumeTM se cambia por 3 nop. La cantidad de la MT no baja.
const MT_ORIG = [0xfa, _, _, 0xcd, _, _, 0xd8, 0x0e, 0x05, 0x21, _, _, 0x3e, _, 0xcf, 0xcd, _, _, 0x18];
const MT_PARCH = [0xfa, _, _, 0xcd, _, _, 0xd8, 0x0e, 0x05, 0x21, _, _, 0x3e, _, 0xcf, 0x00, 0x00, 0x00, 0x18];
export function localizarMT2(d) {
  const item = p => [p[0], ...ram2(d).curItem, ...p.slice(3)];
  const o = todos(d, item(MT_ORIG)), p = todos(d, item(MT_PARCH));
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
  const r = todos(d, [0x21, _, _, 0x11, ...ram2(d).options, 0x01, 0x08, 0x00, 0xcd, _, _, 0xcd, _, _, 0xc9, _, 0x00, 0x00, 0x01, 0x40]);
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
const OB = R => [R.hTurno, 0xa7, 0xc0, 0xcd, _, _, 0xc0, 0xfa, ...R.alreadyDisobeyed, 0xa7, 0xc0, 0xaf, 0xea, ...R.alreadyDisobeyed, 0xfa, ...R.linkMode, 0xa7, 0xc0];
export function localizarObediencia2(d) {
  const ob = OB(ram2(d)), o = todos(d, [0xf0, ...ob]), p = todos(d, [0xc9, ...ob]);
  if (o.length + p.length !== 1) return null;
  return { sitio: o[0] ?? p[0], parcheado: !!p.length };
}
export const leerObediencia2 = d => !!localizarObediencia2(d)?.parcheado;
export function escribirObediencia2(d, loc, poner) { if (!loc.parcheado) poner(loc.sitio, [0xc9]); }

// Centro Pokémon portátil (v0.67, J6): el objeto sin usar 0x19 (TERU-SAMA) pasa a ser el objeto clave «BOTIQUÍN»: al
// usarlo fuera de combate cura a todo el equipo (HealParty, la misma rutina que el Centro Pokémon) y no se gasta. Se puede
// registrar en SELECT. ItemEffects[0x19] apunta a una rutina nueva en el espacio libre del banco 3.
const BOTIQUIN = 0x19;
const ATTR_BOT_ORIG = [0x99, 0x99, 0x00, 0x00, 0x00, 0x01, 0x00];
const ATTR_BOT = [0x00, 0x00, 0x00, 0x00, 0x80, 0x02, 0x40]; // como el Repelente infinito: objeto clave, menú CURRENT
export function localizarBotiquin2(d) {
  const at = todos(d, [0, 0, 0, 0, 0x40, 0x03, 0x06, 0xb0, 0x04, 0, 0, 0x40, 0x03, 0x06]);
  if (at.length !== 1) return null;
  const attr = at[0] + (BOTIQUIN - 1) * 7;
  const ef = todos(d, [0x06, 0xc8, 0x18, _, 0x06, 0xfa, 0x18, _, 0x06, 0x64, 0xfa, ...ram2(d).repel, 0xa7, 0x21]);
  if (ef.length !== 1) return null;
  const sup = ef[0], b3 = sup >> 14;
  const s16 = dir(sup), m16 = dir(sup + 4);
  const tb = todos(d, [s16 & 255, s16 >> 8, m16 & 255, m16 >> 8], b3 * BANCO, (b3 + 1) * BANCO);
  if (tb.length !== 1) return null;
  const tabla = tb[0] - (0x2a - 1) * 2, entrada = tabla + (BOTIQUIN - 1) * 2;
  const ui = sup + 8 + 2 + 14;
  if (d[ui] !== 0xc3) return null;
  const uit = b3 * BANCO + (d[ui + 1] | (d[ui + 2] << 8)) - 0x4000;
  if (todos(d, [0x21, _, _, 0xcd, _, _, 0xcd, _, _, 0xcd, _, _], uit, uit + 12).length !== 1) return null;
  const hp = todos(d, [0xaf, 0xea, ...ram2(d).curPartyMon, 0x21, ...ram2(d).partySpecies, 0x2a, 0xfe, 0xff, 0x28, _, 0xfe, 0xfd, 0x28], b3 * BANCO, (b3 + 1) * BANCO);
  if (hp.length !== 1) return null;
  const a = [...d.slice(attr, attr + 7)];
  const parcheado = a.every((x, i) => x === ATTR_BOT[i]);
  if (!parcheado && !a.every((x, i) => x === ATTR_BOT_ORIG[i])) return null;
  return { attr, entrada, healParty: dir(hp[0]), llamadas: [...d.slice(uit + 3, uit + 12)], parcheado };
}
export const leerBotiquin2 = d => !!localizarBotiquin2(d)?.parcheado;
/** texto: bytes del mensaje ya codificado (con su orden de fin) */
export function escribirBotiquin2(d, loc, poner, reservar, texto) {
  if (loc.parcheado) return;
  const r = [0xcd, loc.healParty & 255, loc.healParty >> 8, 0x21, 0, 0, ...loc.llamadas.slice(0, 3), ...loc.llamadas.slice(3, 6), 0xc3, loc.llamadas[7], loc.llamadas[8]];
  const ptx = r.length;
  r.push(...texto);
  const p = reservar(loc.entrada >> 14, r.length), a = dir(p);
  r[4] = (a + ptx) & 255; r[5] = (a + ptx) >> 8;
  poner(p, r);
  poner(loc.entrada, [a & 255, a >> 8]);
  poner(loc.attr, ATTR_BOT);
}

// MO sin enseñarlas (v0.68, J11): CheckPartyMove (comprueba si algún Pokémon del equipo sabe el movimiento d; lo usan Corte,
// Surf, Fuerza, Remolino, Cascada, Golpe Roca y Golpe Cabeza en el mapa) salta a una versión nueva en el espacio libre del
// mismo banco: primero busca, como antes, uno que lo sepa; si no hay, uno que pueda aprenderlo (CanLearnTMHMMove, la misma
// comprobación de compatibilidad de MT/MO del juego). La medalla se sigue pidiendo como siempre. Vuelo y Destello no cambian
// (se usan desde el menú del Pokémon). wCurPartySpecies se guarda y se repone.
const CPM = R => [0x4b, 0x06, 0x00, 0x21, ...R.partySpecies, 0x09, 0x7e, 0xa7, 0x28, _, 0xfe, 0xff, 0x28, _, 0xfe, 0xfd, 0x28, _, 0x01, 0x30, 0x00, 0x21, ...R.partyMoves, 0x7b, 0xcd, _, _, 0x06, 0x04, 0x2a, 0xba, 0x28, _, 0x05, 0x20, _, 0x1c, 0x18, _, 0x7b, 0xea, ...R.curPartyMon, 0xaf, 0xc9, 0x37, 0xc9];
export function localizarMO2(d) {
  const R = ram2(d), cpm = CPM(R), o = todos(d, [0x1e, 0x00, 0xaf, 0xea, ...R.curPartyMon, ...cpm]), p = todos(d, [0xc3, _, _, 0x00, 0x00, 0x00, ...cpm]);
  if (o.length + p.length !== 1) return null;
  const sitio = o[0] ?? p[0];
  const addN = d[sitio + 33] | (d[sitio + 34] << 8);
  const cl = todos(d, [0xfa, ...R.curPartySpecies, 0xea, _, _, 0xcd, _, _, 0x21, _, _, 0xe5, 0xfa, ...R.putativeMove, 0x47, 0x0e, 0x00, 0x21]);
  if (cl.length !== 1) return null;
  return { sitio, addN, puede: { banco: cl[0] >> 14, dir: dir(cl[0]) }, parcheado: !!p.length };
}
export const leerMO2 = d => !!localizarMO2(d)?.parcheado;
export function escribirMO2(d, loc, poner, reservar) {
  if (loc.parcheado) return;
  const R = ram2(d);
  // Ensamblador mínimo con etiquetas para los saltos relativos
  const c = [], et = {}, saltos = [];
  const jr = (op, e) => { c.push(op, 0); saltos.push([c.length - 1, e]); };
  const L = n => { et[n] = c.length; };
  const w = (...b) => c.push(...b);
  w(0xfa, ...R.curPartySpecies, 0xf5);                       // ld a,[wCurPartySpecies] / push af
  w(0x1e, 0x00, 0xaf, 0xea, ...R.curPartyMon);           // ld e,0 / xor a / ld [wCurPartyMon],a
  L('l1'); w(0x4b, 0x06, 0x00, 0x21, ...R.partySpecies, 0x09, 0x7e); // ld c,e / ld b,0 / ld hl,wPartySpecies / add hl,bc / ld a,[hl]
  w(0xa7); jr(0x28, 'p2'); w(0xfe, 0xff); jr(0x28, 'p2'); w(0xfe, 0xfd); jr(0x28, 'n1');
  w(0x01, 0x30, 0x00, 0x21, ...R.partyMoves, 0x7b, 0xcd, loc.addN & 255, loc.addN >> 8, 0x06, 0x04); // hl = movimientos del Pokémon e
  L('c1'); w(0x2a, 0xba); jr(0x28, 'si'); w(0x05); jr(0x20, 'c1');
  L('n1'); w(0x1c); jr(0x18, 'l1');
  // segunda pasada: uno que pueda aprenderlo
  L('p2'); w(0x1e, 0x00);
  L('l2'); w(0x4b, 0x06, 0x00, 0x21, ...R.partySpecies, 0x09, 0x7e);
  w(0xa7); jr(0x28, 'no'); w(0xfe, 0xff); jr(0x28, 'no'); w(0xfe, 0xfd); jr(0x28, 'n2');
  w(0xea, ...R.curPartySpecies, 0x7a, 0xea, ...R.putativeMove);    // ld [wCurPartySpecies],a / ld a,d / ld [wPutativeTMHMMove],a
  w(0xd5, 0x21, loc.puede.dir & 255, loc.puede.dir >> 8, 0x3e, loc.puede.banco, 0xcf, 0xd1); // push de / farcall CanLearnTMHMMove / pop de
  w(0x79, 0xa7); jr(0x20, 'si');                   // ld a,c / and a / jr nz,.si
  L('n2'); w(0x1c); jr(0x18, 'l2');
  L('si'); w(0xf1, 0xea, ...R.curPartySpecies, 0x7b, 0xea, ...R.curPartyMon, 0xaf, 0xc9); // pop af / ld [wCurPartySpecies],a / ld a,e / ld [wCurPartyMon],a / xor a / ret
  L('no'); w(0xf1, 0xea, ...R.curPartySpecies, 0x37, 0xc9); // pop af / ld [wCurPartySpecies],a / scf / ret
  for (const [i, e] of saltos) { const r = et[e] - (i + 1); if (r < -128 || r > 127) throw new Error('MO: salto fuera de alcance'); c[i] = r & 255; }
  const p = reservar(loc.sitio >> 14, c.length), a = dir(p);
  poner(p, c);
  poner(loc.sitio, [0xc3, a & 255, a >> 8, 0x00, 0x00, 0x00]);
}

// Objetos de calidad de vida en la mochila al empezar (v0.82, decisión del usuario: no se pueden pasar por alto).
// _ResetWRAM (partida nueva) vacía las listas con InitList (xor a / ld [hli],a / dec a / ld [hl],a / ret): la llamada de
// los objetos clave (ld hl, wNumKeyItems / call InitList) pasa a una rutina nueva del mismo banco que deja la lista con
// los objetos dados: n.º, objetos, 0xFF. Cristal ES: banco 1, 0x5C24, wNumKeyItems = D8BC.
// v0.82-v0.84: objetos en la mochila al empezar partida nueva. _ResetWRAM llama seguido a «ld hl, X / call InitList» para
// el bolsillo de objetos (wNumItems), el de objetos clave (wNumKeyItems), Poké Balls y PC. Cada llamada de los dos primeros
// puede pasar a «call rutina / nop×3», con una rutina que deja la lista hecha: n, objetos (con cantidad en el de objetos), 0xFF.
function rutinaBolsillo(d, t, conCantidad) {
  // ld hl,ram / ld a,n / ld [hl+],a / (ld a,x / ld [hl+],a)… / ld a,ff / ld [hl],a / ret
  if (t <= 0 || d[t] !== 0x21 || d[t + 3] !== 0x3e || d[t + 5] !== 0x22) return null;
  const n = d[t + 4], ya = [];
  let q = t + 6;
  for (let k = 0; k < n; k++) {
    if (d[q] !== 0x3e || d[q + 2] !== 0x22) return null;
    if (conCantidad) { if (d[q + 3] !== 0x3e || d[q + 5] !== 0x22) return null; ya.push([d[q + 1], d[q + 4]]); q += 6; }
    else { ya.push(d[q + 1]); q += 3; }
  }
  if (d[q] !== 0x3e || d[q + 1] !== 0xff || d[q + 2] !== 0x77 || d[q + 3] !== 0xc9) return null;
  return { ram: d[t + 1] | (d[t + 2] << 8), ya };
}
export function localizarMochila2(d) {
  const il = todos(d, [0xaf, 0x22, 0x3d, 0x77, 0xc9]);
  for (const i of il) {
    const b = i >> 14, a = dir(i);
    // Entradas: original «21 lo hi cd IL» o ya parcheada «cd X 00 00 00» (X = rutina de arriba)
    const entrada = o => {
      if (d[o] === 0x21 && d[o + 3] === 0xcd && d[o + 4] === (a & 255) && d[o + 5] === a >> 8) return { ram: d[o + 1] | (d[o + 2] << 8), ya: [], parcheado: false };
      if (d[o] === 0xcd && d[o + 3] === 0 && d[o + 4] === 0 && d[o + 5] === 0) {
        const t = b * BANCO + (d[o + 1] | (d[o + 2] << 8)) - (b ? 0x4000 : 0);
        return { t };
      }
      return null;
    };
    for (let o = b * BANCO; o < (b + 1) * BANCO - 24; o++) {
      const e = [0, 6, 12, 18].map(k => entrada(o + k));
      if (e.some(x => !x) || e.every(x => x.t != null)) continue;
      // objetos (con cantidad) y clave; Poké Balls y PC deben seguir originales
      if (e[2].t != null || e[3].t != null) continue;
      const obj = e[0].t != null ? rutinaBolsillo(d, e[0].t, true) : e[0], cla = e[1].t != null ? rutinaBolsillo(d, e[1].t, false) : e[1];
      if (!obj || !cla) continue;
      return { objetos: { sitio: o, ram: obj.ram, ya: obj.ya }, clave: { sitio: o + 6, ram: cla.ram, ya: cla.ya } };
    }
  }
  return null;
}
/** quiero = { clave: [id], objetos: [[id, cantidad]] }. Devuelve los ids añadidos (vacío si ya estaban). */
export function escribirMochila2(d, loc, quiero, poner, reservar) {
  const nuevos = [];
  const hacer = (bol, lista, conCantidad) => {
    const ya = bol.ya, ids = ya.map(x => (conCantidad ? x[0] : x));
    const faltan = lista.filter(x => !ids.includes(conCantidad ? x[0] : x));
    if (!faltan.length) return;
    const todos_ = [...ya, ...faltan];
    const r = [0x21, bol.ram & 255, bol.ram >> 8, 0x3e, todos_.length, 0x22];
    for (const x of todos_) { if (conCantidad) r.push(0x3e, x[0], 0x22, 0x3e, x[1], 0x22); else r.push(0x3e, x, 0x22); }
    r.push(0x3e, 0xff, 0x77, 0xc9);
    const p = reservar(bol.sitio >> 14, r.length), a = dir(p);
    poner(p, r);
    poner(bol.sitio, [0xcd, a & 255, a >> 8, 0, 0, 0]);
    nuevos.push(...faltan.map(x => (conCantidad ? x[0] : x)));
  };
  hacer(loc.clave, quiero.clave ?? [], false);
  hacer(loc.objetos, quiero.objetos ?? [], true);
  return nuevos;
}
