// v1.22: combates dobles solo si llevas 2 Pokémon (Rojo Fuego / Verde Hoja). Un entrenador marcado como doble (por
// ejemplo con «Hacer dobles») empieza un combate doble aunque solo tengas un Pokémon que pueda luchar, y el juego
// enseña un segundo Pokémon tuyo «fantasma». Con este arreglo, en ese caso el combate es individual.
// En CreateNPCTrainerParty, «gBattleTypeFlags |= gTrainers[n].doubleBattle» se cambia por una llamada a una rutina que
// solo pone la marca de doble si hay al menos 2 Pokémon en el equipo que no sean huevos y tengan PS. Fuente: asm/dobles3.s
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
const MARCA = [0x46, 0x44, 0x4f, 0x42]; // «FDOB»
const ORIGINAL = hex('104a0e49089c059be018c0004018017e1068084310600948089c059aa118c900091820310878');
// el bloque nuevo (mismo tamaño, 38 bytes desde «ldr r2,=gBattleTypeFlags»): r0 = &gTrainers[n]; bl rutina; seguir
const NUEVO = hex('0898059bc018c0000d494018024b00f001f807e01847');
const RUTINA = '70b5061c307e002828d00025164c201c0b210022154b00f026f8002817d0201c2d210022114b00f01ef8002808d1201c392100220d4b00f016f8002800d0013564340948ff30ff305a308442dfd3022d04d307490868012210430860311c203170bc04bc10471847';

function buscar(d, p, desde, hasta) {
  const r = [];
  for (let i = desde; i < hasta - p.length; i++) { let ok = true; for (let k = 0; k < p.length; k++) if (d[i + k] !== p[k]) { ok = false; break; } if (ok) r.push(i); }
  return r;
}
/** GetMonData y gPlayerParty: del comando checkpartymove original o de la rutina de «MO sin enseñarlas» */
function partyYDatos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n < 200 || n > 230) { i += 4 * n; continue; }
    const h = (u32(d, i + 4 * 0x7c) & ~1) - PTR;
    if (d[h - 0x42 - 4] === 0x46 && d[h - 0x42 - 3] === 0x4d && d[h - 0x42 - 2] === 0x4f && d[h - 0x42 - 1] === 0x53) {
      const L = h - 0x42 + 252; return { gmd: u32(d, L + 12), party: u32(d, L + 24) }; // rutina de mo3.js
    }
    let party = null;
    for (let o = h; o < h + 0x78; o += 2) { const x = u16(d, o); if ((x & 0xf800) === 0x4800) { const v = u32(d, ((o + 4) & ~3) + (x & 0xff) * 4); if (v >>> 16 === 0x0202) party = v; } }
    // 2.º bl del manejador = GetMonData
    const b = []; for (let o = h; o < h + 0x78 && b.length < 2; o += 2) { const x = u16(d, o), y = u16(d, o + 2); if ((x & 0xf800) === 0xf000 && (y & 0xf800) === 0xf800) { let off = ((x & 0x7ff) << 12) | ((y & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; b.push(o + 4 + off); o += 2; } }
    const gmd = b[1] != null ? b[1] + PTR + 1 : null;
    return gmd && party ? { gmd, party } : null;
  }
  return null;
}

export function localizarDobles3(d) {
  const o = buscar(d, ORIGINAL, 0x8000, 0x80000);
  if (o.length === 1) {
    const flags = u32(d, ((o[0] + 4) & ~3) + 0x10 * 4);
    if (flags >>> 16 !== 0x0202) return null;
    return { parcheado: false, o: o[0], flags };
  }
  const n = buscar(d, NUEVO, 0x8000, 0x80000);
  if (n.length === 1) { const r = u32(d, n[0] + 22) - 1 - PTR; if (MARCA.every((b, k) => d[r - 4 + k] === b)) return { parcheado: true, o: n[0] }; }
  return null;
}

export const leerDobles3 = d => !!localizarDobles3(d)?.parcheado;

export function escribirDobles3(d, poner, reservar) {
  const m = localizarDobles3(d);
  if (!m) throw new Error('no se encontró dónde empiezan los combates dobles');
  if (m.parcheado) return;
  if (m.o % 4 !== 2) throw new Error('posición inesperada del inicio de los combates dobles');
  const pd = partyYDatos(d);
  if (!pd) throw new Error('no se encontró el equipo del jugador');
  const cod = hex(RUTINA), w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const q = reservar(4 + cod.length + 12), r = q + 4;
  poner(q, [...MARCA, ...cod, ...w32(pd.party), ...w32(pd.gmd), ...w32(m.flags)]);
  poner(m.o, [...NUEVO, ...w32(r + PTR + 1), 0xc0, 0x46, 0xc0, 0x46, 0xc0, 0x46, 0xc0, 0x46, 0xc0, 0x46]);
}
