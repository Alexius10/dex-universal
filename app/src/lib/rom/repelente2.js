// Repelente infinito para Cristal (v0.52).
//
// El Repelente pasa a ser un objeto clave (bolsillo de objetos clave, no se puede tirar, se puede registrar con SELECT)
// que se activa y se desactiva:
//  - ItemEffects[REPELENTE] apunta a una rutina nueva del banco 3: si wRepelEffect es 0 lo pone a 0xFF y muestra el
//    texto de «Usaste…» sin gastar el objeto; si no, lo pone a 0 y muestra «Agotado el efecto del REPELENTE».
//  - DoRepelStep: el valor 0xFF no se descuenta con los pasos (Superrepelente y Máximo Repelente siguen igual).
//  - CheckRepelEffect: los legendarios errantes (Raikou y Entei, ranuras 1 y 2) aparecen aunque el Repelente esté activo.
//    El resto funciona como el original: pasan los salvajes de nivel igual o mayor que el primer Pokémon no debilitado.
// Las rutinas van al espacio libre de sus bancos (reservar). wRepelEffect se guarda con la partida.

const BANCO = 0x4000;
const REPEL = 0x14, ATTR_LEN = 7;
const W_REPEL = [0xa1, 0xdc], W_SALVAJE = [0x2e, 0xd2], W_ERRANTE1 = [0xcf, 0xdf], W_ERRANTE2 = [0xd6, 0xdf]; // WRAM de Cristal (igual en la versión española)
const ATTR_CLAVE = [0x00, 0x00, 0x00, 0x00, 0x80, 0x02, 0x40]; // precio 0, sin efecto, CANT_TOSS, bolsillo KEY_ITEM, menú CURRENT / batalla NOUSE
const _ = null;

function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const dir = o => (o % BANCO) + (o < BANCO ? 0 : 0x4000);
const rom = (banco, a) => banco * BANCO + a - (banco ? 0x4000 : 0);

/** Sitios del código. null si la ROM no tiene la forma esperada. */
export function localizarRepelente2(d) {
  // Atributos de objetos: Master Ball y Ultra Ball (precio 1200) al principio de la tabla
  const at = todos(d, [0, 0, 0, 0, 0x40, 0x03, 0x06, 0xb0, 0x04, 0, 0, 0x40, 0x03, 0x06]);
  if (at.length !== 1) return null;
  const attr = at[0] + (REPEL - 1) * ATTR_LEN;
  // SuperRepelEffect / MaxRepelEffect / RepelEffect / UseRepel
  const ef = todos(d, [0x06, 0xc8, 0x18, _, 0x06, 0xfa, 0x18, _, 0x06, 0x64, 0xfa, ...W_REPEL, 0xa7, 0x21]);
  if (ef.length !== 1) return null;
  const sup = ef[0], banco3 = sup >> 14;
  // UseRepel termina en «jp UseItemText»
  const ui = sup + 8 + 2 + 14;
  if (d[ui] !== 0xc3) return null;
  const useItemText = rom(banco3, u16(d, ui + 1));
  // UseItemText: ld hl,ItemUsedText / call PrintText / call SFX / call WaitPressAorB_BlinkCursor
  if (todos(d, [0x21, _, _, 0xcd, _, _, 0xcd, _, _, 0xcd, _, _], useItemText, useItemText + 12).length !== 1) return null;
  const textoUsado = [...d.slice(useItemText, useItemText + 12)];
  const printText = u16(d, useItemText + 4), esperar = u16(d, useItemText + 10);
  // ItemEffects: la entrada del Superrepelente (0x2A) y la del Máximo Repelente (0x2B)
  const s16 = dir(sup), m16 = dir(sup + 4), r16 = dir(sup + 8);
  const tb = todos(d, [s16 & 255, s16 >> 8, m16 & 255, m16 >> 8], banco3 * BANCO, (banco3 + 1) * BANCO).map(o => o - (0x2a - REPEL) * 2);
  if (tb.length !== 1) return null;
  const entrada = tb[0];
  // DoRepelStep (original o ya parcheado)
  let paso = todos(d, [0xfa, ...W_REPEL, 0xa7, 0xc8, 0x3d, 0xea, ...W_REPEL, 0xc0, 0x3e]);
  const pasoP = todos(d, [0xcd, _, _, 0, 0, 0, 0xea, ...W_REPEL, 0xc0, 0x3e]);
  // CheckRepelEffect
  const chk = todos(d, [0xfa, ...W_REPEL, 0xa7, 0x28, _, 0x21, 0x01, 0xdd]);
  const chkP = todos(d, [0xcd, _, _, 0x28, _, 0x00, 0x21, 0x01, 0xdd]);
  const parcheado = u16(d, entrada) !== r16;
  if (parcheado) {
    if (pasoP.length !== 1 || chkP.length !== 1) return null;
    return { parcheado, attr, entrada };
  }
  if (paso.length !== 1 || chk.length !== 1) return null;
  paso = paso[0];
  // Texto de «Agotado el efecto del REPELENTE»: ld a,BANCO / ld hl,RepelWoreOffScript tras DoRepelStep → writetext
  const sb = d[paso + 11], sp = rom(sb, u16(d, paso + 13));
  if (d[sp] !== 0x47 || d[sp + 1] !== 0x4c) return null;
  const tx = rom(sb, u16(d, sp + 2));
  if (d[tx] !== 0x16 || d[tx + 4] !== 0x50) return null;
  const textoAgotado = [...d.slice(tx, tx + 5)];
  // Comprobación: las direcciones de los errantes y del salvaje elegido están en el mismo banco que CheckRepelEffect
  const bw = chk[0] >> 14;
  if (!todos(d, [0x21, 0xd1, 0xdf], bw * BANCO, (bw + 1) * BANCO).length || !todos(d, [0xea, ...W_SALVAJE], bw * BANCO, (bw + 1) * BANCO).length) return null;
  return { parcheado, attr, entrada, paso, chk: chk[0], textoUsado, textoAgotado, printText, esperar, repelEffect: r16 };
}

