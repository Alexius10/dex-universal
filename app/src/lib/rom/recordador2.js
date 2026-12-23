// Recordador de movimientos (v0.97, petición del usuario): el objeto sin usar 0x2D (TERU-SAMA) pasa a ser un objeto clave
// que, usado desde la mochila, deja elegir un Pokémon del equipo y luego un movimiento de su lista por nivel (de la propia
// ROM: vale para ROMs con los movimientos cambiados) que pueda aprender a su nivel y no sepa ya. Lo enseña la rutina del
// juego (LearnMove: si ya sabe cuatro, pregunta cuál olvidar). Coste opcional: gratis, dinero o un objeto, que solo se
// cobra si al final aprende el movimiento.
//
// Todo va en el espacio libre del banco 3 (el de los efectos de objetos). Las rutinas del juego se localizan por su código
// (Caramelo Raro, LearnLevelMoves, enseñar MT, menú de la tienda, etc.), no por dirección fija.
// Delante del código se guarda «MREC» + tipo de coste + 3 bytes (dinero en binario o n.º del objeto) para poder releerlo.

import { ram2 } from './familia2.js';

const BANCO = 0x4000;
const _ = null;
export const RECORDADOR_IDX = 0x2d;
const ATTR_ORIG = [0x99, 0x99, 0x00, 0x00, 0x00, 0x01, 0x00];
const ATTR_REC = [0x00, 0x00, 0x00, 0x00, 0xc0, 0x02, 0x50]; // objeto clave, no se tira ni se registra; menú «Pokémon»
const MARCA = [0x4d, 0x52, 0x45, 0x43];
const MAX = 40; // la lista va en la zona del equipo rival (solo se usa en combate): ram2().listaLibre

function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const dir = o => (o % BANCO) + 0x4000;
const w = (d, o) => d[o] | (d[o + 1] << 8);
const uno = (d, p, a, b) => { const r = todos(d, p, a, b); return r.length === 1 ? r[0] : null; };

