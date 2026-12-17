// v1.21: Recordador (recordador de movimientos como objeto) en Rojo Fuego / Verde Hoja. El objeto sin usar 0x35 pasa a
// objeto clave «RECORDADOR» (icono de la POKé TELE). Al usarlo desde la mochila se cierra la mochila y se lanza un
// script nuevo que hace lo mismo que el TUTOR de MOVIMIENTOS de las islas, gratis: elegir Pokémon, ver los movimientos
// que puede recordar y aprender uno. Los especiales del script se sacan del script del tutor de la propia ROM.
// Uso en el campo como el BUSCAOBJETOS: sItemUseOnFieldCB = cb; SetUpItemUseOnFieldCallback(taskId); y
// cb(taskId) = ScriptContext1_SetupScript(script); DestroyTask(taskId). Fuente: asm/recordador3.s
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
export const RECORDADOR = 0x35;
const BUSCAOBJETOS = 0x105, CANA_VIEJA = 0x106, POKE_TELE = 0x16e;
const RUTINA = '10b50406240e0c490c480860201c0c4b00f003f810bc01bc0047184710b5041c0848094bfff7f9ff201c084bfff7f5ff10bc01bc0047c046';
const CB = 0x1c;
const NOMBRE = hex('ccbfbdc9ccbebbbec9cc'); // RECORDADOR
const blDest = (d, o) => { const h = u16(d, o), l = u16(d, o + 2); if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null; let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; return o + 4 + off; };
const bls = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const t = blDest(d, o); if (t != null) { r.push(t); o += 2; } } return r; };
const ldrs = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const x = u16(d, o); if ((x & 0xf800) === 0x4800) r.push(u32(d, ((o + 4) & ~3) + (x & 0xff) * 4)); } return r; };
const fnObjeto = (d, T, i) => (u32(d, T + 44 * i + 28) & ~1) - PTR;

function tablaComandos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n >= 200 && n <= 230) return i;
    i += 4 * n;
  }
  return -1;
}
/** ScriptContext1_SetupScript: push {r4,r5,lr}; adds r5,r0,#0 … y carga la tabla de comandos */
function setupScript(d, t) {
  const r = new Set();
  for (let i = 0x40000; i < 0x200000; i += 4) {
    if (u32(d, i) !== t + PTR) continue;
    for (let o = i - 2; o > i - 0x40; o -= 2) {
      const x = u16(d, o);
      if ((x & 0xf800) !== 0x4800 || ((o + 4) & ~3) + (x & 0xff) * 4 !== i) continue;
      for (let f = o - 2; f > o - 0x20; f -= 2) if (u16(d, f) === 0xb530 && u16(d, f + 2) === 0x1c05) { r.add(f); break; }
    }
  }
  // ScriptContext2_RunNewScript carga lo mismo pero repite RunScriptCommand en un bucle (salto condicional hacia atrás)
  const bucle = f => { for (let o = f; o < f + 0x30; o += 2) { const x = u16(d, o); if ((x & 0xf000) === 0xd000 && (x & 0xf00) < 0xe00 && x & 0x80) return true; } return false; };
  const c = [...r].filter(f => !bucle(f));
  return c.length === 1 ? c[0] : -1;
}
/** Especiales del tutor de movimientos: elegir Pokémon, contar movimientos, enseñar */
function especialesTutor(d) {
  const P = [0x27, 0x21, 0x04, 0x80, 0x06, 0x00, 0x06, 0x04];
  for (let o = 0x100000; o < 0x400000; o++) {
    if (d[o] !== 0x25 || !P.every((b, k) => d[o + 3 + k] === b) || d[o + 15] !== 0x25) continue;
    if (!(d[o + 18] === 0x21 && d[o + 19] === 0x0d && d[o + 20] === 0x80)) continue;
    for (let k = o + 20; k < o + 0x60; k++) {
      if (d[k] === 0x25 && d[k + 3] === 0x27 && d[k + 4] === 0x21 && d[k + 5] === 0x04 && d[k + 6] === 0x80 && d[k + 7] === 0 && d[k + 8] === 0)
        return { elegir: u16(d, o + 1), contar: u16(d, o + 16), ensenar: u16(d, k + 1) };
    }
  }
  return null;
}

export function leerRecordador3(d, T) {
  const e = T + RECORDADOR * 44;
  return NOMBRE.every((b, k) => d[e + k] === b) && d[e + 26] === 2;
}

