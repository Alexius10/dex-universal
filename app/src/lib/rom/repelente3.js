// v1.17: Repelente infinito en Rojo Fuego / Verde Hoja.
// - El Repelente (0x56) pasa a objeto clave (bolsillo 2, precio 0, no se tira) y va en la mochila al empezar.
// - ItemUseOutOfBattle_Repel (su función de uso) salta a una rutina propia: si VAR_REPEL_STEP_COUNT (0x4020) es 0, hace
//   lo de siempre (sonido y Task_UseRepel, que pone los pasos); si no, la pone a 0 y dice «El REPELENTE se ha desactivado.».
// - En Task_UseRepel, la llamada a RemoveUsedItem pasa a una copia que solo escribe «usó el REPELENTE» (no lo gasta).
// - UpdateRepelCounter no descuenta pasos (subs r4, r0, #1 → adds r4, r0, #0).
// Todo se localiza leyendo el código original del juego. Comprobado en el emulador (Rojo Fuego ES).
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
const MARCA = [0x46, 0x52, 0x45, 0x50]; // «FREP»
const RUTINA = '10b50006040e1948194b00f02df8000400280bd12920174b00f026f81648a1000919c9000918154808600be00f480021134b00f019f8201c0221124a124b134c00f013f810bc01bc004710b5104c20881049114b00f008f810481149114b00f003f810bc01bc004718472047';
const USADO = 74; // segunda entrada de la rutina
const VENEER = [0x00, 0x4b, 0x18, 0x47]; // ldr r3, [pc, #0]; bx r3; .word destino
export const REPEL = 0x56;
// v1.33: Esmeralda (fuente: asm/repelente3e.s). VAR_REPEL_STEP_COUNT es 0x4021 y la función de uso es distinta.
const RUTINA_E = '10b50006040e1748174b00f01af80004002807d1a0000019c00014490918144808600be00f480021124b00f00af8201c0121114a114b124c00f004f810bc01bc00471847204700b50e4800880e490f4bfff7f7ff0e480f490f4bfff7f2ff01bc0047c046';
const USADO_E = 0x46;
// v1.37: Rubí/Zafiro (fuente: asm/repelente3rs.s). Sustituye a ItemUseOutOfBattle_Repel entera; 13 literales.
const RUTINA_RS = '30b50006040e1648164b00f027f80004002814d11248fa21134b00f01ff8134b00f01cf8124800881249134b00f016f812481349134b00f011f8104905e008480021094b00f00af80f49201c0f4a01230f4d00f004f830bc01bc004718472847';
// «El REPELENTE se ha desactivado.» + esperar botón + fin
const TEXTO_OFF = [...hex('bfe000ccbfcabfc6bfc8cebf00e7d900dcd500d8d9e7d5d7e8ddead5d8e3ad'), 0xfc, 0x09, 0xff];

const blDest = (d, o) => { const h = u16(d, o), l = u16(d, o + 2); if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null; let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; return o + 4 + off; };
const bls = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const t = blDest(d, o); if (t != null) { r.push([o, t]); o += 2; } } return r; };
const literales = (d, ini, fin) => { const r = []; for (let k = ini; k < fin; k += 2) { const ins = u16(d, k); if ((ins & 0xf800) === 0x4800) r.push(u32(d, ((k + 4) & ~3) + (ins & 0xff) * 4)); } return r; };
const P_CONTADOR = [0x00, 0x28, null, 0xd0, null, 0x1e, 0x24, 0x04, 0x24, 0x0c, 0x28, 0x1c, 0x21, 0x1c];
function contador(d, VAR = 0x4020) {
  const r = [];
  for (let i = 0x40000; i < 0x200000; i += 2) {
    if (!P_CONTADOR.every((b, k) => b === null || d[i + k] === b)) continue;
    if ((d[i + 4] === 0x44 && d[i + 5] === 0x1e) || (d[i + 4] === 0x04 && d[i + 5] === 0x1c)) {
      // que sea el de 0x4020: el ldr anterior carga 0x4020
      if (literales(d, i - 12, i).includes(VAR)) r.push(i + 4);
    }
  }
  return r.length === 1 ? r[0] : -1;
}

