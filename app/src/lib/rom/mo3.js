// v1.20: MO sin enseñarlas en Rojo Fuego / Verde Hoja. Si tienes la MO en la mochila (y la medalla que ya pide el
// juego), puedes usar Corte, Surf, Fuerza, Golpe Roca y Cascada aunque ningún Pokémon del equipo sepa el movimiento;
// la usa el primer Pokémon que no sea un huevo. Quien sí sabe el movimiento sigue teniendo preferencia.
// Se hace con tres funciones nuevas en espacio libre:
//   conoce(pkmn, mov) = MonKnowsMove(pkmn, mov) || (mov es de una MO && CheckBagHasItem(MO, 1))
//   checkpartymove (comando 0x7C de los scripts, la entrada de la tabla apunta a la versión nueva) usa conoce
//   PartyHasMonWithSurf (la comprobación del agua antes del script de Surf) salta a una versión que usa conoce
// Vuelo y Destello se usan desde el menú del equipo, así que siguen pidiendo que un Pokémon los sepa.
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
const MARCA = [0x46, 0x4d, 0x4f, 0x53]; // «FMOS»
// conoce @0, manejador @0x42, surf @0xa4; tabla de movimientos de MO01-08 y literales al final (fuente: asm/mo3.s, ensamblado en Thumb con keystone)
const RUTINA = '30b50d1c3d4b00f01af8002811d136a400225300e35aab4203d00132082af8d309e0354880180121354b00f008f8002801d0012000e0002030bc02bc08471847c046f0b52f4bfff7faff0004070c2f49062008800026642070432e494418201c0b210022284bfff7eaff0004050c15d0201c2d210022244bfff7e1ff00280ad1201c391cfff7bcff002804d01f4806801f48058002e00136062edcd30020f0bc02bc084730b508201b4bfff7c8ff0006002815d100256420684316494418201c0b210022104bfff7baff002808d0201c3921fff795ff002803d10135062dead3002030bc02bc08470f001300390046009400f9007f00230153010000';
const MANEJADOR = 0x42, SURF = 0xa4;
const blDest = (d, o) => { const h = u16(d, o), l = u16(d, o + 2); if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null; let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; return o + 4 + off; };
const bls = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const t = blDest(d, o); if (t != null) { r.push(t); o += 2; } } return r; };
const ldrs = (d, ini, n) => { const r = []; for (let o = ini; o < ini + n; o += 2) { const x = u16(d, o); if ((x & 0xf800) === 0x4800) r.push(u32(d, ((o + 4) & ~3) + (x & 0xff) * 4)); } return r; };

function tablaComandos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n >= 190 && n <= 230) return i;
    i += 4 * n;
  }
  return -1;
}
const esRutina = (d, r) => r >= 4 && r + 4 <= d.length && MARCA.every((b, k) => d[r - 4 + k] === b);

export function localizarMO3(d) {
  const t = tablaComandos(d); if (t < 0) return null;
  const ent = t + 4 * 0x7c, h = (u32(d, ent) & ~1) - PTR;
  if (h < 0 || h >= d.length) return null;
  if (esRutina(d, h - MANEJADOR)) return { parcheado: true, ent };
  const b = bls(d, h, 0x78);
  if (b.length < 3) return null;
  const [leerHw, getMonData, sabe] = b;
  const l = ldrs(d, h, 0x78);
  // v1.37: en Rubí/Zafiro gSpecialVar_Result va en 0x0202xxxx y gPlayerParty en la IWRAM (0x03004370)
  const res = l[0], v8004 = l.find(v => v !== res && v >>> 16 === res >>> 16), party = l.find(v => v !== res && v !== v8004 && (v >>> 16 === 0x0202 || v >>> 16 === 0x0300));
  if ((res >>> 16 !== 0x0203 && res >>> 16 !== 0x0202) || !v8004 || !party) return null;
  const chk = bls(d, (u32(d, t + 4 * 0x47) & ~1) - PTR, 0x40)[4];
  // PartyHasMonWithSurf: «movs r1,#57; bl MonKnowsMove» y, antes, push {r4,r5,lr}; movs r0,#8; bl TestPlayerAvatarFlags
  let surf = -1;
  for (let o = 0x40000; o < 0x200000; o += 2) {
    if (d[o] !== 0x39 || d[o + 1] !== 0x21 || blDest(d, o + 2) !== sabe) continue;
    for (let f = o - 2; f > o - 0x24; f -= 2) if (u16(d, f) === 0xb530 && u16(d, f + 2) === 0x2008) { if (surf >= 0 && surf !== f) return null; surf = f; break; }
  }
  if (surf < 0 || chk == null) return null;
  const tpa = blDest(d, surf + 4);
  if (tpa == null) return null;
  return { parcheado: false, ent, surf, lits: [sabe + PTR + 1, chk + PTR + 1, leerHw + PTR + 1, getMonData + PTR + 1, res, v8004, party, tpa + PTR + 1] };
}

export const leerMO3 = d => !!localizarMO3(d)?.parcheado;

export function escribirMO3(d, poner, reservar) {
  const m = localizarMO3(d);
  if (!m) throw new Error('no se encontró cómo comprueba el juego las MO');
  if (m.parcheado) return;
  const cod = hex(RUTINA), w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const q = reservar(4 + cod.length + 32), r = q + 4;
  if (r % 4) throw new Error('espacio libre no alineado');
  poner(q, [...MARCA, ...cod, ...m.lits.flatMap(w32)]);
  poner(m.ent, w32(r + MANEJADOR + PTR + 1));
  // salto largo al principio de PartyHasMonWithSurf (ldr r3,[pc]; bx r3; dirección)
  const salto = m.surf % 4 ? [0x01, 0x4b, 0x18, 0x47, 0xc0, 0x46] : [0x00, 0x4b, 0x18, 0x47];
  poner(m.surf, [...salto, ...w32(r + SURF + PTR + 1)]);
}
