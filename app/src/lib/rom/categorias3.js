// v1.24: división física/especial en Rojo Fuego / Verde Hoja (como la de Cristal): cada movimiento lleva su categoría en
// el byte 10 de su registro (0 = físico, 10 = especial; los de estado, según su tipo: 0 si el tipo es físico, 10 si es
// especial). Ese valor hace de «tipo» en las comprobaciones de categoría:
// - CalculateBaseDamage: las 3 comprobaciones (objeto que potencia el tipo, bloque físico y bloque especial) se cambian
//   por un salto a una rutina que lee el byte del movimiento (move está en [sp,#8] de esa función) y sigue por el camino
//   que toque. Cada salto necesita un literal: se liberan huecos de la propia función apuntando otras cargas a una copia
//   repetida del mismo valor más adelante.
// - Cmd_datahpupdate (Contraataque y Manto Espejo): el tipo se lee del byte 10 en vez del 2, también con Poder Oculto.
// La IA no se toca. Fuente: asm/categorias3.s
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
const MARCA = [0x46, 0x43, 0x41, 0x54]; // «FCAT»
const RUTINA = '0cb404980c2148430d494018807a0da172460b68934203d0002b01d01031f8e70b7b984201d8486800e088688446487b0cbc012801d0484660474946604746c0';
export const ESPECIAL = 10;
// v1.33: Esmeralda: el tipo está en sl (r10), no en sb: al volver se hace «mov rX, sl». Misma rutina con esos dos cambios.
const RUTINA_E = RUTINA.replace('48466047', '50466047').replace('49466047', '51466047');

function buscar(d, p, desde, hasta) {
  const r = [];
  for (let i = desde; i < hasta - p.length; i++) { let ok = true; for (let k = 0; k < p.length; k++) if (p[k] != null && d[i + k] !== p[k]) { ok = false; break; } if (ok) r.push(i); }
  return r;
}
const destinoB = (d, o) => { const x = u16(d, o); if ((x & 0xf800) !== 0xe000) return null; let off = (x & 0x7ff) << 1; if (off & 0x800) off -= 0x1000; return o + 4 + off; };

// Ventanas: [mov rX,sb; cmp rX,#n; b<cond> +0; b destino]
const VENTANAS = [
  { p: [0x49, 0x46, 0x08, 0x29, 0x00, 0xd8, null, null], reg: 1, umbral: 8, fisicoSalta: true },   // objeto que potencia el tipo
  { p: [0x49, 0x46, 0x08, 0x29, 0x00, 0xd9, null, null], reg: 1, umbral: 8, fisicoSalta: false },  // bloque físico
  { p: [0x48, 0x46, 0x09, 0x28, 0x00, 0xd8, null, null], reg: 0, umbral: 9, fisicoSalta: true },   // bloque especial
];
// v1.33: Esmeralda: la primera comprobación (objeto que potencia el tipo) es corta: «mov r1,sl; cmp r1,#8; bls X» (6 bytes).
// Se cambia por «ldr r1,=rutina; bl <un bx r1 cualquiera>»: lr = w+6 igual que en las otras.
const VENTANAS_E = [
  { p: [0x51, 0x46, 0x08, 0x29, null, 0xd9], reg: 1, umbral: 8, corta: true },
  { p: [0x51, 0x46, 0x08, 0x29, 0x00, 0xd9, null, null], reg: 1, umbral: 8, fisicoSalta: false },
  { p: [0x50, 0x46, 0x09, 0x28, 0x00, 0xd8, null, null], reg: 0, umbral: 9, fisicoSalta: true },
];
const P_DHP = [0xc1, 0x7c, 0x00, 0x29, null, null, 0x40, 0x20, 0x08, 0x40, 0x00, 0x28, null, 0xd1, 0x3f, 0x26, 0x0e, 0x40];

