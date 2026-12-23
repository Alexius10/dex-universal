// División física/especial para Cristal (v0.46).
// En 2.ª generación la categoría de un ataque sale de su tipo: el juego compara el byte de tipo con SPECIAL (0x14,
// Fuego) en el cálculo de daño, en el golpe crítico, en Contraataque, en Manto Espejo y en la IA de esos dos.
// Este parche no toca el byte de tipo: añade al final del banco 0 (relleno libre) unas rutinas cortas y una tabla
// de 32 bytes (1 bit por movimiento, 1 = especial) y cambia esas 10 comparaciones por una llamada que mira la tabla.
// Las rutinas devuelven acarreo si el ataque es físico y sin acarreo si es especial, igual que «cp SPECIAL».

import { BANCO0 } from './familia2.js';

const MARCA = [0x46, 0x43, 0x41, 0x54]; // «FCAT», seguida de las rutinas (dónde empieza, en BANCO0)
const TABLA = 0x3fe0;                    // 32 bytes hasta el final del banco 0

// Busca un patrón con comodines (null) en [desde, hasta)
function todos(d, patron, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - patron.length; i++) {
    for (let j = 0; j < patron.length; j++) if (patron[j] != null && d[i + j] !== patron[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const esParcheado = d => MARCA.every((b, i) => d[BANCO0(d).categorias + i] === b);

/** Lugares del código que deciden por tipo. Devuelve null si la ROM no tiene la forma esperada. */
export function localizarCategorias2(d) {
  if (esParcheado(d)) return { parcheado: true };
  // Cálculo de daño del jugador y del rival: ld a,[hli] / and a / ld d,a / ret z / ld a,[hl] / cp SPECIAL / jr nc
  const dano = [...todos(d, [0x2a, 0xa7, 0x57, 0xc8, 0x7e, 0xfe, 0x14, 0x30]), ...todos(d, [0x2a, 0x57, 0xa7, 0xc8, 0x7e, 0xfe, 0x14, 0x30])].map(x => x + 4).sort((a, b) => a - b);
  if (dano.length !== 2 || (dano[0] >> 14) !== (dano[1] >> 14)) return null;
  const banco = dano[0] >> 14, B0 = banco * 0x4000, B1 = B0 + 0x4000;
  // Golpe crítico (ld a,[tipo] / cp SPECIAL / ld a,[...]), Contraataque y Manto Espejo (ret z / ld a,[tipo] / cp SPECIAL / ret nc|c)
  const critico = todos(d, [0xfa, null, null, 0xfe, 0x14, 0xfa], B0, B1);
  const contra = [...todos(d, [0xc8, 0xfa, null, null, 0xfe, 0x14, 0xd0], B0, B1), ...todos(d, [0xc8, 0xfa, null, null, 0xfe, 0x14, 0xd8], B0, B1)].map(x => x + 1);
  // IA de Contraataque y Manto Espejo: and a / jr z / ld a,[tipo] / cp SPECIAL / jr nc|c,+1|+8
  const ia = [];
  for (const z of [0x08, 0x0f]) for (const j of [0x30, 0x38]) ia.push(...todos(d, [0xa7, 0x28, z, 0xfa, null, null, 0xfe, 0x14, j, z === 0x08 ? 0x01 : 0x08]).map(x => x + 3));
  if (critico.length !== 2 || contra.length !== 2 || ia.length !== 4) return null;
  const dir = o => d[o + 1] | (d[o + 2] << 8);
  const sitios = [...critico, ...contra, ...ia].map(o => ({ o, tipo: dir(o) }));
  // Las direcciones del tipo deben ser 3: movimiento del jugador, del rival y la copia de Contraataque/Manto Espejo
  const dirs = [...new Set(sitios.map(s => s.tipo))];
  if (dirs.length !== 3) return null;
  // Hueco libre al final del banco 0 (la rutina del Caramelo Raro del límite de nivel puede estar ya entre medias)
  const INI = BANCO0(d).categorias;
  const car = BANCO0(d).caramelo;
  for (let i = INI; i < 0x4000; i++) if (d[i] !== 0 && d[i] !== 0xff && !(i >= car && i < car + 13)) return null;
  return { parcheado: false, dano, sitios, dirs };
}

/** Movimientos especiales según la tabla del parche (índices internos), o null si la ROM no lo lleva. */
export function leerCategorias2(d) {
  if (!esParcheado(d)) return null;
  const esp = new Set();
  for (let k = 1; k < 256; k++) if ((d[TABLA + (k >> 3)] >> (k & 7)) & 1) esp.add(k);
  return esp;
}

/** Escribe el parche (si hace falta) y la tabla. `especial(k)` dice si el movimiento interno k es especial. */
export function escribirCategorias2(d, loc, especial, poner) {
  const INI = BANCO0(d).categorias;
  const tabla = new Uint8Array(32);
  for (let k = 1; k < 256; k++) if (especial(k)) tabla[k >> 3] |= 1 << (k & 7);
  if (!loc.parcheado) {
    const c = [...MARCA];
    const pos = () => INI + c.length;
    const jr = []; // saltos a CatA que se rellenan al final
    // CatHL: hl apunta al tipo dentro de la estructura del movimiento; el número del movimiento está 3 bytes antes
    const catHL = pos();
    c.push(0xe5, 0x2b, 0x2b, 0x2b, 0x7e, 0xe1, 0x18, 0); jr.push(c.length - 1);
    // Una entrada por cada dirección de tipo: ld a,[tipo-3]
    const entrada = new Map();
    loc.dirs.forEach((t, i) => {
      entrada.set(t, pos());
      const a = t - 3;
      c.push(0xfa, a & 255, a >> 8);
      if (i < loc.dirs.length - 1) { c.push(0x18, 0); jr.push(c.length - 1); }
    });
    // CatA: a = movimiento -> acarreo si es físico
    const catA = pos();
    c.push(0xe5, 0xc5, 0x4f, 0xcb, 0x3f, 0xcb, 0x3f, 0xcb, 0x3f, 0xc6, TABLA & 255, 0x6f, 0x26, TABLA >> 8,
      0x79, 0xe6, 0x07, 0x47, 0x7e, 0x04, 0x05, 0x28, 0x03, 0x0f, 0x18, 0xfa, 0xe6, 0x01, 0xc1, 0xe1, 0xfe, 0x01, 0xc9);
    for (const i of jr) c[i] = (catA - (INI + i + 1)) & 255;
    if (INI + c.length > BANCO0(d).caramelo) throw new Error('el parche de categorías no cabe');
    poner(INI, Uint8Array.from(c));
    for (const o of loc.dano) poner(o, [0xcd, catHL & 255, catHL >> 8]);
    for (const s of loc.sitios) { const e = entrada.get(s.tipo); poner(s.o, [0xcd, e & 255, e >> 8, 0x00, 0x00]); }
  }
  poner(TABLA, tabla);
}
