// Resumen de jefes (v0.69, Cristal): los jefes en el orden habitual de la partida, con el tramo de la dificultad y el tope del
// límite de nivel que tienes cuando llegas a ellos. Los combates del rival tienen tres variantes según el inicial que elijas.
import { calcularHitos } from './nivelmax.js';
import { tramoCristal } from './dificultad.js';

const e = (c, n) => `cr-ent-${c}-${n}`;
const rival = (k, v) => e(9, 3 * k - 3 + v); // v = 1..3
// [etiqueta, lista de ids (o función por variante del rival), id del hito del límite]
export const ORDEN_JEFES = [
  { lugar: 'Ciudad Cerezo', ids: v => [rival(1, v)], hito: 'johto1' },
  { lugar: 'Gimnasio de Ciudad Malva', ids: () => [e(1, 1)], hito: 'johto1' },
  { lugar: 'Gimnasio de Pueblo Azalea', ids: () => [e(3, 1)], hito: 'johto2' },
  { lugar: 'Pueblo Azalea', ids: v => [rival(2, v)], hito: 'rival-azalea' },
  { lugar: 'Gimnasio de Ciudad Trigal', ids: () => [e(2, 1)], hito: 'johto3' },
  { lugar: 'Torre Quemada', ids: v => [rival(3, v)], hito: 'rival-torre' },
  { lugar: 'Gimnasio de Ciudad Iris', ids: () => [e(4, 1)], hito: 'johto4' },
  { lugar: 'Gimnasio de Ciudad Orquídea', ids: () => [e(7, 1)], hito: 'johto5' },
  { lugar: 'Gimnasio de Ciudad Olivo', ids: () => [e(6, 1)], hito: 'johto5' },
  { lugar: 'Gimnasio de Pueblo Caoba', ids: () => [e(5, 1)], hito: 'johto5' },
  { lugar: 'Escondite Rocket', ids: () => [e(51, 4), e(55, 2)], hito: 'escondite' },
  { lugar: 'Subterráneo de Trigal', ids: v => [rival(4, v)], hito: 'rival-subterraneo' },
  { lugar: 'Torre Radio', ids: () => [e(51, 1), e(51, 2), e(51, 3), e(55, 1)], hito: 'torre-radio' },
  { lugar: 'Gimnasio de Ciudad Endrino', ids: () => [e(8, 1)], hito: 'johto8' },
  { lugar: 'Calle Victoria', ids: v => [rival(5, v)], hito: 'rival-victoria' },
  { lugar: 'Alto Mando', ids: () => [e(11, 1), e(15, 1), e(13, 1), e(14, 1), e(16, 1)], hito: 'will' },
  // v0.74: el rival del Monte Moon antes que los líderes de Kanto (se suele encontrar pronto en Kanto)
  { lugar: 'Monte Moon (rival)', ids: v => [e(42, v)], hito: 'kanto1' },
  { lugar: 'Kanto', ids: () => [17, 18, 19, 21, 26, 35, 46, 64].map(c => e(c, 1)), hito: 'kanto1' },
  { lugar: 'Monte Plateado', ids: () => [e(63, 1)], hito: null },
];
// Líderes que se pueden ganar en cualquier orden: el tope es el del n-ésimo hito de su grupo, por nivel (como el límite)
const GRUPO = [
  { ids: [e(7, 1), e(6, 1), e(5, 1)], pre: 'johto', desde: 5 },
  { ids: [17, 18, 19, 21, 26, 35, 46, 64].map(c => e(c, 1)), pre: 'kanto', desde: 1 },
];
const HITO_DE = { 'cr-ent-11-1': 'will', 'cr-ent-15-1': 'koga', 'cr-ent-13-1': 'bruno', 'cr-ent-14-1': 'karen', 'cr-ent-16-1': 'lance' };

/**
 * p: paquete del hack; variante: 1-3 (inicial del jugador para el rival).
 * Devuelve [{ lugar, entrenadores: [{ t, tramo, tope }] }]
 */
export function resumenJefes(p, variante = 1) {
  const E = new Map((p.entrenadores ?? []).map(t => [t.id, t]));
  const pc = p.reglas?.parches_cristal;
  const hit = pc?.limite ? calcularHitos(p, pc) : null;
  const tope = id => (id == null ? hit?.final.tope : hit?.hitos.find(h => h.id === id)?.tope) ?? null;
  const maxNv = id => Math.max(0, ...(E.get(id)?.equipo ?? []).map(m => m.nivel ?? 0));
  const rango = (ids, id) => [...ids].sort((a, b) => maxNv(a) - maxNv(b)).indexOf(id);
  const out = [];
  for (const b of ORDEN_JEFES) {
    const ents = [];
    for (const id of b.ids(variante)) {
      const t = E.get(id);
      if (!t?.equipo?.length) continue;
      // los líderes de Kanto y los de Orquídea/Olivo/Caoba pueden ganarse en otro orden: se toma su propio hito
      let h = HITO_DE[id] ?? b.hito;
      const g = GRUPO.find(x => x.ids.includes(id));
      if (g) h = `${g.pre}${g.desde + rango(g.ids, id)}`;
      ents.push({ t, tramo: tramoCristal(t), tope: hit ? tope(h) : null });
    }
    if (ents.length) out.push({ lugar: b.lugar, entrenadores: ents });
  }
  return out;
}

/** Nombre del inicial con el que el rival sale en la variante v (su primer combate) */
export function inicialRival(p, v) {
  const t = (p.entrenadores ?? []).find(x => x.id === rival(1, v));
  return t?.equipo?.at(-1)?.especie ?? null;
}