/** tablaObjetos: offset de la tabla de objetos (44 bytes por objeto) */
export function localizarRepelente3(d, tablaObjetos) {
  const e = tablaObjetos + REPEL * 44;
  const fn = (u32(d, e + 28) & ~1) - PTR;
  if (fn <= 0 || fn >= d.length) return null;
  const rs = localizarRS(d, fn, e); if (rs) return rs; // v1.37: Rubí/Zafiro
  if (d[e + 26] === 5 || literales(d, fn, fn + 0x10)[0] === 0x4021) return localizarE(d, fn, e); // v1.33: Esmeralda
  const cont = contador(d);
  // ¿Ya parcheado?
  if (VENEER.every((b, k) => d[fn + k] === b)) {
    const r = u32(d, fn + 4) - 1 - PTR;
    return { fn, parcheado: MARCA.every((b, k) => d[r - 4 + k] === b), cont };
  }
  const B = bls(d, fn, 0x48), L = literales(d, fn, fn + 0x48);
  if (B.length < 3 || L[0] !== 0x4020 || L.length < 5) return null;
  const [varGet, playSE, disp] = [B[0][1], B[1][1], B[2][1]];
  // Por valor (en el código hay datos que parecen instrucciones ldr): gTasks en IWRAM, Task_UseRepel cerca, y la
  // función de vuelta al menú = último puntero a código
  const rom = v => v >>> 24 === 0x08 && (v & 1);
  const tasks = L.find(v => v >>> 24 === 0x03), taskfn = L.find(v => rom(v) && Math.abs((v - PTR) - fn) < 0x400), cb = [...L].reverse().find(v => rom(v) && v !== taskfn);
  if (!tasks || !taskfn || !cb) return null;
  const tf = (taskfn & ~1) - PTR, BT = bls(d, tf, 0x50);
  if (BT.length < 6) return null;
  const varSet = BT[3][1], [sitioUsado, usedItem] = BT[4];
  const BU = bls(d, usedItem, 0x40), L2 = literales(d, usedItem, usedItem + 0x40);
  const ew = L2.filter(v => v >>> 24 === 0x02), txt = L2.find(v => v >>> 24 === 0x08 && !(v & 1));
  if (BU.length < 7 || ew.length < 3 || !txt) return null;
  const LU = [ew[0], ew[1], ew[2], txt];
  return {
    fn, parcheado: false, cont, sitioUsado, e,
    lits: [0x4020, varGet + PTR + 1, playSE + PTR + 1, tasks, taskfn, varSet + PTR + 1, 0 /* texto */, cb, disp + PTR + 1,
      LU[0], LU[1], BU[5][1] + PTR + 1, LU[2], LU[3], BU[6][1] + PTR + 1],
  };
}

// v1.37: Rubí/Zafiro: ItemUseOutOfBattle_Repel hace todo ella misma (VarGet, VarSet, PrepareItemUseMessage, que gasta el
// objeto, y DisplayItemMessageOnField(taskId, texto, CleanUpItemMenuMessage, 1))
function localizarRS(d, fn, e) {
  if (VENEER.every((b, k) => d[fn + k] === b)) {
    const r = u32(d, fn + 4) - 1 - PTR, c = hex(RUTINA_RS);
    if (!c.every((b, k) => d[r + k] === b)) return null;
    return { fn, parcheado: MARCA.every((b, k) => d[r - 4 + k] === b), cont: contador(d, 0x4021), esRS: true, e, rutina: r };
  }
  const B = bls(d, fn, 0x60), L = literales(d, fn, fn + 0x60);
  if (B.length < 6 || L[0] !== 0x4021) return null;
  const prep = B[3][1];
  // PrepareItemUseMessage: push {r4,lr}; ldr r4,=gSpecialVar_ItemId; ldrh r0,[r4]; movs r1,#1; bl RemoveBagItem; bl …
  if (!(u16(d, prep) === 0xb510 && (u16(d, prep + 2) & 0xff00) === 0x4c00 && u16(d, prep + 4) === 0x8820 && u16(d, prep + 6) === 0x2101)) return null;
  const BP = bls(d, prep, 0x24), LP = literales(d, prep, prep + 0x20);
  if (BP.length < 4 || LP.length < 4) return null;
  const [itemId, sv2, sv4, txt] = LP;
  const cb = L.find(v => v >>> 24 === 0x08 && (v & 1));
  if (!cb) return null;
  return { fn, parcheado: false, cont: contador(d, 0x4021), esRS: true, e,
    lits: [0x4021, B[0][1] + PTR + 1, B[2][1] + PTR + 1, BP[1][1] + PTR + 1, itemId, sv2, BP[2][1] + PTR + 1, sv4, txt, BP[3][1] + PTR + 1, 0 /* texto */, cb, B[4][1] + PTR + 1] };
}

