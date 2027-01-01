import { buscarTodas } from './buscar.js';
// v1.14: mejoras del juego en Rojo Fuego / Verde Hoja (regla hijo.reglas.parches_gba): tickets de evento; v1.15: texto
// rápido, MT reutilizables y obediencia total.
import { leerMochila3, escribirMochila3 } from './mochila3.js';
import { leerRepelente3, escribirRepelente3, REPEL } from './repelente3.js';
import { leerBotiquin3, escribirBotiquin3, BOTIQUIN } from './botiquin3.js';
import { codificarTexto3 } from './gba.js';
import { leerMO3, escribirMO3 } from './mo3.js';
import { leerNivel3 } from './nivel3.js';
import { leerDobles3, escribirDobles3 } from './dobles3.js';
import { leerRecordador3, escribirRecordador3, RECORDADOR } from './recordador3.js';
import { leerIvEv3, escribirIvEv3 } from './ivev3.js'; // v1.70
import { leerVario3, escribirVario3, textoVario } from './variocolor.js'; // v2.03
import { leerTutoresReut3, escribirTutoresReut3 } from './tutoresReut3.js';

// Misti-ticket (Roca Ombligo: Lugia y Ho-Oh) y Ori-ticket (Isla Origen: Deoxys), con las banderas que pone el
// evento de regalo misterioso del juego (FLAG_ENABLE_SHIP_NAVEL_ROCK / BIRTH_ISLAND)
const TICKETS_FR = { objetos: [[0x172, 1], [0x173, 1]], banderas: [0x84a, 0x84b] };
// v1.33: Esmeralda: Ticket Eón (Isla del Sur), Misti-ticket (Roca Ombligo), Ori-ticket (Isla Origen) y Mapa Viejo (Isla
// Suprema), con FLAG_ENABLE_SHIP_SOUTHERN_ISLAND / NAVEL_ROCK / BIRTH_ISLAND / FARAWAY_ISLAND
const TICKETS_E = { objetos: [[0x113, 1], [0x172, 1], [0x173, 1], [0x178, 1]], banderas: [0x8b3, 0x8e0, 0x8d5, 0x8d6] };
// v1.37: Rubí/Zafiro: solo el Ticket Eón (Isla del Sur), con FLAG_SYS_HAS_EON_TICKET (pret/pokeruby)
const TICKETS_RS = { objetos: [[0x113, 1]], banderas: [0x853] };
/** 'e' si el bolsillo de los objetos clave es el 5 (Esmeralda); 'frlg' si es el 2; v1.37: 'rs' si es el 5 pero no existen
 *  los objetos clave de Esmeralda (Misti-ticket, Ori-ticket, Mapa Viejo) */
export const juegoDeTabla = (d, T) => (T > 0 && d[T + 0x105 * 44 + 26] === 5 ? ([0x172, 0x173, 0x178].every(i => d[T + i * 44 + 26] === 5) ? 'e' : 'rs') : 'frlg');

