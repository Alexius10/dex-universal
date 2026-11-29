// Partidas de Pokémon Negro/Blanco (.sav de 512 KB)
import { descifrar, cifrar, leerCampos, textoUTF16, rd16, rd32, wr16 } from './pk5.js';

export const TAM_SAV_BW = 0x80000;
const EQUIPO = 0x18e00, CAJAS = 0x400, ENTRENADOR = 0x19400, DINERO = 0x21200;

export function crc16(d, off, len) {
  let c = 0xffff;
  for (let i = off; i < off + len; i++) {
    c ^= d[i] << 8;
    for (let k = 0; k < 8; k++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c;
}

export function leerSavBW(buf) {
  const s = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  if (s.length < 0x48000) throw new Error(`El archivo mide ${s.length} bytes; una partida de Negro/Blanco mide 512 KB.`);
  const avisos = [];
  if (crc16(s, EQUIPO, 0x534) !== rd16(s, EQUIPO + 0x534 + 2)) avisos.push('La suma de control del equipo no coincide: puede que la partida no sea de Negro/Blanco o esté dañada.');
  const entrenador = {
    nombre: textoUTF16(s, ENTRENADOR + 4, 8), tid: rd16(s, ENTRENADOR + 0x14), sid: rd16(s, ENTRENADOR + 0x16),
    dinero: rd32(s, DINERO), medallas: [...Array(8)].map((_, i) => !!(s[DINERO + 4] & (1 << i))).filter(Boolean).length,
  };
  const n = Math.min(6, rd32(s, EQUIPO + 4));
  const equipo = [];
  for (let i = 0; i < n; i++) {
    const off = EQUIPO + 8 + i * 220;
    equipo.push({ lugar: { tipo: 'equipo', i }, off, ...leerCampos(descifrar(s.subarray(off, off + 220))) });
  }
  const cajas = [];
  for (let b = 0; b < 24; b++) {
    const nombre = textoUTF16(s, 4 + b * 0x28, 20) || `Caja ${b + 1}`;
    const pk = [];
    for (let k = 0; k < 30; k++) {
      const off = CAJAS + b * 0x1000 + k * 136;
      const datos = s.subarray(off, off + 136);
      if (datos.every(x => x === 0)) continue;
      const c = leerCampos(descifrar(datos));
      if (!c.especie) continue; // hueco vacío
      pk.push({ lugar: { tipo: 'caja', caja: b, i: k }, off, ...c });
    }
    cajas.push({ nombre, pokemon: pk });
  }
  return { entrenador, equipo, cajas, avisos, sumasMal: comprobarSumas(s) };
}

// Bloques con suma de control (orden de la tabla en 0x23F00)
const BLOQUES = [[0, 0x3e0], ...Array.from({ length: 24 }, (_, b) => [CAJAS + b * 0x1000, 0xff0]), [0x18400, 0x9c0], [EQUIPO, 0x534], [ENTRENADOR, 0x68]];
const TABLA = 0x23f00, TAM_TABLA = 0x8c, RESPALDO = 0x24000;

function actualizarBloque(s, i) {
  const [off, len] = BLOQUES[i];
  const c = crc16(s, off, len);
  wr16(s, off + len + 2, c);
  wr16(s, TABLA + 2 * i, c);
  wr16(s, TABLA + TAM_TABLA + 0xe, crc16(s, TABLA, TAM_TABLA)); // 0x23F9A
}

/** Devuelve una copia del .sav con el Pokémon (descifrado) escrito en su lugar y todas las sumas al día. */
export function escribirPokemon(buf, lugar, plano) {
  const s = new Uint8Array(buf);
  const cif = cifrar(plano);
  let off, bloque;
  if (lugar.tipo === 'equipo') { off = EQUIPO + 8 + lugar.i * 220; bloque = 26; }
  else { off = CAJAS + lugar.caja * 0x1000 + lugar.i * 136; bloque = 1 + lugar.caja; }
  s.set(cif.subarray(0, lugar.tipo === 'equipo' ? 220 : 136), off);
  actualizarBloque(s, bloque);
  // La copia de respaldo es idéntica a la principal en Negro/Blanco: se mantiene igual
  s.copyWithin(RESPALDO, 0, RESPALDO);
  return s;
}

export function comprobarSumas(s) {
  const mal = [];
  BLOQUES.forEach(([off, len], i) => {
    const c = crc16(s, off, len);
    if (c !== rd16(s, off + len + 2) || c !== rd16(s, TABLA + 2 * i)) mal.push(i);
  });
  if (crc16(s, TABLA, TAM_TABLA) !== rd16(s, TABLA + TAM_TABLA + 0xe)) mal.push('tabla');
  return mal;
}

export function plano(buf, lugar) {
  const s = buf;
  const off = lugar.tipo === 'equipo' ? EQUIPO + 8 + lugar.i * 220 : CAJAS + lugar.caja * 0x1000 + lugar.i * 136;
  return descifrar(s.subarray(off, off + (lugar.tipo === 'equipo' ? 220 : 136)));
}
