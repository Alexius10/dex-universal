// v1.09: Pokémon exclusivos de la otra versión (petición del usuario, 16-12-2026).
// Parejas de Pokémon salvajes que solo salen en una de las dos versiones, en el mismo orden [versión A, versión B].
// Sacadas comparando las tablas de salvajes de Rojo Fuego y Verde Hoja españolas (comprobado con las dos ROMs: 17 y 17).
import { claveJuego } from './codigoRapido.js';

const PAREJAS = {
  // [Rojo Fuego, Verde Hoja]
  frlg: [
    ['ekans', 'sandshrew'], ['arbok', 'sandslash'], ['oddish', 'bellsprout'], ['gloom', 'weepinbell'],
    ['psyduck', 'slowpoke'], ['golduck', 'slowbro'], ['growlithe', 'vulpix'], ['shellder', 'staryu'],
    ['weezing', 'muk'], ['scyther', 'pinsir'], ['electabuzz', 'magmar'], ['seadra', 'kingler'],
    ['wooper', 'marill'], ['murkrow', 'misdreavus'], ['qwilfish', 'remoraid'], ['delibird', 'sneasel'],
    ['skarmory', 'mantine'],
  ],
};
const VERSIONES = { frlg: ['Rojo Fuego', 'Verde Hoja'] };

/** Datos de la otra versión para el juego del hack, o null si no hay pareja de versión */
export function otraVersion(manifiesto) {
  const base = manifiesto?.juego_base, par = PAREJAS[base];
  if (!par) return null;
  const lado = claveJuego(manifiesto) === 'vh' ? 1 : 0;
  return {
    esta: VERSIONES[base][lado], otra: VERSIONES[base][1 - lado],
    // propio → de la otra versión
    mapa: new Map(par.map(p => [p[lado], p[1 - lado]])),
  };
}

const ranurasDe = m => m.ranuras ?? [];

/**
 * modo 'dos': los Pokémon de las dos versiones (en cada sitio, la mitad de las ranuras del exclusivo pasan a su pareja;
 * si solo tiene una ranura, se usa otra de un Pokémon repetido del mismo sitio; si no hay repetidos, se alterna entre zonas).
 * modo 'otra': cada exclusivo se cambia por el de la otra versión (el juego queda como la otra versión).
 * Devuelve { zonas (solo las que cambian), cambiadas, sinSitio: [especies de la otra versión que no se pudieron poner] }
 */
export function ponerExclusivos(zonas, ov, modo = 'dos') {
  // Las parejas que ya tienen el Pokémon de la otra versión en algún sitio se dan por hechas (aplicarlo dos veces no cambia nada)
  const yaHay = new Set(zonas.flatMap(z => z.metodos.flatMap(m => ranurasDe(m).map(x => x.especie))));
  const out = [], puestos = new Set(), turno = new Map(); // turno: sitios de una sola ranura sin repetidos, se alternan entre zonas
  for (const z of zonas) {
    let tocada = false;
    const metodos = z.metodos.map(m => {
      const r = ranurasDe(m).map(x => ({ ...x }));
      if (!r.length) return m;
      // especies propias exclusivas en este método, en orden de aparición
      const propias = [...new Set(r.map(x => x.especie).filter(e => ov.mapa.has(e)))];
      if (!propias.length) return m;
      for (const e of propias) {
        const y = ov.mapa.get(e), idx = r.map((x, i) => (x.especie === e ? i : -1)).filter(i => i >= 0);
        if (modo === 'dos' && yaHay.has(y)) { puestos.add(y); continue; }
        if (modo === 'otra') { for (const i of idx) r[i].especie = y; puestos.add(y); continue; }
        if (idx.length >= 2) { idx.forEach((i, k) => { if (k % 2 === 1) r[i].especie = y; }); puestos.add(y); continue; }
        // Una sola ranura: se usa la última ranura de un Pokémon que tenga varias en este sitio (que no sea exclusivo)
        const cuenta = new Map();
        r.forEach((x, i) => { if (!ov.mapa.has(x.especie) && ![...ov.mapa.values()].includes(x.especie)) cuenta.set(x.especie, [...(cuenta.get(x.especie) ?? []), i]); });
        const rep = [...cuenta.values()].filter(v => v.length >= 2).sort((a, b) => b.length - a.length)[0];
        if (rep) { const i = rep.at(-1); r[i] = { ...r[i], especie: y, nivel_min: r[idx[0]].nivel_min, nivel_max: r[idx[0]].nivel_max }; puestos.add(y); continue; }
        // Sin repetidos (p. ej. la supercaña, con 5 ranuras distintas): un sitio sí y otro no, entre todas las zonas
        const t = turno.get(e) ?? 0; turno.set(e, t + 1);
        if (t % 2 === 1) { r[idx[0]].especie = y; puestos.add(y); }
      }
      if (JSON.stringify(r) === JSON.stringify(ranurasDe(m))) return m;
      tocada = true;
      return { ...m, ranuras: r };
    });
    if (tocada) out.push({ ...z, metodos });
  }
  const sinSitio = [...ov.mapa.values()].filter(y => !puestos.has(y));
  return { zonas: out, cambiadas: out.length, sinSitio };
}
