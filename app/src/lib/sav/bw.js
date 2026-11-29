// Partidas de Pokémon Negro/Blanco (.sav de 512 KB)
import { descifrar, leerCampos, textoUTF16, rd16, rd32 } from './pk5.js';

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
  return { entrenador, equipo, cajas, avisos };
}
