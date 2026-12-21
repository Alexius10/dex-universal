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

// v1.33: Esmeralda: el bloque ocupa 36 bytes (otros registros) y empieza alineado a 4; tras él, «ldrb r0,[r1]»
const ORIGINAL_E = hex('104a0f49089b059c1819c0004018017e1068084310600a48089a059bd118c900091820310878');
// ldr r0,[sp,#0x20]; ldr r3,[sp,#0x14]; adds r0,r3; lsls r0,#3; ldr r1,=gTrainers (+imm); adds r0,r1; ldr r3,=rutina;
// bl bx_r3; b → ldrb r0,[r1]; bx r3; nop; .word rutina; 4 nop
// v1.37: Rubí/Zafiro: como Rojo Fuego, pero gBattleTypeFlags es de 16 bits (ldrb r0,[r0,#0x18]; ldrh r1,[r2]; orrs; strh)
const ORIGINAL_RS = hex('104a0e49089c059be018c0004018007e1188084310800948089c059aa118c900091820310878');
const RUTINA_RS = RUTINA.replace('07490868012210430860', '07490888012210430880');
const nuevoE = imm => [0x08, 0x98, 0x05, 0x9b, 0xc0, 0x18, 0xc0, 0x00, imm, 0x49, 0x40, 0x18, 0x02, 0x4b, 0x00, 0xf0, 0x01, 0xf8, 0x07, 0xe0, 0x18, 0x47, 0xc0, 0x46];
function buscar(d, p, desde, hasta) {
  const r = [];
  for (let i = desde; i < hasta - p.length; i++) { let ok = true; for (let k = 0; k < p.length; k++) if (p[k] !== null && d[i + k] !== p[k]) { ok = false; break; } if (ok) r.push(i); }
  return r;
}
/** GetMonData y gPlayerParty: del comando checkpartymove original o de la rutina de «MO sin enseñarlas» */
function partyYDatos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n < 190 || n > 230) { i += 4 * n; continue; }
    const h = (u32(d, i + 4 * 0x7c) & ~1) - PTR;
    if (d[h - 0x42 - 4] === 0x46 && d[h - 0x42 - 3] === 0x4d && d[h - 0x42 - 2] === 0x4f && d[h - 0x42 - 1] === 0x53) {
      const L = h - 0x42 + 252; return { gmd: u32(d, L + 12), party: u32(d, L + 24) }; // rutina de mo3.js
    }
    let party = null;
    for (let o = h; o < h + 0x78; o += 2) { const x = u16(d, o); if ((x & 0xf800) === 0x4800) { const v = u32(d, ((o + 4) & ~3) + (x & 0xff) * 4); if (v >>> 16 === 0x0202 || v >>> 16 === 0x0300) party = v; } } // v1.37: en Rubí/Zafiro, IWRAM
    // 2.º bl del manejador = GetMonData
    const b = []; for (let o = h; o < h + 0x78 && b.length < 2; o += 2) { const x = u16(d, o), y = u16(d, o + 2); if ((x & 0xf800) === 0xf000 && (y & 0xf800) === 0xf800) { let off = ((x & 0x7ff) << 12) | ((y & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; b.push(o + 4 + off); o += 2; } }
    const gmd = b[1] != null ? b[1] + PTR + 1 : null;
    return gmd && party ? { gmd, party } : null;
  }
  return null;
}

// v1.33: forma nueva (Rojo Fuego, Verde Hoja y Esmeralda). El bloque original tiene dos partes: «flags |= doubleBattle»
// (22 bytes) y «return gTrainers[n].partySize» (resto). Hay saltos que entran directamente en la segunda parte (en Rojo Fuego,
// desde los combates que no son contra entrenador), así que solo se cambia la primera:
//   ldr r0,[sp,#0x20]; ldr r3,[sp,#0x14]; adds r0,r3; lsls r0,#3; ldr r1,=gTrainers; adds r0,r1;
//   ldr r3,=rutina (el literal de gBattleTypeFlags, que solo usaba este bloque); bl bx_r3; b parte2; bx r3
// La forma de v1.22 (Rojo Fuego) tapaba también la segunda parte con el literal y nop: si se entraba ahí se ejecutaba la
// dirección de la rutina como si fuera código (en Esmeralda colgaba el juego al empezar un combate salvaje).
const P1 = 22;
const nueva = (immTr, immRut) => [0x08, 0x98, 0x05, 0x9b, 0xc0, 0x18, 0xc0, 0x00, immTr, 0x49, 0x40, 0x18, immRut, 0x4b, 0x00, 0xf0, 0x01, 0xf8, 0x00, 0xe0, 0x18, 0x47];
const litDe = (d, o) => ((o + 4) & ~3) + d[o] * 4; // dirección del literal de un «ldr rX,[pc,#imm]» en o
const imm = (a, o) => { const v = (a - ((o + 4) & ~3)) / 4; return Number.isInteger(v) && v >= 0 && v < 256 ? v : null; };
const ORIG_P2_FR = ORIGINAL.slice(P1);

