// Comprobador de Pokédex (v0.50): cómo se consigue cada Pokémon del juego con los datos que lee Fragua.
// Vías: salvaje (zonas), regalo o inicial, evolución de uno conseguible, cría (preevolución de uno conseguible).
// Lo que no aparece puede conseguirse igualmente por encuentros fijos, Casino, intercambios con personajes o eventos,
// que Fragua todavía no lee: se marca como «sin datos», no como imposible.

/** @returns Map<id, { salvaje: string[], regalo: string[], evolucion: {de, metodo}[], cria: string[], soloIntercambio: bool }> */
export function obtenibles(p) {
  const especies = p.especies.filter(e => !e.forma_de);
  const res = new Map(especies.map(e => [e.id, { salvaje: [], regalo: [], evolucion: [], cria: [], soloIntercambio: false }]));
  for (const z of p.zonas ?? []) for (const m of z.metodos ?? []) for (const r of m.ranuras ?? []) {
    const x = res.get(r.especie);
    if (x && !x.salvaje.includes(z.nombre)) x.salvaje.push(z.nombre);
  }
  for (const r of p.regalos ?? []) { const x = res.get(r.especie); if (x) x.regalo.push(r.nombre); }
  // Preevoluciones: quién evoluciona en quién
  const pre = new Map();
  for (const e of especies) for (const v of e.evoluciones ?? []) { if (!pre.has(v.a)) pre.set(v.a, []); pre.get(v.a).push({ de: e.id, v }); }
  const directo = id => { const x = res.get(id); return x.salvaje.length > 0 || x.regalo.length > 0; };
  const ok = new Set(especies.filter(e => directo(e.id)).map(e => e.id));
  // Punto fijo: evoluciones hacia delante y cría hacia atrás
  let cambia = true;
  while (cambia) {
    cambia = false;
    for (const e of especies) {
      const x = res.get(e.id);
      // Evolución desde uno conseguible
      for (const { de, v } of pre.get(e.id) ?? []) {
        if (!ok.has(de)) continue;
        if (!x.evolucion.some(y => y.de === de)) { x.evolucion.push({ de, metodo: v.metodo }); }
      }
      const porEvo = x.evolucion.some(y => y.metodo !== 'intercambio');
      const porIntercambio = x.evolucion.length > 0 && !porEvo;
      // Cría: preevolución directa de uno conseguible (sin contar los que solo se consiguen por intercambio)
      for (const v of e.evoluciones ?? []) if (ok.has(v.a) && !res.get(v.a).soloIntercambio && !x.cria.includes(v.a)) x.cria.push(v.a);
      const conseguible = directo(e.id) || porEvo || x.cria.length > 0;
      x.soloIntercambio = !conseguible && porIntercambio;
      if ((conseguible || porIntercambio) && !ok.has(e.id)) { ok.add(e.id); cambia = true; }
    }
  }
  return res;
}

/** Resumen de una entrada: 'salvaje' | 'regalo' | 'evolucion' | 'cria' | 'intercambio' | 'sin_datos' (la vía principal) */
export function viaPrincipal(x) {
  if (x.salvaje.length) return 'salvaje';
  if (x.regalo.length) return 'regalo';
  if (x.soloIntercambio) return 'intercambio';
  if (x.evolucion.some(y => y.metodo !== 'intercambio')) return 'evolucion';
  if (x.cria.length) return 'cria';
  return 'sin_datos';
}