// v1.33: Esmeralda
function localizarE(d, fn, e) {
  const cont = contador(d, 0x4021);
  if (VENEER.every((b, k) => d[fn + k] === b)) {
    const r = u32(d, fn + 4) - 1 - PTR;
    return { fn, parcheado: MARCA.every((b, k) => d[r - 4 + k] === b), cont, esE: true, e };
  }
  const B = bls(d, fn, 0x48), L = literales(d, fn, fn + 0x48);
  const rom = v => v >>> 24 === 0x08 && (v & 1);
  // ItemUseOutOfBattle_Repel: VarGet(0x4021); gTasks; Task_StartUseRepel; …; DisplayItemMessage(taskId, 1, texto, CloseItemMessage)
  if (B.length < 3 || L[0] !== 0x4021) return null;
  const varGet = B[0][1], tasks = L.find(v => v >>> 24 === 0x03), start = L.find(v => rom(v) && Math.abs((v - PTR) - fn) < 0x200);
  const close = [...L].reverse().find(v => rom(v) && v !== start), disp = B[2][1];
  if (!tasks || !start || !close) return null;
  const L2 = literales(d, (start & ~1) - PTR, (start & ~1) - PTR + 0x40);
  const use = L2.find(v => rom(v) && v !== start);
  if (!use) return null;
  const BT = bls(d, (use & ~1) - PTR, 0x50);
  if (BT.length < 6) return null;
  const varSet = BT[2][1], [sitioUsado, remove] = BT[3];
  // RemoveUsedItem: push {r4,lr}; ldr r4,=gSpecialVar_ItemId; ldrh r0,[r4]; movs r1,#1; bl RemoveBagItem
  if (!(u16(d, remove) === 0xb510 && (u16(d, remove + 2) & 0xff00) === 0x4c00 && u16(d, remove + 4) === 0x8820 && u16(d, remove + 6) === 0x2101 && blDest(d, remove + 8) != null)) return null;
  // de RemoveUsedItem: CopyItemName y StringExpandPlaceholders (2.º y 3.er bl) y sus literales
  const BR = bls(d, remove, 0x20), LR = literales(d, remove, remove + 0x18);
  const ram = LR.filter(v => v >>> 24 === 0x02), txt = LR.find(v => v >>> 24 === 0x08 && !(v & 1));
  if (BR.length < 3 || ram.length < 3 || !txt) return null;
  return { fn, parcheado: false, cont, sitioUsado, e, esE: true,
    lits: [0x4021, varGet + PTR + 1, tasks, start, varSet + PTR + 1, 0 /* texto */, close, disp + PTR + 1, ram[0], ram[1], BR[1][1] + PTR + 1, ram[2], txt, BR[2][1] + PTR + 1] };
}

export function leerRepelente3(d, tablaObjetos) {
  const m = localizarRepelente3(d, tablaObjetos);
  return !!m?.parcheado;
}

