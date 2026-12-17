// v1.14: mejoras del juego en Rojo Fuego / Verde Hoja (regla hijo.reglas.parches_gba). De momento: tickets de evento.
import { leerMochila3, escribirMochila3 } from './mochila3.js';

// Misti-ticket (Roca Ombligo: Lugia y Ho-Oh) y Ori-ticket (Isla Origen: Deoxys), con las banderas que pone el
// evento de regalo misterioso del juego (FLAG_ENABLE_SHIP_NAVEL_ROCK / BIRTH_ISLAND)
const TICKETS = { objetos: [[0x172, 1], [0x173, 1]], banderas: [0x84a, 0x84b] };

/** Regla a partir de la ROM (hack hecho por Fragua) o null */
export function leerParches3(d) {
  const m = leerMochila3(d);
  if (!m) return null;
  const r = {};
  if (TICKETS.objetos.every(([i]) => m.objetos.some(([j]) => j === i)) && TICKETS.banderas.every(b => m.banderas.includes(b))) r.tickets = true;
  return Object.keys(r).length ? r : null;
}

/** Escribe lo que pide la regla (solo si cambia respecto a la base) */
export function escribirParches3(d, poner, reservar, regla, reglaBase) {
  const a = JSON.stringify(regla ?? {}), b = JSON.stringify(reglaBase ?? {});
  if (a === b) return [];
  const objetos = [], banderas = [], hechos = [];
  if (regla?.tickets) { objetos.push(...TICKETS.objetos); banderas.push(...TICKETS.banderas); hechos.push('Tickets de evento en la mochila (Misti-ticket y Ori-ticket)'); }
  escribirMochila3(d, poner, reservar, objetos, banderas);
  if (!hechos.length) hechos.push('Mejoras del juego quitadas');
  return hechos;
}
