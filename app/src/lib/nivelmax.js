// Límite de nivel de Cristal (v0.51): lista de hitos y topes.
// Los hitos y sus condiciones son regla propia de Fragua; las banderas de evento son las del juego (pret/pokecrystal,
// comprobadas en la ROM española). Los entrenadores son «cr-ent-<clase>-<n>».
// Tope automático = nivel más alto del equipo de ese combate, nunca menor que el del hito anterior.

const ent = (c, ...ns) => ns.map(n => `cr-ent-${c}-${n}`);
const RIVAL = (k) => ent(9, 3 * k - 2, 3 * k - 1, 3 * k);
// grupo: los líderes que pueden ganarse en cualquier orden comparten grupo; el n.º de medalla toma el n-ésimo nivel más bajo
export const HITOS_CRISTAL = [
  { id: 'johto1', tipo: 1, numero: 1, nombre: '1.ª medalla de Johto', ents: ent(1, 1) },
  { id: 'johto2', tipo: 1, numero: 2, nombre: '2.ª medalla de Johto', ents: ent(3, 1) },
  { id: 'rival-azalea', tipo: 0, numero: 1727, nombre: 'Rival en Pueblo Azalea', ents: RIVAL(2) },
  { id: 'johto3', tipo: 1, numero: 3, nombre: '3.ª medalla de Johto', ents: ent(2, 1) },
  { id: 'rival-torre', tipo: 0, numero: 1733, nombre: 'Rival en la Torre Quemada', ents: RIVAL(3) },
  { id: 'johto4', tipo: 1, numero: 4, nombre: '4.ª medalla de Johto', ents: ent(4, 1) },
  { id: 'johto5', tipo: 1, numero: 5, nombre: '5.ª medalla de Johto', grupo: 'johto567' },
  { id: 'johto6', tipo: 1, numero: 6, nombre: '6.ª medalla de Johto', grupo: 'johto567' },
  { id: 'escondite', tipo: 0, numero: 1396, nombre: 'Escondite Rocket (ejecutivos)', ents: [...ent(51, 4), ...ent(55, 2)] },
  { id: 'johto7', tipo: 1, numero: 7, nombre: '7.ª medalla de Johto', grupo: 'johto567' },
  { id: 'rival-subterraneo', tipo: 0, numero: 1729, nombre: 'Rival en el subterráneo de Trigal', ents: RIVAL(4) },
  { id: 'torre-radio', tipo: 0, numero: 1393, nombre: 'Torre Radio (ejecutivos)', ents: [...ent(51, 1, 2, 3), ...ent(55, 1)] },
  { id: 'johto8', tipo: 1, numero: 8, nombre: '8.ª medalla de Johto', ents: ent(8, 1) },
  { id: 'rival-victoria', tipo: 0, numero: 1730, nombre: 'Rival en la Calle Victoria', ents: RIVAL(5) },
  { id: 'will', tipo: 0, numero: 1464, nombre: 'Alto Mando 1', ents: ent(11, 1) },
  { id: 'koga', tipo: 0, numero: 1465, nombre: 'Alto Mando 2', ents: ent(15, 1) },
  { id: 'bruno', tipo: 0, numero: 1466, nombre: 'Alto Mando 3', ents: ent(13, 1) },
  { id: 'karen', tipo: 0, numero: 1467, nombre: 'Alto Mando 4', ents: ent(14, 1) },
  { id: 'lance', tipo: 0, numero: 1468, nombre: 'Campeón', ents: ent(16, 1) },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: `kanto${n}`, tipo: 2, numero: n, nombre: `${n}.ª medalla de Kanto`, grupo: 'kanto' })),
];
const GRUPOS = { johto567: [...ent(7, 1), ...ent(6, 1), ...ent(5, 1)], kanto: [17, 18, 19, 21, 26, 35, 46, 64].flatMap(c => ent(c, 1)) };
const FINAL = ent(63, 1); // Rojo, en el Monte Plateado

const maxNv = t => Math.max(0, ...(t?.equipo ?? []).map(m => m.nivel ?? 0));

/**
 * Hitos con su tope automático y el efectivo.
 * cfg = { topes: {id: n}, final: n|null } (reglas.parches_cristal). Devuelve { hitos: [...], final: {auto, tope, quien} }.
 */
export function calcularHitos(p, cfg = {}) {
  const E = new Map((p.entrenadores ?? []).map(t => [t.id, t]));
  const nombreDe = ids => [...new Set(ids.map(id => E.get(id)?.nombre).filter(Boolean))].map(n => n.replace(/ n\.º.*$/, '')).join(' / ');
  // Grupos: el n-ésimo de cada grupo es el n-ésimo combate más flojo
  const ordenGrupo = Object.fromEntries(Object.entries(GRUPOS).map(([g, ids]) => [g, ids.map(id => ({ id, nv: maxNv(E.get(id)) })).filter(x => E.has(x.id)).sort((a, b) => a.nv - b.nv)]));
  const usados = {};
  let previo = 0;
  const hitos = HITOS_CRISTAL.map(h => {
    let ids = h.ents ?? [];
    if (h.grupo) { const k = usados[h.grupo] = (usados[h.grupo] ?? 0) + 1; const x = ordenGrupo[h.grupo][k - 1]; ids = x ? [x.id] : []; }
    const nv = Math.max(0, ...ids.map(id => maxNv(E.get(id))));
    const auto = Math.max(previo, nv || previo);
    const manual = cfg.topes?.[h.id];
    const tope = Number.isInteger(manual) ? manual : auto;
    const baja = tope < previo;
    previo = Math.max(previo, tope);
    return { ...h, baja, quien: h.grupo ? `${nombreDe(ids)}${h.grupo === 'johto567' ? ' (en orden de nivel)' : ''}` : nombreDe(ids), nivelEquipo: nv, auto, tope, manual: Number.isInteger(manual) };
  });
  const nvFinal = Math.max(...FINAL.map(id => maxNv(E.get(id))), 0);
  const autoF = Math.max(previo, nvFinal || 100);
  const tf = Number.isInteger(cfg.final) ? cfg.final : autoF;
  return { hitos, final: { auto: autoF, tope: tf, manual: Number.isInteger(cfg.final), quien: nombreDe(FINAL) } };
}