export function localizarRecordador2(d) {
  const M = ram2(d);
  try {
    // Atributos de objetos y tabla ItemEffects (como el Botiquín)
    const at = todos(d, [0, 0, 0, 0, 0x40, 0x03, 0x06, 0xb0, 0x04, 0, 0, 0x40, 0x03, 0x06]);
    if (at.length !== 1) return null;
    const attr = at[0] + (RECORDADOR_IDX - 1) * 7;
    const sup = uno(d, [0x06, 0xc8, 0x18, _, 0x06, 0xfa, 0x18, _, 0x06, 0x64, 0xfa, ...M.repel, 0xa7, 0x21]);
    if (sup == null) return null;
    const b3 = sup >> 14;
    const s16 = dir(sup), m16 = dir(sup + 4);
    const tb = uno(d, [s16 & 255, s16 >> 8, m16 & 255, m16 >> 8], b3 * BANCO, (b3 + 1) * BANCO);
    if (tb == null) return null;
    const tabla = tb - (0x2a - 1) * 2, entrada = tabla + (RECORDADOR_IDX - 1) * 2;
    const ef = it => b3 * BANCO + w(d, tabla + (it - 1) * 2) - 0x4000;
    // Caramelo Raro (0x20): ld b,1 / call UseItem_SelectMon / jp c,Salir / call X / ld a,MON_LEVEL / call GetPartyParamLocation
    const rc = ef(0x20);
    if (d[rc] !== 0x06 || d[rc + 2] !== 0xcd || d[rc + 5] !== 0xda || d[rc + 11] !== 0x3e || d[rc + 12] !== 0x1f || d[rc + 13] !== 0xcd) return null;
    const selMon = w(d, rc + 3), salir = b3 * BANCO + w(d, rc + 6) - 0x4000, gppl = w(d, rc + 14);
    // Salir: xor a / ld [wItemEffectSucceeded],a / jp ClearPalettes
    if (d[salir] !== 0xaf || d[salir + 1] !== 0xea || d[salir + 4] !== 0xc3) return null;
    const wEfecto = w(d, salir + 2), limpiar = w(d, salir + 5);
    // LearnLevelMoves: tabla de punteros de movimientos por nivel; GetMoveName, CopyName1, Predef
    // Si los movimientos por nivel se han pasado a otro banco (evoluciones2.js), quedan dos copias del código: vale la que tiene datos
    const llm = todos(d, [0xfa, ...M.namedObject, 0xea, ...M.curPartySpecies, 0x3d, 0x06, 0x00, 0x4f, 0x21, _, _, 0x09, 0x09, 0x2a, 0x66, 0x6f, 0x2a, 0xa7, 0x20, 0xfc]).find(o => w(d, (o >> 14) * BANCO + w(d, o + 11) - 0x4000)) ?? null;
    if (llm == null) return null;
    const bAtq = llm >> 14, tAtq = w(d, llm + 11);
    const en = uno(d, [0x7a, 0xea, ...M.putativeMove, 0xea, ...M.namedObject, 0xcd, _, _, 0xcd, _, _, 0x3e, 0x00, 0xcd, _, _], llm, llm + 0x80);
    if (en == null) return null;
    const moveName = w(d, en + 8), copyName1 = w(d, en + 11), predef = w(d, en + 16);
    // Enseñar MT: GetNickname con wPartyMonNicknames y PrintText
    const tm = todos(d, [0x3e, 0x0e, 0xcd, predef & 255, predef >> 8, 0xc5, 0xfa, ...M.curPartyMon, 0x21, _, _, 0xcd, _, _, 0xc1, 0x79, 0xa7, 0x20]);
    if (!tm.length) return null;
    const apodos = w(d, tm[0] + 10), getNick = w(d, tm[0] + 13);
    const pt = uno(d, [0x21, _, _, 0xcd, _, _, 0x18], tm[0] + 19, tm[0] + 40);
    if (pt == null) return null;
    const printText = w(d, pt + 4);
    // Menú: PlaceMenuItemName (wMenuSelection, PlaceString)
    const pmi = uno(d, [0xd5, 0xfa, _, _, 0xea, ...M.namedObject, 0xcd, _, _, 0xe1, 0xcd, _, _, 0xc9]);
    if (pmi == null) return null;
    const wSel = w(d, pmi + 2), placeString = w(d, pmi + 12);
    // Tienda: CopyMenuHeader, wMenuCursorPosition, wMenuScrollPosition, ScrollingMenu, wMenuJoypad
    const mart = todos(d, [0x21, _, _, 0xcd, _, _, 0xfa, _, _, 0xea, _, _, 0xfa, _, _, 0xea, _, _, 0xcd, _, _, 0xfa, _, _, 0xea, _, _, 0xfa, _, _, 0xea, _, _, 0xcd, _, _, 0xfa, _, _, 0xfe, 0x02]);
    if (!mart.length) return null;
    const m = mart[0], copyHdr = w(d, m + 4), wCursor = w(d, m + 10), wScroll = w(d, m + 16), scrolling = w(d, m + 19), wJoy = w(d, m + 37);
    const lmh = uno(d, [0xcd, copyHdr & 255, copyHdr >> 8, 0xcd, _, _, 0xc9], 0, BANCO);
    if (lmh == null) return null;
    const close = uno(d, [0xf5, 0xcd, _, _, 0xcd, _, _, 0xcd, _, _, 0xf1, 0xc9], 0, BANCO);
    if (close == null) return null;
    const mbox = uno(d, [0xcd, _, _, 0xcd, _, _, 0x05, 0x0d, 0xc3, _, _], 0, BANCO);
    if (mbox == null) return null;
    // GetFarByte / GetFarWord
    // (Cristal guarda el banco en HRAM; Oro y Plata, en WRAM)
    const guarda = M.op ? [0xea, _, _] : [0xe0, _], saca = M.op ? [0xfa, _, _] : [0xf0, _], cambio = [...guarda, 0xf0, M.hRomBank, 0xf5, ...saca, 0xd7];
    const gfb = uno(d, [...cambio, 0x7e, ...guarda, 0xf1, 0xd7, ...saca, 0xc9], 0, BANCO);
    const gfw = uno(d, [...cambio, 0x2a, 0x66, 0x6f, 0xf1, 0xd7, 0xc9], 0, BANCO);
    if (gfb == null || gfw == null) return null;
    // UseDisposableItem: ld hl,wNumItems / ld a,1 / ld [wItemQuantityChangeBuffer],a / jp TossItem; CheckItem = TossItem + 0x26
    const ud = uno(d, [0x21, _, _, 0x3e, 0x01, 0xea, _, _, 0xc3, _, _], b3 * BANCO, (b3 + 1) * BANCO);
    if (ud == null) return null;
    const wNumItems = w(d, ud + 1), wCambio = w(d, ud + 6), toss = w(d, ud + 9), check = toss + 0x26;
    const BR = [0xe5, 0xd5, 0xc5, 0xf0, M.hRomBank, 0xf5, 0x3e, _, 0xd7, 0xcd];
    if (todos(d, BR, toss, toss + BR.length).length !== 1 || todos(d, BR, check, check + BR.length).length !== 1) return null;
    // wMoney (CompareMoney de la tienda)
    const mo = uno(d, [0x11, _, _, 0x01, M.op ? 0xc5 : 0xc3, 0xff, 0x3e, 0x03, 0xcd]);
    if (mo == null) return null;
    const wMoney = w(d, mo + 1);
    // Descripciones de objetos (opcional): tabla de punteros donde 0x19, 0x2D y 0x32 (TERU-SAMA) comparten el texto «¿?»
    let desc = null;
    const textos = todos(d, [0xe4, 0xe6, 0x50]);
    for (const t of textos) {
      const b = t >> 14, pa = dir(t);
      const esNada = (T, k) => { const x = b * BANCO + w(d, T + k * 2) - 0x4000; return d[x] === 0xe4 && d[x + 1] === 0xe6 && d[x + 2] === 0x50; };
      for (const q of todos(d, [pa & 255, pa >> 8], b * BANCO, (b + 1) * BANCO)) {
        const T = q - 0x18 * 2;
        if (T >= b * BANCO && [0x18, 0x2c, 0x31].every(k => esNada(T, k)) && [0, 0x1f, 0x2d].every(k => !esNada(T, k))) { desc = { banco: b, entrada: T + (RECORDADOR_IDX - 1) * 2 }; break; }
      }
      if (desc) break;
    }
    const a = [...d.slice(attr, attr + 7)];
    const parcheado = a.every((x, i) => x === ATTR_REC[i]);
    if (!parcheado && !a.every((x, i) => x === ATTR_ORIG[i])) return null;
    let coste = null;
    if (parcheado) {
      const p = ef(RECORDADOR_IDX) - 8;
      if (MARCA.some((x, i) => d[p + i] !== x)) return null;
      const t = d[p + 4];
      coste = t === 1 ? { tipo: 'dinero', cantidad: (d[p + 5] << 16) | (d[p + 6] << 8) | d[p + 7] } : t === 2 ? { tipo: 'objeto', objeto: d[p + 5] } : { tipo: 'gratis' };
    }
    return {
      attr, entrada, banco: b3, parcheado, coste, desc,
      r: { selMon, wEfecto, limpiar, gppl, bAtq, tAtq, moveName, copyName1, predef, apodos, getNick, printText, wSel, placeString, copyHdr, lmh, wCursor, wScroll, scrolling, wJoy, close, mbox, gfb, gfw, wNumItems, wCambio, toss, check, wMoney },
    };
  } catch { return null; }
}
export const leerRecordador2 = d => { const l = localizarRecordador2(d); return l?.parcheado ? l.coste : null; };