/** true si la ROM ya lleva el Repelente infinito */
export function leerRepelente2(d) {
  const l = localizarRepelente2(d);
  return !!(l?.parcheado && ATTR_CLAVE.every((x, i) => d[l.attr + i] === x));
}

/** Escribe el parche. `reservar(banco, n)` da una posición de ROM libre en ese banco. */
export function escribirRepelente2(d, loc, poner, reservar) {
  if (loc.parcheado) return;
  const b3 = loc.entrada >> 14;
  // Rutina del objeto (banco 3)
  const r = [];
  r.push(0xfa, ...W_REPEL, 0xa7, 0x20, 0x10);          // ld a,[wRepelEffect] / and a / jr nz,.quitar
  r.push(0x3d, 0xea, ...W_REPEL);                        // dec a (0xFF) / ld [wRepelEffect],a
  r.push(...loc.textoUsado.slice(0, 9), 0xc3, loc.esperar & 255, loc.esperar >> 8); // texto «Usaste…», sonido, jp esperar
  const quitar = r.length;
  r.push(0xaf, 0xea, ...W_REPEL, 0x21, 0, 0, 0xcd, loc.printText & 255, loc.printText >> 8, 0xc3, loc.esperar & 255, loc.esperar >> 8);
  const ptx = r.length;
  r.push(...loc.textoAgotado);
  if (quitar !== 6 + 4 + 12) throw new Error('repelente: rutina mal montada');
  const p3 = reservar(b3, r.length), a3 = dir(p3);
  r[quitar + 5] = (a3 + ptx) & 255; r[quitar + 6] = (a3 + ptx) >> 8;
  poner(p3, r);
  poner(loc.entrada, [a3 & 255, a3 >> 8]);
  // Atributos: objeto clave
  poner(loc.attr, ATTR_CLAVE);
  // DoRepelStep: 0xFF no se descuenta. El stub devuelve al llamador de DoRepelStep (pop) si el valor es 0 o 0xFF.
  const bp = loc.paso >> 14;
  const sp = [0xfa, ...W_REPEL, 0x3c, 0xfe, 0x02, 0x38, 0x03, 0x3d, 0x3d, 0xc9, 0xf1, 0xaf, 0xc9];
  const pp = reservar(bp, sp.length), ap = dir(pp);
  poner(pp, sp);
  poner(loc.paso, [0xcd, ap & 255, ap >> 8, 0, 0, 0]);
  // CheckRepelEffect: z = hay combate (sin Repelente, o salvaje = Raikou/Entei errante)
  const bc = loc.chk >> 14;
  const sc = [0xfa, ...W_REPEL, 0xa7, 0xc8, 0xfa, ...W_SALVAJE, 0x21, ...W_ERRANTE1, 0xbe, 0xc8, 0x21, ...W_ERRANTE2, 0xbe, 0xc9];
  const pc = reservar(bc, sc.length), ac = dir(pc);
  poner(pc, sc);
  const salto = d[loc.chk + 5] + 1; // el jr z pasa del byte 4 al 3
  poner(loc.chk, [0xcd, ac & 255, ac >> 8, 0x28, salto, 0x00]);
}