export function localizarDobles3(d) {
  // forma nueva (ya parcheada)
  const PN = nueva(0, 0).map((b, k) => (k === 8 || k === 12 ? null : b));
  const pn = buscar(d, PN, 0x8000, 0x80000);
  if (pn.length === 1) { const r = u32(d, litDe(d, pn[0] + 12)) - 1 - PTR; if (MARCA.every((b, k) => d[r - 4 + k] === b)) return { parcheado: true, o: pn[0], r }; }
  // original: Rojo Fuego (exacto) o Esmeralda (literales con comodín)
  const candidatos = [];
  for (const o of buscar(d, ORIGINAL, 0x8000, 0x80000)) candidatos.push({ o, esE: false });
  const PE = ORIGINAL_E.map((b, k) => ([0, 2, 22].includes(k) ? null : b));
  for (const o of buscar(d, PE, 0x8000, 0x80000)) candidatos.push({ o, esE: true });
  const PRS = ORIGINAL_RS.map((b, k) => ([0, 2, 22].includes(k) ? null : b));
  for (const o of buscar(d, PRS, 0x8000, 0x80000)) candidatos.push({ o, esRS: true });
  if (candidatos.length === 1) {
    const { o, esE, esRS } = candidatos[0];
    const aFl = litDe(d, o), aTr = litDe(d, o + 2), flags = u32(d, aFl);
    if (flags >>> 16 !== 0x0202) return null;
    return { parcheado: false, o, flags, aFl, aTr, esE, esRS: !!esRS };
  }
  // forma de v1.22 (Rojo Fuego): se puede reparar
  const n = buscar(d, NUEVO, 0x8000, 0x80000);
  if (n.length === 1) { const r = u32(d, n[0] + 22) - 1 - PTR; if (MARCA.every((b, k) => d[r - 4 + k] === b)) return { parcheado: true, antigua: true, o: n[0], r }; }
  return null;
}

export const leerDobles3 = d => !!localizarDobles3(d)?.parcheado;

/** ¿Algún otro ldr de la zona usa el literal a? */
function otrosUsos(d, a, o) {
  for (let k = o - 0x800; k < o + 0x200; k += 2) { if (k === o) continue; const x = u16(d, k); if ((x & 0xf800) === 0x4800 && litDe(d, k) === a) return true; }
  return false;
}

export function escribirDobles3(d, poner, reservar) {
  const m = localizarDobles3(d);
  if (!m) throw new Error('no se encontró dónde empiezan los combates dobles');
  const w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  if (m.parcheado && !m.antigua) return;
  if (m.antigua) {
    // reparar la forma de v1.22: segunda parte original y primera parte nueva con la misma rutina
    // el literal de gBattleTypeFlags del bloque original de Rojo Fuego («ldr r2,[pc,#0x40]» en o) sigue en su sitio
    const o = m.o, flagsLit = ((o + 4) & ~3) + 0x40;
    if (u32(d, flagsLit) >>> 16 !== 0x0202) throw new Error('no se pudo arreglar el parche de los combates dobles de esta ROM');
    const aTr = litDe(d, o + 8);
    const i1 = imm(aTr, o + 8), i2 = imm(flagsLit, o + 12);
    if (i1 == null || i2 == null) throw new Error('no se pudo arreglar el parche de los combates dobles de esta ROM');
    poner(flagsLit, w32(m.r + PTR + 1));
    poner(o, [...nueva(i1, i2), ...ORIG_P2_FR]);
    return;
  }
  if (otrosUsos(d, m.aFl, m.o)) throw new Error('posición inesperada del inicio de los combates dobles');
  const pd = partyYDatos(d);
  if (!pd) throw new Error('no se encontró el equipo del jugador');
  const i1 = imm(m.aTr, m.o + 8), i2 = imm(m.aFl, m.o + 12);
  if (i1 == null || i2 == null) throw new Error('posición inesperada del inicio de los combates dobles');
  const cod = hex(m.esRS ? RUTINA_RS : RUTINA);
  if (cod.length !== hex(RUTINA).length || (m.esRS && RUTINA_RS === RUTINA)) throw new Error('rutina de los combates dobles inesperada');
  const q = reservar(4 + cod.length + 12), r = q + 4;
  poner(q, [...MARCA, ...cod, ...w32(pd.party), ...w32(pd.gmd), ...w32(m.flags)]);
  poner(m.aFl, w32(r + PTR + 1)); // el literal de gBattleTypeFlags pasa a ser la dirección de la rutina
  poner(m.o, nueva(i1, i2));
}