/** coste = { tipo: 'gratis' } | { tipo: 'dinero', cantidad } | { tipo: 'objeto', objeto: índice }
 *  textos = { nada, que, coste, falta } (ya codificados, con su fin) */
export function escribirRecordador2(d, loc, coste, textos, poner, reservar) {
  if (loc.parcheado) return;
  const R = loc.r, M = ram2(d).num, LISTA = M.listaLibre, NIVEL = LISTA - 1;
  const tipo = coste.tipo === 'dinero' ? 1 : coste.tipo === 'objeto' ? 2 : 0;
  const cant = tipo === 1 ? Math.max(1, Math.min(999999, coste.cantidad | 0)) : 0;
  const v = tipo === 1 ? [(cant >> 16) & 255, (cant >> 8) & 255, cant & 255] : tipo === 2 ? [coste.objeto, 0, 0] : [0, 0, 0];

  const ensamblar = base => {
    const c = [], et = {}, rel = [], abs = [];
    const b = (...x) => c.push(...x);
    const L = n => { et[n] = c.length; };
    const jr = (op, e) => { b(op, 0); rel.push([c.length - 1, e]); };
    const ab = (op, e) => { b(op, 0, 0); abs.push([c.length - 2, e]); };
    const dw = e => { b(0, 0); abs.push([c.length - 2, e]); };
    const call = x => b(0xcd, x & 255, x >> 8);
    const jp = x => b(0xc3, x & 255, x >> 8);
    const ldA = x => b(0xfa, x & 255, x >> 8), stA = x => b(0xea, x & 255, x >> 8);
    const ldHL = x => b(0x21, x & 255, x >> 8);
    b(...MARCA, tipo, ...v);
    L('ini');
    b(0x06, 0x01); call(R.selMon); ab(0xda, 'salir0');            // elegir Pokémon (B / Huevo: salir)
    b(0x3e, 0x1f); call(R.gppl); b(0x7e); stA(NIVEL);              // nivel
    // puntero a su lista de movimientos por nivel
    ldA(M.curPartySpecies); b(0x3d, 0x4f, 0x06, 0x00); ldHL(R.tAtq); b(0x09, 0x09, 0x3e, R.bAtq); call(R.gfw);
    L('evo'); b(0x3e, R.bAtq); call(R.gfb); b(0x23, 0xa7); jr(0x20, 'evo');
    b(0x11, (LISTA + 1) & 255, (LISTA + 1) >> 8);                 // de = final de la lista
    L('bucle'); b(0x3e, R.bAtq); call(R.gfb); b(0x23, 0xa7); jr(0x28, 'fin');
    b(0x47, 0x3e, R.bAtq); call(R.gfb); b(0x23, 0x4f);             // b = nivel, c = movimiento
    ldA(NIVEL); b(0xb8); jr(0x38, 'bucle');                         // aún no llega a ese nivel
    b(0xe5, 0x3e, 0x02); call(R.gppl); b(0x06, 0x04);              // ¿ya lo sabe?
    L('sabe'); b(0x2a, 0xb9); jr(0x28, 'saltar'); b(0x05); jr(0x20, 'sabe');
    ldHL(LISTA + 1);                                                // ¿ya está en la lista?
    L('dup'); b(0x7d, 0xbb); jr(0x28, 'nuevo'); b(0x2a, 0xb9); jr(0x28, 'saltar'); jr(0x18, 'dup');
    L('nuevo'); b(0x7b, 0xfe, (LISTA + 1 + MAX) & 255); jr(0x30, 'saltar'); b(0x79, 0x12, 0x13);
    L('saltar'); b(0xe1); jr(0x18, 'bucle');
    L('fin'); b(0x3e, 0xff, 0x12, 0x7b, 0xd6, (LISTA + 1) & 255); stA(LISTA);
    b(0xa7); jr(0x20, 'hay');
    ldA(M.curPartyMon); ldHL(R.apodos); call(R.getNick); ab(0x21, 'tNada'); call(R.printText); ab(0xc3, 'salir0');
    L('hay');
    if (tipo) { ab(0xcd, 'puede'); ab(0xda, 'falta'); ab(0x21, 'tCoste'); call(R.printText); }
    ab(0x21, 'tQue'); call(R.printText);
    ab(0x21, 'menu'); call(R.lmh); b(0x3e, 0x01); stA(R.wCursor); b(0xaf); stA(R.wScroll);
    call(R.scrolling);
    ldA(R.wJoy); b(0xfe, 0x02); ldA(R.wSel); jr(0x20, 'a'); b(0x3e, 0xff); L('a');
    call(R.close); b(0xfe, 0xff); ab(0xca, 'salir0');
    stA(M.putativeMove); stA(M.namedObject); call(R.moveName); call(R.copyName1);
    b(0x3e, 0x00); call(R.predef);                                  // LearnMove
    b(0x78, 0xa7); ab(0xca, 'salir0');
    if (tipo) ab(0xcd, 'cobrar');
    jp(R.limpiar);
    L('salir0'); b(0xaf); stA(R.wEfecto); jp(R.limpiar);
    L('falta'); ab(0x21, 'tFalta'); call(R.printText); ab(0xc3, 'salir0');
    if (tipo === 1) {
      // puede: carry si no llega el dinero; cobrar: lo resta (wMoney, 3 bytes, el más alto primero)
      L('puede'); ldHL(R.wMoney + 2); b(0x7e, 0xd6, v[2], 0x2b, 0x7e, 0xde, v[1], 0x2b, 0x7e, 0xde, v[0], 0xc9);
      L('cobrar'); ldHL(R.wMoney + 2); b(0x7e, 0xd6, v[2], 0x77, 0x2b, 0x7e, 0xde, v[1], 0x77, 0x2b, 0x7e, 0xde, v[0], 0x77, 0xc9);
    } else if (tipo === 2) {
      // puede: carry si NO lo tiene (CheckItem da carry si lo tiene); cobrar: TossItem de 1
      L('puede'); ldA(M.curItem); b(0xf5, 0x3e, v[0]); stA(M.curItem); ldHL(R.wNumItems); call(R.check); b(0x3f, 0xc1, 0x78); stA(M.curItem); b(0xc9);
      L('cobrar'); ldA(M.curItem); b(0xf5, 0x3e, v[0]); stA(M.curItem); b(0x3e, 0x01); stA(R.wCambio); ldHL(R.wNumItems); call(R.toss); b(0xf1); stA(M.curItem); b(0xc9);
    }
    // función del menú: nombre del movimiento
    L('nombre'); b(0xd5); ldA(R.wSel); stA(M.namedObject); call(R.moveName); b(0xe1); jp(R.placeString);
    L('nada'); b(0xc9);
    // cabecera y datos del menú (como la tienda)
    L('menu'); b(0x40, 0x03, 0x01, 0x0b, 0x13); dw('menuD'); b(0x01);
    L('menuD'); b(0x10, 0x04, 0x08, 0x01, 0x00, LISTA & 255, LISTA >> 8, loc.banco); dw('nombre'); b(loc.banco); dw('nada'); b(loc.banco); dw('nada');
    L('tNada'); b(...textos.nada);
    L('tQue'); b(...textos.que);
    L('tCoste'); if (tipo) b(...textos.coste);
    L('tFalta'); if (tipo) b(...textos.falta);
    for (const [i, e] of rel) { const r = et[e] - (i + 1); if (r < -128 || r > 127) throw new Error('recordador: salto fuera de alcance'); c[i] = r & 255; }
    for (const [i, e] of abs) { const x = base + et[e]; c[i] = x & 255; c[i + 1] = x >> 8; }
    return { c, ini: et.ini };
  };
  // las instrucciones «dw(…)» dejan un byte de más delante: se quitan
  const limpiarNull = c => c;
  const n = ensamblar(0).c.length;
  const p = reservar(loc.banco, n), a = dir(p);
  const { c, ini } = ensamblar(a);
  poner(p, c);
  const e = a + ini;
  poner(loc.entrada, [e & 255, e >> 8]);
  poner(loc.attr, ATTR_REC);
  if (loc.desc && textos.desc) {
    try { const q = reservar(loc.desc.banco, textos.desc.length), x = dir(q); poner(q, textos.desc); poner(loc.desc.entrada, [x & 255, x >> 8]); } catch { /* sin espacio: se queda «¿?» */ }
  }
}
