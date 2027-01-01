// Avisos antes de generar (v0.50): cosas que probablemente no quieres en el hack. No impiden generar.
import { esGen2 } from './rom/familia2.js';
import { obtenibles, viaPrincipal } from './obtenibles.js';
import { LEGENDARIOS, entraLeg, esJefe } from './dificultad.js';

const maxNv = t => Math.max(0, ...(t.equipo ?? []).map(m => m.nivel));

/** @returns {{ texto: string, seccion: string|null }[]} */
export function avisosHack(p, base) {
  const out = [];
  const nEsp = id => p.especies.find(e => e.id === id)?.nombre ?? id;
  const lista = (l, n = 6) => l.slice(0, n).join(', ') + (l.length > n ? ` y ${l.length - n} más` : '');

  // 1) Pokémon que se podían conseguir en el juego original y en el hack ya no
  if ((p.zonas ?? []).length) {
    const a = obtenibles(base), b = obtenibles(p), perdidos = [];
    const mal = x => ['sin_datos', 'intercambio'].includes(viaPrincipal(x));
    for (const [id, x] of a) if (!mal(x) && b.has(id) && mal(b.get(id))) perdidos.push(nEsp(id));
    if (perdidos.length) out.push({ texto: `Ya no se pueden conseguir (en el juego original sí): ${lista(perdidos)}.`, seccion: 'dex' });
  }
  // v0.81: Unown en Cristal. Como inicial o regalo cuelga el juego al enseñarlo (comprobado por el usuario);
  // como salvaje fuera de las Ruinas Alfa no sale hasta descifrar letras allí
  const hg = p.manifiesto?.juego_base === 'hgss'; // v1.74: misma regla con los rompecabezas
  if (esGen2(p.manifiesto?.juego_base) || hg) {
    const reg = (p.regalos ?? []).filter(x => x.especie === 'unown').map(x => x.nombre);
    if (reg.length && !hg) out.push({ texto: `Unown como inicial o regalo cuelga el juego al enseñarlo: cámbialo en ${lista(reg)}.`, seccion: 'regalos' });
    const zon = (p.zonas ?? []).filter(z => !/ruinas alfa/i.test(z.nombre) && z.metodos.some(m => m.ranuras.some(r => r.especie === 'unown'))).map(z => z.nombre);
    if (zon.length) out.push({ texto: `Unown salvaje fuera de las Ruinas Alfa no aparecerá hasta ${hg ? 'resolver un rompecabezas de' : 'descifrar letras en'} las ruinas: ${lista(zon)}.`, seccion: 'salvajes' });
  }
  // 2) Legendarios como salvajes normales (LEGENDARIOS va por número de Pokédex)
  const num = new Map(p.especies.map(e => [e.id, e.numero]));
  const gr = p.receta?.aleatorio?.leg ?? []; // v2.02: los grupos elegidos en el aleatorio no se avisan
  const esLeg = id => LEGENDARIOS.has(num.get(id)) && !(gr.length && entraLeg(num.get(id), gr));
  const legZ = new Map();
  for (const z of p.zonas ?? []) for (const m of z.metodos ?? []) for (const r of m.ranuras ?? []) if (esLeg(r.especie)) { if (!legZ.has(r.especie)) legZ.set(r.especie, new Set()); legZ.get(r.especie).add(z.nombre); }
  const legBase = new Set(); for (const z of base.zonas ?? []) for (const m of z.metodos ?? []) for (const r of m.ranuras ?? []) if (esLeg(r.especie)) legBase.add(r.especie);
  const nuevosLeg = [...legZ].filter(([id]) => !legBase.has(id));
  if (nuevosLeg.length) out.push({ texto: `Legendarios como salvajes: ${nuevosLeg.map(([id, zs]) => `${nEsp(id)} (${lista([...zs], 3)})`).join('; ')}.`, seccion: 'salvajes' });
  // 3) Jefes con el equipo más flojo que en el juego original
  const bEnt = new Map((base.entrenadores ?? []).map(t => [t.id, t]));
  const flojos = (p.entrenadores ?? []).filter(t => esJefe(t) && bEnt.has(t.id) && (maxNv(t) < maxNv(bEnt.get(t.id)) || t.equipo.length < bEnt.get(t.id).equipo.length));
  if (flojos.length) out.push({ texto: `Jefes más flojos que en el original (menos nivel o menos Pokémon): ${lista(flojos.map(t => t.nombre))}.`, seccion: 'entrenadores' });
  // 4) Iniciales repetidos
  const ini = (p.regalos ?? []).filter(r => /inicial/i.test(r.nombre)).map(r => r.especie);
  const rep = ini.filter((x, i) => ini.indexOf(x) !== i);
  if (rep.length) out.push({ texto: `Iniciales repetidos: ${[...new Set(rep)].map(nEsp).join(', ')}.`, seccion: 'regalos' });
  // 5) Salvajes con nivel por encima de 100 o muy por encima del original (más de 20 niveles)
  const bZ = new Map((base.zonas ?? []).map(z => [z.id, z]));
  const saltos = [];
  for (const z of p.zonas ?? []) {
    const bz = bZ.get(z.id); if (!bz) continue;
    const mx = zz => Math.max(0, ...zz.metodos.flatMap(m => m.ranuras.map(r => r.nivel_max ?? 0)));
    if (mx(z) - mx(bz) > 20) saltos.push(z.nombre);
  }
  if (saltos.length) out.push({ texto: `Zonas con salvajes más de 20 niveles por encima del original: ${lista(saltos)}.`, seccion: 'salvajes' });
  // 6) Repelente infinito (objeto clave): no conviene venderlo ni repartirlo varias veces
  if (p.reglas?.parches_cristal?.repelente) {
    const rep = p.indices_juego?.objetos?.[0x14];
    const nombre = p.objetos?.find(o => o.id === rep)?.nombre ?? 'Repelente';
    const tiendas = (p.tiendas ?? []).filter(t => t.objetos.includes(rep)).map(t => t.nombre);
    const suelo = (p.objetos_mapa ?? []).filter(o => o.objeto === rep);
    if (tiendas.length) out.push({ texto: `Repelente infinito: ${nombre} sigue a la venta (${lista(tiendas, 3)}); al ser objeto clave no conviene venderlo (comprar varios no tiene sentido).`, seccion: 'objetos' });
    // v0.82: ya va en la mochila al empezar; uno en el suelo (de hacks anteriores) sobra
    if (suelo.length) out.push({ texto: `Repelente infinito: ya está en la mochila al empezar, pero también en ${suelo.length === 1 ? 'un objeto del suelo' : `${suelo.length} objetos del suelo`} (${lista(suelo.map(o => o.lugar))}). Desactiva y vuelve a activar la mejora en Mejoras del juego para quitarlo.`, seccion: 'nivel' });
  }
  // 7) Centro Pokémon portátil y Nuzlocke: el Botiquín revive a los debilitados (como un Centro Pokémon)
  if (p.reglas?.parches_cristal?.botiquin) {
    const bot = p.indices_juego?.objetos?.[0x19];
    const suelo = (p.objetos_mapa ?? []).filter(o => o.objeto === bot);
    if (bot && suelo.length) out.push({ texto: `Botiquín: ya está en la mochila al empezar, pero también en el suelo (${lista(suelo.map(o => o.lugar))}). Desactiva y vuelve a activar la mejora en Mejoras del juego para quitarlo.`, seccion: 'nivel' });
    const revivir = new Set(['revive', 'max-revive']);
    const habia = [...(base.objetos_mapa ?? []), ...(base.tiendas ?? []).flatMap(t => t.objetos.map(objeto => ({ objeto })))].some(x => revivir.has(x.objeto));
    const hay = [...(p.objetos_mapa ?? []), ...(p.tiendas ?? []).flatMap(t => t.objetos.map(objeto => ({ objeto })))].some(x => revivir.has(x.objeto));
    if (habia && !hay) out.push({ texto: 'Parece un Nuzlocke (sin Revivir) y el Botiquín, como un Centro Pokémon, también revive a los debilitados: si juegas con esa regla, no lo uses con ellos.', seccion: 'nivel' });
  }
  // v1.29: lo mismo en Rojo Fuego / Verde Hoja (parches_gba): Repelente a la venta y Botiquín con Nuzlocke
  const pg = p.reglas?.parches_gba;
  if (pg?.repelente) {
    const rep = p.indices_juego?.objetos?.[['pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(p.manifiesto?.juego_base) ? 79 : 0x56];
    const nombre = p.objetos?.find(o => o.id === rep)?.nombre ?? 'Repelente';
    const tiendas = (p.tiendas ?? []).filter(t => t.objetos.includes(rep)).map(t => t.nombre);
    if (rep && tiendas.length) out.push({ texto: `Repelente infinito: ${nombre} sigue a la venta (${lista(tiendas, 3)}); al ser objeto clave no conviene venderlo (comprar varios no tiene sentido).`, seccion: 'objetos' });
  }
  if (pg?.botiquin) {
    const revivir = new Set(['revive', 'max-revive']);
    const habia = [...(base.objetos_mapa ?? []), ...(base.tiendas ?? []).flatMap(t => t.objetos.map(objeto => ({ objeto })))].some(x => revivir.has(x.objeto));
    const hay = [...(p.objetos_mapa ?? []), ...(p.tiendas ?? []).flatMap(t => t.objetos.map(objeto => ({ objeto })))].some(x => revivir.has(x.objeto));
    if (habia && !hay) out.push({ texto: 'Parece un Nuzlocke (sin Revivir) y el Botiquín, como un Centro Pokémon, también revive a los debilitados: si juegas con esa regla, no lo uses con ellos.', seccion: 'mejoras3' });
  }
  // v1.64: Rojo Fuego/Verde Hoja cortan la evolución a Pokémon posteriores a Mew hasta tener la Pokédex Nacional
  if (p.manifiesto?.juego_base === 'frlg' && !pg?.evonac) {
    const cortados = d => {
      const N = new Map(d.especies.map(e => [e.id, e])), vistos = new Set(), r = new Set();
      const mira = id => { const e = N.get(id); if (!e || vistos.has(id)) return; vistos.add(id); for (const v of e.evoluciones ?? []) { if ((N.get(v.a)?.numero ?? 0) > 151) r.add(id); mira(v.a); } };
      for (const x of d.regalos ?? []) mira(x.especie);
      for (const z of d.zonas ?? []) for (const k of z.metodos ?? []) for (const x of k.ranuras ?? []) mira(x.especie);
      return r;
    };
    const antes = cortados(base), ahora = [...cortados(p)].filter(id => !antes.has(id));
    if (ahora.length) out.push({ texto: `No evolucionarán hasta tener la Pokédex Nacional, después de la Liga: ${lista(ahora.map(nEsp))}. Se arregla activando «Evolucionar sin la Pokédex Nacional» en Mejoras del juego.`, seccion: 'mejoras3' });
  }
  // v1.54: MO y objetos clave que estaban en el suelo y ya no: la partida puede quedarse sin salida
  {
    const O = new Map((base.objetos ?? []).map(o => [o.id, o])), hay = new Set([...(p.objetos_mapa ?? []).map(x => x.objeto), ...(p.tiendas ?? []).flatMap(t => t.objetos)]);
    const falta = [...new Set((base.objetos_mapa ?? []).map(x => x.objeto))].filter(id => (O.get(id)?.bolsillo === 'clave' || /^hm\d/.test(id)) && !hay.has(id)).map(id => O.get(id)?.nombre ?? id);
    if (falta.length) out.push({ texto: `Ya no ${falta.length === 1 ? 'está' : 'están'} en el suelo ni a la venta: ${lista(falta)}. Si hace${falta.length === 1 ? '' : 'n'} falta para avanzar, la partida puede quedarse atascada.`, seccion: 'objetos' });
  }
  return out;
}