export function escribirRepelente3(d, poner, reservar, tablaObjetos) {
  const m = localizarRepelente3(d, tablaObjetos);
  if (!m) throw new Error('no se encontró el uso del Repelente');
  if (m.parcheado) return;
  if (m.cont < 0) throw new Error('no se encontró el contador de pasos del Repelente');
  if (m.fn % 4) throw new Error('posición inesperada del uso del Repelente');
  if (m.esRS) { // v1.37: Rubí/Zafiro: un solo salto; el Repelente no se gasta porque la rutina no llama a RemoveBagItem
    const cod = hex(RUTINA_RS), q = reservar(4 + cod.length + 13 * 4 + TEXTO_OFF.length), r = q + 4, texto = r + cod.length + 52;
    const w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
    poner(q, [...MARCA, ...cod, ...m.lits.map((v, k) => (k === 10 ? texto + PTR : v)).flatMap(w32), ...TEXTO_OFF]);
    poner(m.fn, [...VENEER, ...w32(r + PTR + 1)]);
    poner(m.cont, [0x04, 0x1c]);
    poner(m.e + 16, [0, 0]); poner(m.e + 24, [1]); poner(m.e + 26, [5]);
    return;
  }
  const cod = hex(m.esE ? RUTINA_E : RUTINA), nL = m.esE ? 14 : 15;
  const q = reservar(4 + cod.length + 4 * nL + TEXTO_OFF.length);
  const r = q + 4, texto = r + cod.length + 4 * nL;
  const lits = m.lits.map((v, k) => (k === (m.esE ? 5 : 6) ? texto + PTR : v));
  const w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  poner(q, [...MARCA, ...cod, ...lits.flatMap(w32), ...TEXTO_OFF]);
  // ItemUseOutOfBattle_Repel → rutina; justo detrás, un segundo salto para «usado sin gastar»
  poner(m.fn, [...VENEER, ...w32(r + PTR + 1), ...VENEER, ...w32(r + (m.esE ? USADO_E : USADO) + PTR + 1)]);
  // bl RemoveUsedItem de Task_UseRepel → segundo salto
  const off = (m.fn + 8) - (m.sitioUsado + 4);
  poner(m.sitioUsado, [((off >> 12) & 0xff), 0xf0 | ((off >> 20) & 0x07), ((off >> 1) & 0xff), 0xf8 | ((off >> 9) & 0x07)]);
  // Sin descontar pasos
  poner(m.cont, [0x04, 0x1c]);
  // Objeto clave: precio 0, importancia 1, bolsillo de objetos clave (2 en Rojo Fuego, 5 en Esmeralda)
  poner(m.e + 16, [0, 0]); poner(m.e + 24, [1]); poner(m.e + 26, [m.esE ? 5 : 2]);
}

/** DisplayItemMessage y la función de vuelta al menú de la mochila (de la función de uso del Repelente, original o ya
 * parcheada) — para otros objetos de uso en el campo (Botiquín) */
export function mensajeObjeto3(d, tablaObjetos) {
  const m = localizarRepelente3(d, tablaObjetos);
  if (!m) return null;
  if (m.esRS) { const L = (m.parcheado ? m.rutina + hex(RUTINA_RS).length : -1); return { cb: m.parcheado ? u32(d, L + 11 * 4) : m.lits[11], disp: m.parcheado ? u32(d, L + 12 * 4) : m.lits[12], esRS: true }; }
  if (m.esE) {
    if (m.parcheado) { const r = u32(d, m.fn + 4) - 1 - PTR, L = r + hex(RUTINA_E).length; return { cb: u32(d, L + 6 * 4), disp: u32(d, L + 7 * 4), esE: true }; }
    return { cb: m.lits[6], disp: m.lits[7], esE: true };
  }
  if (m.parcheado) { const r = u32(d, m.fn + 4) - 1 - PTR, L = r + hex(RUTINA).length; return { cb: u32(d, L + 7 * 4), disp: u32(d, L + 8 * 4) }; }
  return { cb: m.lits[7], disp: m.lits[8] };
}
