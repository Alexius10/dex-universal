// v1.18: Botiquín (Centro Pokémon portátil) en Rojo Fuego / Verde Hoja: el objeto sin usar 0x34 pasa a objeto clave
// «BOTIQUÍN» (icono de la Restaurar Todo) con una rutina de uso en el campo: HealPlayerParty (special 0) y el mensaje
// «Tu equipo se ha recuperado del todo.». Va en la mochila al empezar.
import { mensajeObjeto3 } from './repelente3.js';
const PTR = 0x08000000;
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const hex = h => h.match(/../g).map(x => parseInt(x, 16));
export const BOTIQUIN = 0x34;
const RUTINA = '10b50006040e074b00f00af8201c0221054a064b064c00f004f810bc01bc004718472047';
const RUTINA_RS = '10b50006040e074b00f00af8201c0649064a0123064c00f004f810bc01bc004718472047'; // v1.37: asm/botiquin3rs.s
const NOMBRE = hex('bcc9cec3cbcf5ac8'); // BOTIQUÍN
const MSG = [...hex('cee900d9e5e9dde4e300e7d900dcd500e6d9d7e9e4d9e6d5d8e300d8d9e000e8e3d8e3ad'), 0xfc, 0x09, 0xff];

function especiales(d, min = 400) { // v1.37: Rubí/Zafiro tiene 345 especiales (se prueba con min = 300 si no hay)
  for (let i = 0x100000; i < Math.min(d.length, 0x400000); i += 4) {
    let n = 0; while (n < 600) { const v = u32(d, i + 4 * n); if (v >= PTR + 1 && v < PTR + 0x200000 && v & 1) n++; else break; }
    if (n >= min && n <= 560) return i; // v1.33: Esmeralda tiene 527 especiales
    i += 4 * n;
  }
  return min > 300 ? especiales(d, 300) : -1;
}
/** iconos: tabla de iconos (2 punteros por objeto) o -1 */
function iconos(d) {
  for (let i = 0x300000; i < Math.min(d.length, 0x800000); i += 4) { // v1.33: en Esmeralda está más allá (0x61xxxx)
    let n = 0; while (n < 900) { const v = u32(d, i + 4 * n); if (v >= PTR && v < PTR + 0x1000000 && !(v & 3)) n++; else break; }
    if (n >= 700 && n <= 800) return i;
    i += 4 * n;
  }
  return -1;
}

export function leerBotiquin3(d, tablaObjetos) {
  const e = tablaObjetos + BOTIQUIN * 44;
  return NOMBRE.every((b, k) => d[e + k] === b) && (d[e + 26] === 2 || d[e + 26] === 5);
}

export function escribirBotiquin3(d, poner, reservar, tablaObjetos, codificar) {
  if (leerBotiquin3(d, tablaObjetos)) return;
  const e = tablaObjetos + BOTIQUIN * 44;
  if (d[e] !== 0xac) throw new Error('el hueco de objeto para el Botiquín ya está en uso');
  const m = mensajeObjeto3(d, tablaObjetos), sp = especiales(d);
  if (!m || sp < 0) throw new Error('no se encontró lo necesario para el Botiquín');
  const heal = u32(d, sp);
  // v1.37: en Rubí/Zafiro la descripción es más estrecha (unas 19 letras por línea, 3 líneas)
  const desc = m.esRS ? [...codificar('Cura a todo tu'), 0xfe, ...codificar('equipo cuando'), 0xfe, ...codificar('quieras.'), 0xff] : [...codificar('Cura a todo tu equipo'), 0xfe, ...codificar('cuando quieras.'), 0xff];
  // v1.33: en Esmeralda DisplayItemMessage usa la fuente 1 (movs r1,#1) y los objetos clave van en el bolsillo 5
  const cod = hex(m.esRS ? RUTINA_RS : m.esE ? RUTINA.replace('201c0221', '201c0121') : RUTINA), w32 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24];
  const q = reservar(cod.length + 16 + MSG.length + desc.length);
  const L = q + cod.length, msg = L + 16, de = msg + MSG.length;
  poner(q, [...cod, ...w32(heal), ...w32(msg + PTR), ...w32(m.cb), ...w32(m.disp), ...MSG, ...desc]);
  // Datos del objeto: nombre, id, precio 0, descripción, importancia 1, bolsillo clave, tipo 4 (uso en el campo), función
  const nom = [...NOMBRE, 0xff, ...Array(14 - NOMBRE.length - 1).fill(0)];
  poner(e, nom); poner(e + 14, [BOTIQUIN, 0, 0, 0, 0, 0]); poner(e + 20, w32(de + PTR)); poner(e + 24, [1, 0, m.esE || m.esRS ? 5 : 2, 4]);
  poner(e + 28, w32(q + PTR + 1));
  // Icono: el de la Restaurar Todo (0x13). v1.37: Rubí/Zafiro no tienen iconos de objetos
  const ic = m.esRS ? -1 : iconos(d);
  if (ic > 0) poner(ic + BOTIQUIN * 8, [...d.slice(ic + 0x13 * 8, ic + 0x13 * 8 + 8)]);
}
