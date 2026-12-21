// v1.23: límite de nivel en Rojo Fuego / Verde Hoja (mismas reglas que en Cristal: el tope es el del siguiente combate
// importante; si ganas uno posterior, cuenta el más avanzado). Al principio de GetMonData va un salto a una versión nueva
// que, solo cuando la llaman los sitios que comparan el nivel con 100 (experiencia en combate, Caramelo Raro y
// Guardería), devuelve 100 si el nivel ya está en el tope: así el juego trata al Pokémon como si estuviera a nivel 100.
// Tabla de hitos (8 bytes): u16 a, b, c; u8 tope; u8 tipo. Tipo 0: ganado si está la bandera 0x500 + a, b o c (de
// entrenador); tipo 1: ganado si tienes a medallas. Termina con a = 0xFFFF y el tope final. Fuente: asm/nivel3.s
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
const MARCA = [0x46, 0x4c, 0x56, 0x33]; // «FLV3»
const RUTINA = '38290ad103b470462ca10b68002b03d0834209d00431f8e703bc10b5041c0b1c21488446181c604703bc30b5fff7f5ff051c00f007f8854200d36425281c30bc02bc0847f0b50027002519484019174b00f029f8002800d001370135082df4d31ea4a67920881449884218d0e179012902d1874211d30fe000256900605a002806d00c494018094b00f00df8002803d10135032df1d300e0a67b0834e2e7301cf0bc02bc08471847';
const L_ORIG = 168, L_FLAG = 172, SITIOS = 188, TABLA = 220;
const PROLOGO = hex('10b5041c0b1c181c'); // push {r4,lr}; adds r4,r0,#0; adds r3,r1,#0; adds r0,r3,#0
// v1.37: Rubí/Zafiro (asm/nivel3rs.s): su GetMonData empieza push {lr}; adds r3,r0,#0; adds r0,r1,#0; subs r0,#0x37
const RUTINA_RS = '38290ad103b470462da10b68002b03d083420ad00431f8e703bc00b5031c081c22498c46011c3738604703bc30b5fff7f4ff051c00f007f8854200d36425281c30bc02bc0847f0b50027002519484019174b00f029f8002800d001370135082df4d31fa4a67920881449884218d0e179012902d1874211d30fe000256900605a002806d00c494018094b00f00df8002803d10135032df1d300e0a67b0834e2e7301cf0bc02bc08471847c046';
const TABLA_RS = 224;
const PROLOGO_RS = hex('00b5031c081c3738');
const esRutinaRS = (d, r) => hex(RUTINA_RS).every((b, k) => d[r + k] === b);
const blDest = (d, o) => { const h = u16(d, o), l = u16(d, o + 2); if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null; let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; return o + 4 + off; };

function tablaComandos(d) {
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0;
    while (n < 260) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n >= 190 && n <= 230) return i;
    i += 4 * n;
  }
  return -1;
}

/** GetMonData (la función más llamada con «movs r1,#0x38» y comparada con 100), sus sitios y FlagGet */
export function localizarNivel3(d) {
  const porDestino = new Map();
  for (let o = 0x8000; o < 0x200000; o += 2) {
    const t = blDest(d, o);
    if (t == null) continue;
    if (d[o + 4] === 0x64 && d[o + 5] === 0x28 && (d[o + 7] === 0xd0 || d[o + 7] === 0xd1) &&
      ((d[o - 2] === 0x38 && d[o - 1] === 0x21) || (d[o - 4] === 0x38 && d[o - 3] === 0x21))) {
      if (!porDestino.has(t)) porDestino.set(t, []); porDestino.get(t).push(o);
    }
    o += 2;
  }
  const [gmd, sitios] = [...porDestino.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? [];
  if (gmd == null) return null;
  // ya parcheado: salto largo al principio
  if (u16(d, gmd) === 0x4b00 && u16(d, gmd + 2) === 0x4718) {
    const r = u32(d, gmd + 4) - 1 - PTR;
    if (r > 4 && MARCA.every((b, k) => d[r - 4 + k] === b)) return { parcheado: true, gmd, r, tabla: esRutinaRS(d, r) ? TABLA_RS : TABLA };
  }
  const rs = PROLOGO_RS.every((b, k) => d[gmd + k] === b);
  if ((!rs && !PROLOGO.every((b, k) => d[gmd + k] === b)) || gmd % 4) return null;
  if (sitios.length < 2 || sitios.length > 8) return null;
  const t = tablaComandos(d); if (t < 0) return null;
  const ch = (u32(d, t + 4 * 0x2b) & ~1) - PTR;
  const b = []; for (let o = ch; o < ch + 0x30 && b.length < 2; o += 2) { const x = blDest(d, o); if (x != null) { b.push(x); o += 2; } }
  if (b.length < 2) return null;
  return { parcheado: false, gmd, sitios, flagGet: b[1], rs };
}

/** { caps: [tope de cada hito], final } o null */
export function leerNivel3(d) {
  const m = localizarNivel3(d);
  if (!m?.parcheado) return null;
  const caps = [];
  for (let e = m.r + m.tabla; e + 8 <= d.length; e += 8) {
    if (u16(d, e) === 0xffff) return { caps, final: d[e + 6] };
    caps.push(d[e + 6]);
    if (caps.length > 64) return null;
  }
  return null;
}

const tablaBytes = (hitos, final) => {
  const t = [];
  for (const h of hitos) {
    const ids = h.tipo === 1 ? [h.numero, 0, 0] : [...h.indices, 0, 0, 0].slice(0, 3);
    for (const v of ids) t.push(v & 255, v >> 8);
    t.push(Math.max(1, Math.min(100, h.tope)), h.tipo);
  }
  t.push(0xff, 0xff, 0, 0, 0, 0, Math.max(1, Math.min(100, final)), 0);
  return t;
};

/** hitos: [{ tipo, numero?, indices: [n.º de entrenador], tope }], final */
export function escribirNivel3(d, poner, reservar, hitos, final, medallas = 0x820) { // v1.33: medallas de Esmeralda en 0x867
  const m = localizarNivel3(d);
  if (!m) throw new Error('no se reconoce el código del nivel de los Pokémon');
  const tabla = tablaBytes(hitos, final);
  if (m.parcheado) {
    const ya = leerNivel3(d);
    if (!ya || ya.caps.length !== hitos.length) throw new Error('la tabla del límite de nivel de la ROM no coincide');
    poner(m.r + m.tabla, tabla);
    return;
  }
  const cod = hex(m.rs ? RUTINA_RS : RUTINA), T0 = m.rs ? TABLA_RS : TABLA, w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const q = reservar(4 + T0 + tabla.length), r = q + 4;
  const sitios = [...m.sitios.map(o => o + 4 + 1 + PTR), ...Array(8 - m.sitios.length).fill(0)];
  const lits = [...w32(m.gmd + 8 + 1 + PTR), ...w32(m.flagGet + 1 + PTR), ...w32(medallas), ...w32(0x500), ...w32(0xffff)];
  poner(q, [...MARCA, ...cod, ...lits, ...sitios.flatMap(w32), ...tabla]);
  poner(m.gmd, [0x00, 0x4b, 0x18, 0x47, ...w32(r + 1 + PTR)]);
}