// v1.37: Rubí/Zafiro: dynamicMoveType se lee con ldrb r1,[r0,#0] (el puntero ya va a ese campo)
const P_DHP_RS = [0x01, 0x78, ...P_DHP.slice(2)];
function datahp(d) {
  let r = buscar(d, P_DHP, 0x10000, 0x60000).filter(o => d[o + 5] === 0xd0 || d[o + 5] === 0xe0);
  if (!r.length) r = buscar(d, P_DHP_RS, 0x10000, 0x60000).filter(o => d[o + 5] === 0xd0 || d[o + 5] === 0xe0);
  if (r.length !== 1) return null;
  const o = r[0];
  for (let k = o + 18; k < o + 0x40; k += 2) if (u16(d, k) === 0x7886 || u16(d, k) === 0x7a86) return { beq: o + 4, ldrb: k };
  return null;
}

/** Huecos de literal que se pueden liberar para un salto en «s» */
function hueco(d, s, ini, fin, ocupados) {
  const refs = new Map();
  for (let o = ini; o < fin; o += 2) { const x = u16(d, o); if ((x & 0xf800) === 0x4800) { const a = ((o + 4) & ~3) + (x & 0xff) * 4; if (!refs.has(a)) refs.set(a, []); refs.get(a).push(o); } }
  const base = (s + 4) & ~3;
  for (const [a, rs] of [...refs.entries()].sort((x, y) => x[0] - y[0])) {
    if (a < base || a > base + 1020 || ocupados.has(a) || a % 4) continue;
    const v = u32(d, a);
    const cambios = [];
    let ok = true;
    for (const o of rs) {
      const b = (o + 4) & ~3;
      const otro = [...refs.keys()].find(a2 => a2 !== a && !ocupados.has(a2) && u32(d, a2) === v && a2 >= b && a2 <= b + 1020);
      if (otro == null) { ok = false; break; }
      cambios.push([o, (u16(d, o) & 0xff00) | ((otro - b) / 4)]);
    }
    if (ok) return { a, cambios, destinos: cambios.map(([o, x]) => ((o + 4) & ~3) + (x & 0xff) * 4) };
  }
  return null;
}

export function localizarCategorias3(d) {
  const dh = datahp(d); if (!dh || d[dh.beq] >= 0x80) return null;
  let VS = VENTANAS, vs = VENTANAS.map(v => buscar(d, v.p, 0x30000, 0x50000));
  if (!vs.every(x => x.length === 1)) {
    VS = VENTANAS_E;
    vs = VENTANAS_E.map(v => buscar(d, v.p, 0x50000, 0x80000).filter(w => !v.corta || d[w + 4] !== 0));
    // la corta va antes que las otras dos y en la misma función
    if (vs.every(x => x.length >= 1)) { const w2 = vs[1][0]; vs[0] = vs[0].filter(w => w < w2 && w > w2 - 0x400); }
  }
  if (vs.every(x => x.length === 1)) {
    const s = vs.map(x => x[0]);
    const ini = Math.min(...s) - 0x400, fin = Math.max(...s) + 0x500;
    // ningún salto de la función puede caer dentro de una ventana
    for (let o = ini; o < fin; o += 2) {
      const x = u16(d, o); let t = null;
      if ((x & 0xf000) === 0xd000 && (x & 0x0f00) < 0x0e00) { let off = (x & 0xff) << 1; if (off & 0x100) off -= 0x200; t = o + 4 + off; }
      else t = destinoB(d, o);
      if (t != null && s.some((w, k) => t > w && t < w + (VS[k].corta ? 6 : 8))) return null;
    }
    const ventanas = s.map((w, k) => {
      const v = VS[k];
      if (v.corta) { // bls X: físico → X; si no, sigue en w+6
        const x = u16(d, w + 4); let off = (x & 0xff) << 1; if (off & 0x100) off -= 0x200;
        return { w, reg: v.reg, umbral: v.umbral, siMenor: w + 4 + 4 + off, siMayor: w + 6, corta: true };
      }
      const salta = destinoB(d, w + 6); // la b del final
      if (salta == null) return null;
      // con «b<cond> +0» se salta la b y sigue en w+8; si no, va a «salta»
      const condFisico = v.fisicoSalta ? salta : w + 8, condOtro = v.fisicoSalta ? w + 8 : salta;
      return { w, reg: v.reg, umbral: v.umbral, siMenor: condFisico, siMayor: condOtro };
    });
    if (ventanas.some(x => !x)) return null;
    return { parcheado: false, ventanas, ini, fin, dh, esE: VS === VENTANAS_E };
  }
  // parcheado: ventanas «ldr rX,[pc]; bl +0; bx rX»
  const p = buscar(d, [null, 0x48, 0x00, 0xf0, 0x00, 0xf8, null, 0x47], 0x30000, 0x80000).concat(buscar(d, [null, 0x49, 0x00, 0xf0, 0x00, 0xf8, null, 0x47], 0x30000, 0x80000));
  for (const w of p) {
    const a = ((w + 4) & ~3) + d[w] * 4, r = u32(d, a) - 1 - PTR;
    if (r > 4 && r < d.length && MARCA.every((b, k) => d[r - 4 + k] === b)) return { parcheado: true, r, dh };
  }
  return null;
}

