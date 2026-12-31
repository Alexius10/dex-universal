// v1.86: qué enseña cada MT en Negro y Blanco: tabla del arm9 con 101 movimientos en el orden de los objetos (MT01-92, MO01-06, MT93-95).
// Al cambiarla se cambia también la descripción de la mochila y el color del disco (tabla objeto → dibujo, paleta). Las MO no se tocan.
import { u16 } from './nds.js';
import { abrirTextos5, cerrarTextos5 } from './textos5.js';

const MO = [15, 19, 57, 70, 127, 291], DISCO = 397;
const PALETA = { fighting: 398, dragon: 399, water: 400, psychic: 401, normal: 402, poison: 403, ice: 404, grass: 405, fire: 406, dark: 407, steel: 408, electric: 409, ground: 410, ghost: 411, rock: 412, flying: 413, bug: 610 };
const objetoDe = n => (n <= 92 ? 327 + n : 525 + n); // MT01 = 328 … MT92 = 419, MT93 = 618
const sitioDe = n => (n <= 92 ? n - 1 : n + 5);

/** Desplazamiento de la tabla en el arm9 o -1 */
export function localizarMT5(a) {
  const r = [];
  for (let k = 184; k + 18 <= a.length; k += 2) if (MO.every((x, i) => u16(a, k + i * 2) === x) && Array.from({ length: 101 }, (_, i) => u16(a, k - 184 + i * 2)).every(x => x >= 1 && x <= 559)) r.push(k - 184);
  return r.length === 1 ? r[0] : -1;
}
/** Tabla objeto → (dibujo, paleta), 4 bytes por objeto: las 92 primeras MT usan todas el mismo disco. -1 si no está */
function dibujos(a) {
  const r = [];
  for (let i = 0; i + 4 * 640 <= a.length; i += 2) { let k = 328; while (k < 420 && u16(a, i + k * 4) === DISCO) k++; if (k === 420 && u16(a, i + 618 * 4) === DISCO) r.push(i); }
  return r.length === 1 ? r[0] : -1;
}
/** sis: bancos de textos del sistema { banco, poner }; tipoDe(mov) → tipo en el hack; tipoBase, en la base */
export function escribirMT5(C, sis, base, editado, { ixMov, tipoDe, tipoBase, textos }) {
  const { descObj: DESC_OBJ, descMov: DESC_MOV } = textos; // 53 y 202; en Negro 2 y Blanco 2, 63 y 402
  const cambios = [], noAplicados = [], a = C.arm9(), o = localizarMT5(a), t0 = dibujos(a), bM = new Map((base.maquinas ?? []).map(m => [m.id, m]));
  if (o < 0) return { cambios, noAplicados: ['MT: no se encontró la tabla en la ROM.'] };
  let obj = null, desc = null; const deMochila = new Map();
  for (const m of editado.maquinas ?? []) {
    const b = bM.get(m.id); if (!b) continue;
    const cambia = b.movimiento !== m.movimiento, tipo = tipoDe(m.movimiento);
    if (!cambia && tipo === tipoBase(b.movimiento)) continue;
    const n = /^tm\d+$/.test(m.id) ? +m.id.slice(2) : 0;
    try {
      if (cambia) {
        const v = ixMov(m.movimiento); if (!(v >= 1 && v <= 559)) throw new Error(`«${m.movimiento}» no existe en este juego`);
        if (!n) throw new Error('las MO no se pueden cambiar');
        if (!obj) { obj = abrirTextos5(sis.banco(DESC_OBJ)); desc = abrirTextos5(sis.banco(DESC_MOV)); for (let k = 1; k <= 95; k++) deMochila.set(u16(a, o + sitioDe(k) * 2), obj[objetoDe(k)]); }
        const c = [...(deMochila.get(v) ?? desc[v])]; c.marca = obj[objetoDe(n)].marca; obj[objetoDe(n)] = c;
        C.poner(null, C.base9 + o + sitioDe(n) * 2, [v & 255, v >> 8]);
        cambios.push(`${m.nombre}: ${b.movimiento} → ${m.movimiento}`);
      }
      if (n && t0 >= 0 && PALETA[tipo]) C.poner(null, C.base9 + t0 + objetoDe(n) * 4 + 2, [PALETA[tipo] & 255, PALETA[tipo] >> 8]);
    } catch (e) { noAplicados.push(`${m.nombre}: ${e.message}.`); }
  }
  if (obj) sis.poner(DESC_OBJ, cerrarTextos5(obj));
  return { cambios, noAplicados };
}