export function escribirRecordador3(d, poner, reservar, T, codificar) {
  if (leerRecordador3(d, T)) return;
  const e = T + RECORDADOR * 44;
  if (d[e] !== 0xac) throw new Error('el hueco de objeto para el Recordador ya está en uso');
  const t = tablaComandos(d), ss = t < 0 ? -1 : setupScript(d, t), es = especialesTutor(d);
  const fb = fnObjeto(d, T, BUSCAOBJETOS), bb = bls(d, fb, 0x20), lb = ldrs(d, fb, 0x20);
  const fc = fnObjeto(d, T, CANA_VIEJA), lc = ldrs(d, fc, 0x40).find(v => v >>> 24 === 8 && v & 1);
  const destroy = lc ? bls(d, (lc & ~1) - PTR, 0x20).at(-1) : null;
  const vcb = lb.find(v => v >>> 24 === 2);
  if (ss < 0 || !es || bb.length < 2 || !vcb || destroy == null) throw new Error('no se encontró lo necesario para el Recordador');
  const setup = bb[1];
  const w16 = v => [v & 255, v >> 8], w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const txtHuevo = [...codificar('Un HUEVO no puede recordar'), 0xfe, ...codificar('movimientos.'), 0xff];
  const txtNada = [...codificar('Este POKéMON no tiene'), 0xfe, ...codificar('movimientos que recordar.'), 0xff];
  const desc = [...codificar('Hace que un POKéMON'), 0xfe, ...codificar('recuerde movimientos.'), 0xff];
  const cod = hex(RUTINA);
  // script (direcciones relativas a s): ver la cabecera
  const largo = 1 + 3 + 1 + 5 + 6 + 3 + 5 + 6 + 5 + 6 + 3 + 1 + 5 + 6 + 2 + 2 * (6 + 2 + 5);
  const q = reservar(cod.length + 24 + largo + txtHuevo.length + txtNada.length + desc.length);
  const s = q + cod.length + 24, th = s + largo, tn = th + txtHuevo.length, de = tn + txtNada.length;
  const L = s + 1, FIN = s + 1 + 3 + 1 + 5 + 6 + 3 + 5 + 6 + 5 + 6 + 3 + 1 + 5 + 6, HUEVO = FIN + 2, NADA = HUEVO + 13;
  const P = v => w32(v + PTR);
  const scr = [
    0x69, // lockall
    0x25, ...w16(es.elegir), 0x27, // special ChooseMonForMoveRelearner; waitstate
    0x21, 0x04, 0x80, 0x06, 0x00, 0x06, 0x04, ...P(FIN), // compare VAR_0x8004, 6; goto_if ge FIN
    0x25, ...w16(es.contar), // special (movimientos que puede recordar → VAR_0x8005; huevo → VAR_RESULT)
    0x21, 0x0d, 0x80, 0x01, 0x00, 0x06, 0x01, ...P(HUEVO),
    0x21, 0x05, 0x80, 0x00, 0x00, 0x06, 0x01, ...P(NADA),
    0x25, ...w16(es.ensenar), 0x27, // special TeachMoveRelearnerMove; waitstate
    0x21, 0x04, 0x80, 0x00, 0x00, 0x06, 0x01, ...P(L), // no aprendió nada: volver a elegir
    0x6b, 0x02, // FIN: releaseall; end
    0x0f, 0x00, ...P(th), 0x09, 0x04, 0x05, ...P(L), // HUEVO: msgbox; goto L
    0x0f, 0x00, ...P(tn), 0x09, 0x04, 0x05, ...P(L), // NADA: msgbox; goto L
  ];
  if (scr.length !== largo) throw new Error('script del Recordador mal medido');
  const lits = [vcb, q + CB + PTR + 1, setup + PTR + 1, s + PTR, ss + PTR + 1, destroy + PTR + 1];
  poner(q, [...cod, ...lits.flatMap(w32), ...scr, ...txtHuevo, ...txtNada, ...desc]);
  // Datos del objeto: nombre, id, precio 0, descripción, importancia 1, bolsillo clave, tipo 2 (como el BUSCAOBJETOS)
  poner(e, [...NOMBRE, 0xff, ...Array(14 - NOMBRE.length - 1).fill(0)]);
  poner(e + 14, [RECORDADOR, 0, 0, 0, 0, 0]); poner(e + 20, w32(de + PTR)); poner(e + 24, [1, 0, 2, 2]);
  poner(e + 28, w32(q + PTR + 1));
  const ic = iconos(d);
  if (ic > 0) poner(ic + RECORDADOR * 8, [...d.slice(ic + POKE_TELE * 8, ic + POKE_TELE * 8 + 8)]);
}

function iconos(d) {
  for (let i = 0x300000; i < Math.min(d.length, 0x500000); i += 4) {
    let n = 0; while (n < 900) { const v = u32(d, i + 4 * n); if (v >= PTR && v < PTR + 0x1000000 && !(v & 3)) n++; else break; }
    if (n >= 700 && n <= 800) return i;
    i += 4 * n;
  }
  return -1;
}
