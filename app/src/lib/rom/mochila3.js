// v1.14: objetos en la mochila y banderas al empezar partida nueva (Rojo Fuego / Verde Hoja).
// NewGameInitData llama a NewGameInitPCItems (vacía el PC y le pone una Poción). Esa función se cambia por un salto a
// una rutina propia que hace lo mismo y, además, AddBagItem(objeto, cantidad) y FlagSet(bandera) de dos listas.
// Todo se localiza por patrones: la tabla de comandos de script (additem 0x44 → AddBagItem; setflag 0x29 → FlagSet) y
// la lista de objetos del PC al empezar (Poción ×1).
// Comprobado en el emulador (Rojo Fuego ES): los dos tickets salen en Obj. clave y las banderas 0x84A/0x84B quedan puestas.
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const MARCA = [0x46, 0x4d, 0x4f, 0x43]; // «FMOC»
// Rutina Thumb (posición libre, alineada a 4). Literales: ClearPCItems, AddPCItem, lista del PC, AddBagItem, FlagSet,
// lista de objetos, lista de banderas.
const RUTINA = '10b5134b00f022f8134c2088002807d06188002904d00f4b00f018f80434f4e7104c2088002805d061880c4b00f00ef80434f6e70c4c2088002804d0084b00f005f80234f7e710bc01bc00471847c046';
// Salto: push {lr}; ldr r0, =rutina; bl r0; pop {r0}; bx r0 (alineado a 4; literal en +16)
const SALTO = '00b5034800f002f801bc00470047c046';
const hex = h => h.match(/../g).map(x => parseInt(x, 16));

const blDestino = (d, o) => {
  const h = u16(d, o), l = u16(d, o + 2);
  if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null;
  let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1);
  if (off & 0x400000) off -= 0x800000;
  return o + 4 + off;
};
const bls = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const t = blDestino(d, o); if (t != null) { r.push(t); o += 2; } } return r; };

function tablaComandos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n >= 200 && n <= 230) return i;
    i += 4 * n;
  }
  return -1;
}

export function localizarMochila3(d) {
  const t = tablaComandos(d);
  if (t < 0) return null;
  const additem = (u32(d, t + 4 * 0x44) & ~1) - PTR, setflag = (u32(d, t + 4 * 0x29) & ~1) - PTR;
  const ba = bls(d, additem, 60), bf = bls(d, setflag, 16);
  if (ba.length < 5 || bf.length < 2) return null;
  const addBag = ba[4], flagSet = bf[1];
  // ¿Ya parcheada? Buscar el salto (su literal apunta a una rutina con la marca)
  let fn = -1, pcTab = -1;
  const h = hex(SALTO);
  for (let o = 0; o < Math.min(d.length, 0x400000) - 20 && fn < 0; o += 4) {
    if (!h.every((b, k) => d[o + k] === b)) continue;
    const r = u32(d, o + 16) - 1 - PTR;
    if (r > 4 && r < d.length && MARCA.every((b, k) => d[r - 4 + k] === b)) fn = d[o - 2] === 0xc0 && d[o - 1] === 0x46 && (o - 2) % 4 ? o - 2 : o;
  }
  // Si no: lista de objetos del PC al empezar (Poción ×1 y fin); la función que la carga es NewGameInitPCItems
  for (let i = 0x200000; i < d.length - 8 && fn < 0; i += 2) {
    if (u16(d, i) !== 0x0d || u16(d, i + 2) !== 1 || u32(d, i + 4) !== 0) continue;
    const lit = PTR + i;
    for (let j = 0; j < 0x200000; j += 4) if (u32(d, j) === lit) {
      for (let k = j - 2; k > j - 0x80; k -= 2) if ((u16(d, k) & 0xff00) === 0xb500) { fn = k; pcTab = i; break; }
      if (fn >= 0) break;
    }
  }
  const parcheada = esSalto(d, fn) ? leerParche(d, fn) : null;
  if (fn < 0 && !parcheada) return null;
  const bf2 = parcheada ? null : bls(d, fn, 0x50);
  return {
    fn, addBag, flagSet,
    clearPC: parcheada ? parcheada.clearPC : bf2[0], addPC: parcheada ? parcheada.addPC : bf2[1], pcTab: parcheada ? parcheada.pcTab : pcTab,
    objetos: parcheada?.objetos ?? [], banderas: parcheada?.banderas ?? [], rutina: parcheada?.rutina ?? -1,
  };
}

// El salto puede ir 2 bytes después del inicio (nop delante) para quedar alineado
const inicioSalto = fn => (fn % 4 ? fn + 2 : fn);
function esSalto(d, fn) {
  if (fn < 0) return false;
  const s = inicioSalto(fn), h = hex(SALTO);
  return h.every((b, k) => d[s + k] === b);
}
function leerParche(d, fn) {
  const r = u32(d, inicioSalto(fn) + 16) - 1 - PTR;
  if (!MARCA.every((b, k) => d[r - 4 + k] === b)) return null;
  const L = r + 80, lit = k => u32(d, L + 4 * k);
  const objetos = [], banderas = [];
  for (let o = lit(5) - PTR; u16(d, o); o += 4) objetos.push([u16(d, o), u16(d, o + 2)]);
  for (let o = lit(6) - PTR; u16(d, o); o += 2) banderas.push(u16(d, o));
  return { rutina: r, clearPC: lit(0) - 1 - PTR, addPC: lit(1) - 1 - PTR, pcTab: lit(2) - PTR, objetos, banderas };
}

/** Lo que la ROM ya da al empezar (para leer un hack hecho por Fragua) */
export function leerMochila3(d) {
  const m = localizarMochila3(d);
  return m ? { objetos: m.objetos, banderas: m.banderas } : null;
}

/** objetos: [[índice, cantidad]], banderas: [n]. Escribe (o reescribe) el parche. Sin nada: deja la función original si
 * no estaba parcheada; si lo estaba, la rutina queda con listas vacías (hace lo mismo que el original). */
export function escribirMochila3(d, poner, reservar, objetos, banderas) {
  const m = localizarMochila3(d);
  if (!m) throw new Error('no se encontró dónde se prepara la partida nueva');
  if (!objetos.length && !banderas.length && m.rutina < 0) return;
  const listaO = [...objetos.flatMap(([i, c]) => [i & 255, i >> 8, c & 255, c >> 8]), 0, 0, 0, 0];
  const listaB = [...banderas.flatMap(b => [b & 255, b >> 8]), 0, 0];
  const q = reservar(4 + 80 + 28 + listaO.length + listaB.length + 4);
  const r = q + 4, L = r + 80;
  const w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const lits = [m.clearPC + PTR + 1, m.addPC + PTR + 1, m.pcTab + PTR, m.addBag + PTR + 1, m.flagSet + PTR + 1, L + 28 + PTR, L + 28 + listaO.length + PTR].flatMap(w32);
  poner(q, [...MARCA, ...hex(RUTINA), ...lits, ...listaO, ...listaB]);
  const s = inicioSalto(m.fn);
  if (s !== m.fn) poner(m.fn, [0xc0, 0x46]); // nop
  poner(s, [...hex(SALTO), ...w32(r + PTR + 1)]);
}
