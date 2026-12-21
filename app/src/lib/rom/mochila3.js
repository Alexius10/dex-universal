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
// v1.37: en Esmeralda y Rubí/Zafiro el vaciado del PC lleva argumentos (ClearItemSlots(pcItems, 50)) que se preparan antes
// de la llamada; en Rojo Fuego no. La rutina llamaba a la función sin ellos (Esmeralda v1.33-v1.36: vaciaba memoria al
// azar al empezar partida). Ahora la llamada pasa por un «prólogo»: copia de las instrucciones del original entre el push
// y el bl (las cargas de constantes, a su propia tabla), y después salta a la función. Lleva la marca «FPRE» delante.
const MARCA_PRE = [0x46, 0x50, 0x52, 0x45];
function prologo(d, fn) {
  const ins = [];
  for (let o = fn + 2; o < fn + 0x30; o += 2) {
    if (blDestino(d, o) != null) return ins;
    const v = u16(d, o);
    if ((v & 0xf800) === 0x4800) ins.push({ rd: (v >> 8) & 7, val: u32(d, ((o + 4) & ~3) + (v & 0xff) * 4) });
    else ins.push(v);
  }
  return null;
}
// Bytes del prólogo colocado en q (sin la marca): instrucciones, ldr r3,=destino; bx r3; tabla de constantes
function bytesPrologo(ins, q, destino) {
  const n = ins.length + 2, pool = (q + 2 * n + 3) & ~3, cts = [];
  const out = [];
  ins.forEach((x, k) => {
    const a = q + 2 * k;
    if (typeof x === 'number') { out.push(x & 255, x >> 8); return; }
    const imm = (pool + 4 * cts.length - ((a + 4) & ~3)) / 4; cts.push(x.val);
    out.push(imm & 255, 0x48 | x.rd);
  });
  const a = q + 2 * ins.length;
  out.push(((pool + 4 * cts.length - ((a + 4) & ~3)) / 4) & 255, 0x4b, 0x18, 0x47); cts.push(destino);
  while (q + out.length < pool) out.push(0xc0, 0x46);
  for (const c of cts) out.push(c & 255, (c >> 8) & 255, (c >> 16) & 255, c >>> 24);
  return out;
}
// Esmeralda española ya parcheada sin prólogo (v1.33-v1.36): el original era ldr r0,=gSaveBlock1Ptr; ldr r0,[r0];
// movs r1,#0x93; lsls r1,#3; adds r0,r1; movs r1,#0x32 (pokeemerald, comprobado en la ROM)
const PROLOGO_E = [{ rd: 0, val: 0x03005d8c }, 0x6800, 0x2193, 0x00c9, 0x1840, 0x2132];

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
    if (n >= 190 && n <= 230) return i;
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
  const pre = parcheada ? null : prologo(d, fn);
  // ¿la función de vaciar lleva argumentos? (Esmeralda: push…; adds r6,r0,#0; lsls r1,r1,#0x18)
  const conArgs = c => u16(d, c + 2) === 0x1c06 && u16(d, c + 4) === 0x0609;
  const conPre = parcheada && MARCA_PRE.every((b, k) => d[parcheada.clearPC - 4 + k] === b);
  return {
    fn, addBag, flagSet, prologo: pre && pre.some(x => typeof x !== 'number' || (x !== 0x2400 && x !== 0x2500)) ? pre.filter(x => x !== 0x2400 && x !== 0x2500) : null,
    // ya parcheada sin prólogo y con una función que pide argumentos: hace falta arreglarla
    reparar: !!parcheada && !conPre && conArgs(parcheada.clearPC),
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
  // v1.37: el vaciado del PC con sus argumentos, mediante un prólogo
  let clear = m.clearPC + PTR + 1;
  const pre = m.prologo ?? (m.reparar ? PROLOGO_E : null);
  if (pre) {
    const q0 = reservar(4 + 2 * pre.length + 8 + 4 * pre.length + 8);
    const b = bytesPrologo(pre, q0 + 4, clear);
    poner(q0, [...MARCA_PRE, ...b]); clear = q0 + 4 + PTR + 1;
  }
  const listaO = [...objetos.flatMap(([i, c]) => [i & 255, i >> 8, c & 255, c >> 8]), 0, 0, 0, 0];
  const listaB = [...banderas.flatMap(b => [b & 255, b >> 8]), 0, 0];
  const q = reservar(4 + 80 + 28 + listaO.length + listaB.length + 4);
  const r = q + 4, L = r + 80;
  const w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const lits = [clear, m.addPC + PTR + 1, m.pcTab + PTR, m.addBag + PTR + 1, m.flagSet + PTR + 1, L + 28 + PTR, L + 28 + listaO.length + PTR].flatMap(w32);
  poner(q, [...MARCA, ...hex(RUTINA), ...lits, ...listaO, ...listaB]);
  const s = inicioSalto(m.fn);
  if (s !== m.fn) poner(m.fn, [0xc0, 0x46]); // nop
  poner(s, [...hex(SALTO), ...w32(r + PTR + 1)]);
}