/** byte 10 de cada movimiento (n movimientos desde «movs») si la ROM ya lleva la división */
export function leerCategorias3(d, movs, n) {
  const m = localizarCategorias3(d);
  if (!m?.parcheado) return null;
  return [...Array(n)].map((_, k) => d[movs + k * 12 + 10]);
}

/** pseudo(k) → 0 (físico) o 10 (especial) para el movimiento k */
export function escribirCategorias3(d, poner, reservar, movs, n, pseudo) {
  const m = localizarCategorias3(d);
  if (!m) throw new Error('no se reconoce el código de combate de esta ROM');
  for (let k = 0; k < n; k++) { const v = pseudo(k); if (d[movs + k * 12 + 10] !== v) poner(movs + k * 12 + 10, [v]); }
  if (m.parcheado) return;
  const ocupados = new Set(), huecos = [];
  for (const v of m.ventanas) { const h = hueco(d, v.w, m.ini, m.fin, ocupados); if (!h) throw new Error('no hay sitio para el salto de la división física/especial'); ocupados.add(h.a); h.destinos.forEach(x => ocupados.add(x)); huecos.push(h); }
  const cod = hex(m.esE ? RUTINA_E : RUTINA), w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  // v1.33: para la ventana corta, un «bx r1» ya existente cerca (a menos de 4 MB) al que saltar con bl
  let bxR1 = -1;
  if (m.ventanas.some(v => v.corta)) { const w = m.ventanas.find(v => v.corta).w; for (let o = w + 8; o < w + 0x40000 && bxR1 < 0; o += 2) if (u16(d, o) === 0x4708) bxR1 = o; if (bxR1 < 0) throw new Error('no hay sitio para el salto de la división física/especial'); }
  const bl = (de, a) => { const off = a - (de + 4); return [((off >> 12) & 0xff), 0xf0 | ((off >> 20) & 0x07), ((off >> 1) & 0xff), 0xf8 | ((off >> 9) & 0x07)]; };
  const q = reservar(4 + cod.length + 4 + 16 * 3 + 4), r = q + 4;
  const sitios = m.ventanas.flatMap(v => [...w32(v.w + 6 + 1 + PTR), ...w32(v.siMenor + 1 + PTR), ...w32(v.siMayor + 1 + PTR), v.umbral, v.reg, 0, 0]);
  poner(q, [...MARCA, ...cod, ...w32(movs + PTR), ...sitios, 0, 0, 0, 0]);
  m.ventanas.forEach((v, k) => {
    const h = huecos[k];
    for (const [o, x] of h.cambios) poner(o, [x & 255, x >> 8]);
    poner(h.a, w32(r + 1 + PTR));
    const imm = (h.a - ((v.w + 4) & ~3)) / 4;
    // ldr rX,[pc,#imm]; bl w+6; bx rX   (corta: ldr r1,[pc,#imm]; bl <bx r1>)
    if (v.corta) poner(v.w, [imm, 0x48 | v.reg, ...bl(v.w + 2, bxR1)]);
    else poner(v.w, [imm, 0x48 | v.reg, 0x00, 0xf0, 0x00, 0xf8, (v.reg << 3), 0x47]);
  });
  // Contraataque / Manto Espejo: siempre el byte 10 del movimiento
  poner(m.dh.beq + 1, [0xe0]); // beq → b (el offset es el mismo)
  poner(m.dh.ldrb, [0x86, 0x7a]);
}