// ---- Parches pequeños (v1.15), localizados por patrón; cada uno devuelve [offset, bytes] por sitio o null
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const buscar = (d, patron, desde = 0, hasta = Math.min(d.length, 0x800000)) => buscarTodas(d, patron, desde, hasta - 1); // v1.45: búsqueda rápida
// Texto rápido: SetDefaultOptions pone la velocidad de texto (bits 0-2 del byte 0x14 de SaveBlock2) a 1 (media) → 2 (rápida)
const P_TEXTO = [0x11, 0x7d, 0x08, 0x20, 0x40, 0x42, 0x08, 0x40, null, 0x21, 0x08, 0x43, 0x10, 0x75];
// v1.37: Rubí/Zafiro: movs r0,#1; strb r0,[r2,#0x14] (el byte entero, velocidad media y marco 0); ldrb r1,[r2,#0x15]; subs r0,#3
// (r0 = -2 es la máscara siguiente: con 2 hay que restar 4)
const P_TEXTO_RS = [null, 0x4a, null, 0x20, 0x10, 0x75, 0x51, 0x7d, null, 0x38, 0x08, 0x40];
const texto3 = d => { const r = buscar(d, P_TEXTO, 0, 0x200000); if (r.length === 1) return r[0] + 8; const q = buscar(d, P_TEXTO_RS, 0, 0x200000).filter(i => (d[i + 2] === 1 && d[i + 8] === 3) || (d[i + 2] === 2 && d[i + 8] === 4)); return q.length === 1 ? q[0] + 2 : -1; };
// MT reutilizables: tras enseñar, «si objeto ≤ 0x152 (última MT) RemoveBagItem(objeto, 1)»: el bhi pasa a b (2 sitios)
const P_MT = [0xa9, 0x20, 0x40, 0x00, 0x81, 0x42, null, null, 0x08, 0x1c, 0x01, 0x21];
// v1.33: Esmeralda tiene un solo sitio y con otro registro (cmp r4,r0; adds r0,r4). En Rojo Fuego hay también un sitio
// así (0x125DF0, otra función) que no se toca: solo se busca la forma de Esmeralda si no está la de Rojo Fuego.
const P_MT_E = [0xa9, 0x20, 0x40, 0x00, 0x84, 0x42, null, null, 0x20, 0x1c, 0x01, 0x21];
const mt3 = d => { const f = P => buscar(d, P, 0, 0x200000).filter(i => d[i + 7] === 0xd8 || d[i + 7] === 0xe0).map(i => i + 7); const r = f(P_MT); return r.length ? r : f(P_MT_E); };
// Obediencia: IsMonDisobedient (la que mira las medallas 0x827, 0x821, 0x823, 0x825) → «return 0»
const P_OBED = [0x27, 0x08, 0, 0, 0x21, 0x08, 0, 0, 0x23, 0x08, 0, 0, 0x25, 0x08, 0, 0];
const P_OBED_E = [0x6e, 0x08, 0, 0, 0x68, 0x08, 0, 0, 0x6a, 0x08, 0, 0, 0x6c, 0x08, 0, 0]; // v1.33: medallas de Esmeralda
const P_OBED_RS = [0x0e, 0x08, 0, 0, 0x08, 0x08, 0, 0, 0x0a, 0x08, 0, 0, 0x0c, 0x08, 0, 0]; // v1.37: Rubí/Zafiro
function obediencia3(d) {
  let pools = buscar(d, P_OBED, 0, 0x200000);
  if (!pools.length) pools = buscar(d, P_OBED_E, 0, 0x200000);
  if (!pools.length) pools = buscar(d, P_OBED_RS, 0, 0x200000);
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

// Caramelo Raro infinito: en el uso del Caramelo Raro (GetMonData(mon, nivel); cmp r0, #100 …) la llamada final
// RemoveBagItem(objeto, 1) pasa a dos nop. RemoveBagItem sale de la tabla de comandos de script (removeitem 0x45).
const PTR = 0x08000000;
const blDest = (d, o) => { const h = u16(d, o), l = u16(d, o + 2); if ((h & 0xf800) !== 0xf000 || (l & 0xf800) !== 0xf800) return null; let off = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (off & 0x400000) off -= 0x800000; return o + 4 + off; };
function removeBagItem(d) {
  for (let i = 0x100000; i < 0x400000; i += 4) {
    let n = 0; while (n < 240) { const v = (d[i + 4 * n] | (d[i + 4 * n + 1] << 8) | (d[i + 4 * n + 2] << 16) | (d[i + 4 * n + 3] << 24)) >>> 0; if (v >= PTR + 1 && v < PTR + 0x2000000 && v & 1) n++; else break; }
    if (n >= 190 && n <= 230) {
      const h = ((d[i + 0x45 * 4] | (d[i + 0x45 * 4 + 1] << 8) | (d[i + 0x45 * 4 + 2] << 16)) & ~1);
      const b = []; for (let o = h; o < h + 60 && b.length < 5; o += 2) { const t = blDest(d, o); if (t != null) { b.push(t); o += 2; } }
      return b.length === 5 ? b[4] : -1;
    }
    i += 4 * n;
  }
  return -1;
}
function caramelo3(d) {
  const rb = removeBagItem(d);
  if (rb < 0) return -1;
  const r = [];
  for (const i of buscar(d, [0x38, 0x21, null, null, null, null, 0x64, 0x28], 0x40000, 0x200000)) {
    if (!((d[i + 3] & 0xf8) === 0xf0 && (d[i + 5] & 0xf8) === 0xf8)) continue;
    for (let o = i + 8; o < i + 0x140; o += 2) {
      // ldrh r0,[rX]; movs r1,#1; bl RemoveBagItem   (o apunta al bl; o los dos nop si ya está parcheado)
      if (d[o - 2] === 0x01 && d[o - 1] === 0x21 && (blDest(d, o) === rb || (u16(d, o) === 0x46c0 && u16(d, o + 2) === 0x46c0 && d[o + 4] !== undefined))) { r.push(o); break; }
    }
  }
  return r.length === 1 ? r[0] : -1;
}

// Correr en interiores: la comprobación «¿el mapa permite correr?» (ldrb r1,[gMapHeader,#0x19]; movs r0,#2; ands; cmp;
// beq → no se puede) pasa a nop; sigue la de las baldosas (escaleras, hierba alta…), como en el juego original.
const P_CORRER = [0x41, 0x7e, 0x02, 0x20, 0x08, 0x40, 0x00, 0x28, null, null];
// v1.33: Esmeralda: allowRunning es el bit 2 del byte 0x1A de la cabecera del mapa (ldrb r1,[r0,#0x1a]; movs r0,#4)
const P_CORRER_E = [0x81, 0x7e, 0x04, 0x20, 0x08, 0x40, 0x00, 0x28, null, null];
// v1.37: Rubí/Zafiro (IsRunningDisallowed): ldr r0,=gMapHeader; ldrb r0,[r0,#0x17]; cmp r0,#8 (interior); bne → se puede.
// El bne pasa a b (siempre se puede, salvo por las baldosas, que se miran antes).
const P_CORRER_RS = [null, 0x48, 0xc0, 0x7d, 0x08, 0x28, null, null, 0x01, 0x20];
const correrRS = d => { const r = buscar(d, P_CORRER_RS, 0x40000, 0x200000).filter(i => d[i + 7] === 0xd1 || d[i + 7] === 0xe0); return r.length === 1 ? r[0] + 6 : -1; };
const correr3 = d => { for (const P of [P_CORRER, P_CORRER_E]) { const r = buscar(d, P, 0x40000, 0x200000).filter(i => d[i + 9] === 0xd0 || (d[i + 8] === 0xc0 && d[i + 9] === 0x46)); if (r.length === 1) return r[0] + 8; } return -1; };

// v1.64: Rojo Fuego/Verde Hoja no dejan evolucionar a un Pokémon posterior a Mew (151) sin la Pokédex Nacional: en la
// evolución normal, en la de intercambio y al gastar el objeto de un intercambio. La pregunta pasa a ser «sí» en esos tres.
const SI = [0x01, 0x20, 0xc0, 0x46]; // movs r0,#1; nop
const P_NAC = [0x00, 0xb5, null, 0x48, 0x00, 0x68, 0xc0, 0x7e, 0xb9, 0x28]; // IsNationalPokedexEnabled
const EVONAC = [[0x00, 0x28, 0x02, 0xd1, 0x51, 0x46, 0x97, 0x29], [0xa2, 0x46, 0x00, 0x28, null, 0xd1, 0x08, 0x21, 0x68, 0x5e, 0x08, 0x28], [0x00, 0x28, null, 0xd1, 0x08, 0x21, 0x60, 0x5e, 0x07, 0x28]];
/** Los tres sitios (la llamada va justo antes de cada patrón): { sitios, hecho } o null */
function evonac3(d) {
  const n = buscar(d, P_NAC, 0, 0x200000); if (n.length !== 1) return null;
  const s = EVONAC.map(p => buscar(d, p, 0x8000, 0x200000).map(i => i - 4).filter(o => blDest(d, o) === n[0] || SI.every((b, k) => d[o + k] === b)));
  if (s.some(x => x.length !== 1)) return null;
  const h = s.map(([o]) => d[o] === 0x01 && d[o + 1] === 0x20); if (new Set(h).size > 1) return null;
  return { sitios: s.map(x => x[0]), hecho: h[0] };
}

// v2.02: en Rojo Fuego, Verde Hoja y Esmeralda, Mew y Deoxys no obedecen si no llevan la marca de su evento (IsBattlerModernFatefulEncounter). Si el hack
// los pone en otro sitio, los dos saltos que llevan a mirar la marca se anulan y la función dice siempre que sí
const P_EVENTO3 = [0x88, 0x42, 0x0f, 0xd0, null, null, null, null, null, null, null, null, 0x00, 0x22, null, null, null, null, 0x97, 0x28, 0x06, 0xd0, 0x01, 0x20];
export function obedecenSinEvento3(d, poner) {
  const l = buscar(d, P_EVENTO3, 0, 0x200000); if (l.length !== 1) return false;
  poner(l[0] + 2, [0xc0, 0x46]); poner(l[0] + 20, [0xc0, 0x46]); return true;
}
/** Regla a partir de la ROM (hack hecho por Fragua) o null */
export function leerParches3(d, tablaObjetos = -1) {
  const r = {};
  if (tablaObjetos > 0 && leerRepelente3(d, tablaObjetos)) r.repelente = true;
  if (tablaObjetos > 0 && leerBotiquin3(d, tablaObjetos)) r.botiquin = true;
  if (tablaObjetos > 0) { const rc = leerRecordador3(d, tablaObjetos); if (rc) r.recordador = rc; } // v1.29: con su coste (gen5.js pasa objetoIdx a id)
  if (leerMO3(d)) r.mo = true;
  const nv = leerNivel3(d); if (nv) { r.limite = true; r.leidos = nv; } // gen5.js lo pasa a topes (automático o personalizado)
  if (leerDobles3(d)) r.dobles = true;
  if (leerTutoresReut3(d)) r.tutores = true; // v1.34: Esmeralda
  const t = texto3(d); if (t >= 0 && d[t] === 0x02) r.texto = true;
  const co = correr3(d); if (co >= 0 && d[co] === 0xc0 && d[co + 1] === 0x46) r.correr = true;
  const cr = co < 0 ? correrRS(d) : -1; if (cr >= 0 && d[cr + 1] === 0xe0) r.correr = true;
  const m3 = mt3(d); if (m3.length && m3.every(o => d[o] === 0xe0)) r.mt = true;
  const ob = obediencia3(d); if (ob >= 0 && d[ob] === 0x00 && d[ob + 1] === 0x20 && d[ob + 2] === 0x70 && d[ob + 3] === 0x47) r.obediencia = true;
  if (evonac3(d)?.hecho) r.evonac = true;
  if (leerIvEv3(d)) r.ivev = true;
  const vc = leerVario3(d); if (vc) r.variocolor = vc; // v2.03
  const m = leerMochila3(d);
  const jT = juegoDeTabla(d, tablaObjetos), TK = jT === 'e' ? TICKETS_E : jT === 'rs' ? TICKETS_RS : TICKETS_FR;
  const ca = caramelo3(d); if (ca >= 0 && u16(d, ca) === 0x46c0) r.caramelo = true;
  if (m && TK.objetos.every(([i]) => m.objetos.some(([j]) => j === i)) && TK.banderas.every(b => m.banderas.includes(b))) r.tickets = true;
  return Object.keys(r).length ? r : null;
}

/** Escribe lo que pide la regla (solo si cambia respecto a la base) */
export function escribirParches3(d, poner, reservar, regla, reglaBase, tablaObjetos = -1, idxObjeto = null) {
  const a = JSON.stringify(regla ?? {}), b = JSON.stringify(reglaBase ?? {});
  if (a === b) return [];
  const objetos = [], banderas = [], hechos = [];
  const cambia = k => !!regla?.[k] !== !!reglaBase?.[k];
  const jT = juegoDeTabla(d, tablaObjetos), esE = jT === 'e', esRS = jT === 'rs', TICKETS = esE ? TICKETS_E : esRS ? TICKETS_RS : TICKETS_FR;
  if (regla?.tickets && !reglaBase?.tickets) { objetos.push(...TICKETS.objetos); banderas.push(...TICKETS.banderas); hechos.push(esE ? 'Tickets de evento en la mochila (Ticket Eón, Misti-ticket, Ori-ticket y Mapa Viejo)' : esRS ? 'Ticket Eón en la mochila' : 'Tickets de evento en la mochila (Misti-ticket y Ori-ticket)'); }
  if (regla?.caramelo && !reglaBase?.caramelo) objetos.push([0x44, 1]); // un Caramelo Raro en la mochila al empezar
  if (regla?.repelente && !reglaBase?.repelente) objetos.push([REPEL, 1]);
  if (regla?.botiquin && !reglaBase?.botiquin) objetos.push([BOTIQUIN, 1]);
  if (regla?.recordador && !reglaBase?.recordador) objetos.push([RECORDADOR, 1]);
  if (['tickets', 'caramelo', 'repelente', 'botiquin', 'recordador'].some(cambia)) {
    // la lista completa de lo que se da al empezar: lo de la base que no se quita + lo nuevo
    const ya = leerMochila3(d) ?? { objetos: [], banderas: [] };
    const fuera = new Set([...(reglaBase?.tickets && !regla?.tickets ? TICKETS.objetos.map(x => x[0]) : [])]);
    const objs = [...ya.objetos.filter(([i]) => !fuera.has(i) && !objetos.some(([j]) => j === i)), ...objetos];
    const bans = [...new Set([...ya.banderas.filter(b => !(reglaBase?.tickets && !regla?.tickets && TICKETS.banderas.includes(b))), ...banderas])];
    escribirMochila3(d, poner, reservar, objs, bans);
  }
  if (cambia('repelente')) {
    if (!regla?.repelente) throw new Error('el Repelente infinito no se puede quitar de una ROM que ya lo tiene');
    escribirRepelente3(d, poner, reservar, tablaObjetos); hechos.push('Repelente infinito (en la mochila, se enciende y se apaga)');
  }
  if (cambia('botiquin')) {
    if (!regla?.botiquin) throw new Error('el Botiquín no se puede quitar de una ROM que ya lo tiene');
    escribirBotiquin3(d, poner, reservar, tablaObjetos, s => [...codificarTexto3(s)]); hechos.push('Botiquín (en la mochila)');
  }
  if (cambia('caramelo')) {
    const o = caramelo3(d); if (o < 0) throw new Error('no se encontró dónde se gasta el Caramelo Raro');
    if (!regla?.caramelo) throw new Error('el Caramelo Raro infinito no se puede quitar de una ROM que ya lo tiene');
    poner(o, [0xc0, 0x46, 0xc0, 0x46]); hechos.push('Caramelo Raro infinito (uno en la mochila)');
  }
  // v1.29: el Recordador con coste (true = gratis, como antes); cambiar el coste reescribe su script
  const costeRec = r => { if (!r || r === true || r.tipo === 'gratis') return { tipo: 'gratis' }; if (r.tipo === 'dinero') return { tipo: 'dinero', cantidad: r.cantidad }; const k = idxObjeto?.(r.objeto); if (k == null) throw new Error('el objeto con el que se paga el Recordador no está en este juego'); return { tipo: 'objeto', objetoIdx: k }; };
  if (cambia('recordador') || (regla?.recordador && JSON.stringify(costeRec(regla.recordador)) !== JSON.stringify(costeRec(reglaBase?.recordador)))) {
    if (!regla?.recordador) throw new Error('el Recordador no se puede quitar de una ROM que ya lo tiene');
    const c = costeRec(regla.recordador);
    escribirRecordador3(d, poner, reservar, tablaObjetos, s => [...codificarTexto3(s)], c);
    hechos.push(`Recordador de movimientos (en la mochila; ${c.tipo === 'dinero' ? `${c.cantidad} por movimiento` : c.tipo === 'objeto' ? 'cuesta un objeto' : 'gratis'})`);
  }
  if (cambia('dobles')) {
    if (!regla?.dobles) throw new Error('el arreglo de los combates dobles no se puede quitar de una ROM que ya lo tiene');
    escribirDobles3(d, poner, reservar); hechos.push('Combates dobles solo con 2 Pokémon');
  }
  if (cambia('mo')) {
    if (!regla?.mo) throw new Error('las MO sin enseñar no se pueden quitar de una ROM que ya las tiene');
    escribirMO3(d, poner, reservar); hechos.push('MO sin enseñarlas (basta con tenerlas en la mochila)');
  }
  if (cambia('tutores')) { // v1.34: Esmeralda
    if (!regla?.tutores) throw new Error('los tutores reutilizables no se pueden quitar de una ROM que ya los tiene');
    escribirTutoresReut3(d, poner); hechos.push('Tutores de movimientos reutilizables');
  }
  if (cambia('correr')) {
    const o = correr3(d), o2 = o < 0 ? correrRS(d) : -1; if (o < 0 && o2 < 0) throw new Error('no se encontró la comprobación de correr');
    if (!regla?.correr) throw new Error('correr en interiores no se puede quitar de una ROM que ya lo tiene');
    if (o >= 0) poner(o, [0xc0, 0x46]); else poner(o2 + 1, [0xe0]); hechos.push('Correr en interiores');
  }
  if (cambia('texto')) {
    const t = texto3(d); if (t < 0) throw new Error('no se encontró la velocidad del texto');
    poner(t, [regla?.texto ? 0x02 : 0x01]); if (d[t + 1] === 0x20 && d[t + 2] === 0x10 && d[t + 3] === 0x75) poner(t + 6, [regla?.texto ? 0x04 : 0x03]); // v1.37: Rubí/Zafiro
    if (regla?.texto) hechos.push('Texto rápido');
  }
  if (cambia('mt')) {
    const m = mt3(d); if (m.length !== (esE || esRS ? 1 : 2)) throw new Error('no se encontró dónde se gastan las MT');
    for (const o of m) poner(o, [regla?.mt ? 0xe0 : 0xd8]); if (regla?.mt) hechos.push('MT reutilizables');
  }
  if (cambia('obediencia')) {
    const o = obediencia3(d); if (o < 0) throw new Error('no se encontró la comprobación de obediencia');
    if (!regla?.obediencia) throw new Error('la obediencia no se puede volver a poner en una ROM que ya la quitó');
    poner(o, [0x00, 0x20, 0x70, 0x47]); hechos.push('Obediencia total');
  }
  if (cambia('evonac')) {
    if (!regla?.evonac) throw new Error('la evolución sin la Pokédex Nacional no se puede quitar de una ROM que ya la tiene');
    const e = evonac3(d); if (!e || e.hecho) throw new Error('no se encontró dónde se corta la evolución sin la Pokédex Nacional');
    for (const o of e.sitios) poner(o, SI);
    hechos.push('Evolucionar sin la Pokédex Nacional');
  }
  if (cambia('ivev')) {
    if (!regla?.ivev) throw new Error('la naturaleza, los IV y los EV a la vista no se pueden quitar de una ROM que ya los tiene');
    escribirIvEv3(d, poner, reservar); hechos.push('Naturaleza, IV y EV a la vista');
  }
  if ((regla?.variocolor ?? null) !== (reglaBase?.variocolor ?? null)) { // v2.03: se puede cambiar y quitar
    escribirVario3(d, regla?.variocolor, poner, reservar); hechos.push(regla?.variocolor ? `Variocolor: ${textoVario(regla.variocolor)}` : 'Variocolor: vuelve la probabilidad del juego');
  }
  if (!hechos.length) hechos.push('Mejoras del juego quitadas');
  return hechos;
}
