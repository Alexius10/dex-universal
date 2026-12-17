// v1.14: mejoras del juego en Rojo Fuego / Verde Hoja (regla hijo.reglas.parches_gba): tickets de evento; v1.15: texto
// rápido, MT reutilizables y obediencia total.
import { leerMochila3, escribirMochila3 } from './mochila3.js';

// Misti-ticket (Roca Ombligo: Lugia y Ho-Oh) y Ori-ticket (Isla Origen: Deoxys), con las banderas que pone el
// evento de regalo misterioso del juego (FLAG_ENABLE_SHIP_NAVEL_ROCK / BIRTH_ISLAND)
const TICKETS = { objetos: [[0x172, 1], [0x173, 1]], banderas: [0x84a, 0x84b] };

// ---- Parches pequeños (v1.15), localizados por patrón; cada uno devuelve [offset, bytes] por sitio o null
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
function buscar(d, patron, desde = 0, hasta = Math.min(d.length, 0x800000)) {
  // patron: array de bytes o null (comodín)
  const r = [];
  for (let i = desde; i < hasta - patron.length; i++) { let ok = true; for (let k = 0; k < patron.length; k++) if (patron[k] !== null && d[i + k] !== patron[k]) { ok = false; break; } if (ok) r.push(i); }
  return r;
}
// Texto rápido: SetDefaultOptions pone la velocidad de texto (bits 0-2 del byte 0x14 de SaveBlock2) a 1 (media) → 2 (rápida)
const P_TEXTO = [0x11, 0x7d, 0x08, 0x20, 0x40, 0x42, 0x08, 0x40, null, 0x21, 0x08, 0x43, 0x10, 0x75];
const texto3 = d => { const r = buscar(d, P_TEXTO, 0, 0x200000); return r.length === 1 ? r[0] + 8 : -1; };
// MT reutilizables: tras enseñar, «si objeto ≤ 0x152 (última MT) RemoveBagItem(objeto, 1)»: el bhi pasa a b (2 sitios)
const P_MT = [0xa9, 0x20, 0x40, 0x00, 0x81, 0x42, null, null, 0x08, 0x1c, 0x01, 0x21];
const mt3 = d => buscar(d, P_MT, 0, 0x200000).filter(i => d[i + 7] === 0xd8 || d[i + 7] === 0xe0).map(i => i + 7);
// Obediencia: IsMonDisobedient (la que mira las medallas 0x827, 0x821, 0x823, 0x825) → «return 0»
const P_OBED = [0x27, 0x08, 0, 0, 0x21, 0x08, 0, 0, 0x23, 0x08, 0, 0, 0x25, 0x08, 0, 0];
function obediencia3(d) {
  const pools = buscar(d, P_OBED, 0, 0x200000);
  if (pools.length !== 1) return -1;
  const p = pools[0];
  for (let k = p - 2; k > p - 0x400; k -= 2) {
    const ins = u16(d, k);
    if ((ins & 0xf800) === 0x4800 && ((k + 4) & ~3) + (ins & 0xff) * 4 === p) {
      for (let j = k - 2; j > k - 0x100; j -= 2) if ((u16(d, j) & 0xff00) === 0xb500 || (d[j] === 0x00 && d[j + 1] === 0x20 && d[j + 2] === 0x70 && d[j + 3] === 0x47)) return j;
      return -1;
    }
  }
  return -1;
}

/** Regla a partir de la ROM (hack hecho por Fragua) o null */
export function leerParches3(d) {
  const r = {};
  const t = texto3(d); if (t >= 0 && d[t] === 0x02) r.texto = true;
  const m3 = mt3(d); if (m3.length && m3.every(o => d[o] === 0xe0)) r.mt = true;
  const ob = obediencia3(d); if (ob >= 0 && d[ob] === 0x00 && d[ob + 1] === 0x20 && d[ob + 2] === 0x70 && d[ob + 3] === 0x47) r.obediencia = true;
  const m = leerMochila3(d);
  if (m && TICKETS.objetos.every(([i]) => m.objetos.some(([j]) => j === i)) && TICKETS.banderas.every(b => m.banderas.includes(b))) r.tickets = true;
  return Object.keys(r).length ? r : null;
}

/** Escribe lo que pide la regla (solo si cambia respecto a la base) */
export function escribirParches3(d, poner, reservar, regla, reglaBase) {
  const a = JSON.stringify(regla ?? {}), b = JSON.stringify(reglaBase ?? {});
  if (a === b) return [];
  const objetos = [], banderas = [], hechos = [];
  if (regla?.tickets) { objetos.push(...TICKETS.objetos); banderas.push(...TICKETS.banderas); hechos.push('Tickets de evento en la mochila (Misti-ticket y Ori-ticket)'); }
  if (!!regla?.tickets !== !!reglaBase?.tickets) escribirMochila3(d, poner, reservar, objetos, banderas);
  const cambia = k => !!regla?.[k] !== !!reglaBase?.[k];
  if (cambia('texto')) {
    const t = texto3(d); if (t < 0) throw new Error('no se encontró la velocidad del texto');
    poner(t, [regla?.texto ? 0x02 : 0x01]); if (regla?.texto) hechos.push('Texto rápido');
  }
  if (cambia('mt')) {
    const m = mt3(d); if (m.length !== 2) throw new Error('no se encontró dónde se gastan las MT');
    for (const o of m) poner(o, [regla?.mt ? 0xe0 : 0xd8]); if (regla?.mt) hechos.push('MT reutilizables');
  }
  if (cambia('obediencia')) {
    const o = obediencia3(d); if (o < 0) throw new Error('no se encontró la comprobación de obediencia');
    if (!regla?.obediencia) throw new Error('la obediencia no se puede volver a poner en una ROM que ya la quitó');
    poner(o, [0x00, 0x20, 0x70, 0x47]); hechos.push('Obediencia total');
  }
  if (!hechos.length) hechos.push('Mejoras del juego quitadas');
  return hechos;
}
