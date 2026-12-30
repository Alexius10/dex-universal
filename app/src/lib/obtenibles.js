// Comprobador de Pokédex (v0.50): cómo se consigue cada Pokémon del juego con los datos que lee Fragua.
// Vías: salvaje (zonas), regalo o inicial, evolución de uno conseguible, cría (preevolución de uno conseguible).
// v0.85 (Cristal): también combates fijos, errantes, Casino, Concurso de Bichos e intercambios con personajes (estos, si
// el Pokémon que piden es conseguible). Los eventos no disponibles (Celebi) se marcan aparte. Lo que no aparece en nada
// de eso se marca como «sin datos».

/** @returns Map<id, { salvaje: string[], regalo: string[], evolucion: {de, metodo}[], cria: string[], soloIntercambio: bool }> */
/** seguro: sin contar lo que depende de la suerte de quién viva en el Bosque Blanco (v1.95); lo usa el azar para «Que se puedan conseguir todos» */
export function obtenibles(p, { seguro = false } = {}) {
  const especies = p.especies.filter(e => !e.forma_de);
  const res = new Map(especies.map(e => [e.id, { salvaje: [], regalo: [], otro: [], evento: [], evolucion: [], cria: [], soloIntercambio: false }]));
  for (const z of p.zonas ?? []) for (const m of z.metodos ?? []) for (const r of m.ranuras ?? []) {
    const x = res.get(r.especie);
    if (m.condicion === 'vecinos') { const t = `${z.nombre}, si vive ${r.quien}`; if (x && !seguro && !x.salvaje.includes(t)) x.salvaje.push(t); continue; }
    if (m.condicion === 'claro' && seguro) continue; // v1.96: salen muy de tarde en tarde
    if (x && m.condicion === 'gba') { const t = `${z.nombre}: ${m.nombre.replace(/ \(.*$/, '').toLowerCase()}`; if (!x.evento.includes(t)) x.evento.push(t); continue; } // v1.56: hace falta otro juego en la ranura de GBA
    if (x && !x.salvaje.includes(z.nombre)) x.salvaje.push(z.nombre);
  }
  for (const r of p.regalos ?? []) { const x = res.get(r.especie); if (!x) continue; if (r.id !== 'bw-zorua') x.regalo.push(r.nombre); else if (p.reglas?.parches_gba?.tickets) x.regalo.push('Zorua de Ciudad Porcelana'); else x.evento.push(r.nombre); } // v1.93: el de Negro y Blanco pide un evento
  const TIPO = { fijo: 'Combate fijo', errante: 'Errante', casino: 'Premio', concurso: 'Concurso', intercambio: 'Intercambio', prestado: 'Prestado' };
  const tratos = [], nomDe = id => p.especies.find(e => e.id === id)?.nombre;
  for (const r of p.encuentros ?? []) {
    const x = res.get(r.especie);
    if (!x) continue;
    if (r.tipo === 'evento' && r.id === 'cr-evento-celebi' && p.reglas?.parches_cristal?.gsball) x.otro.push(`Combate fijo: Santuario del Encinar con la GS Ball de la mochila (antes, dásela a César) (nivel ${r.nivel})`);
    else if (r.tipo === 'evento' && /^g3-fijo-/.test(r.id) && p.reglas?.parches_gba?.tickets) x.otro.push(`Combate fijo: ${r.lugar.replace(/; necesita.*\)/, ', con el ticket de la mochila)')} (nivel ${r.nivel})`); // v1.14
    else if (r.tipo === 'evento' && ['pt', 'dp'].includes(p.manifiesto?.juego_base) && p.reglas?.parches_gba?.tickets && /Carné Socio|Carta Pr Oak|Flauta Azur/.test(r.lugar)) x.otro.push(`Combate fijo: ${r.lugar.replace(/ \(con (el|la) (Carné Socio|Carta Pr Oak|Flauta Azur).*\)/, ' (con $1 $2 de la mochila, después de la Liga)')} (nivel ${r.nivel})`); // v1.61
    else if (r.tipo === 'evento' && p.manifiesto?.juego_base === 'hgss' && p.reglas?.parches_gba?.tickets) x.otro.push(`Combate fijo: ${r.id === 'hgss-fijo-rayquaza' ? `Torre Oculta, llevando a ${nomDe(p.encuentros.find(e => /^hgss-fijo-(kyogre|groudon)$/.test(e.id))?.especie) ?? 'el Pokémon de la misma torre'}` : 'Ciudad Plateada, con el Misticristal de la mochila'} (nivel ${r.nivel})`); // v1.81
    else if (r.tipo === 'evento' && p.manifiesto?.juego_base === 'bw' && p.reglas?.parches_gba?.tickets) x.otro.push(`Combate fijo: ${{ 'bw-fijo-landorus': r.lugar.replace(' y a ', ' o a '), 'bw-fijo-victini': 'Isla Libertad, con el T. Libertad de la mochila', 'bw-fijo-zoroark': 'Bosque Perdidos' }[r.id] ?? r.lugar} (nivel ${r.nivel})`); // v1.93
    else if (r.tipo === 'evento') x.evento.push(r.lugar);
    else if (r.tipo === 'intercambio' && !r.pide) x.otro.push(`Intercambio: ${r.lugar}`); // v1.76
    else if (r.tipo === 'intercambio') tratos.push(r);
    else x.otro.push(`${TIPO[r.tipo] ?? 'Encuentro'}: ${r.lugar}${r.nivel ? ` (nivel ${r.nivel})` : ''}`);
  }
  // Preevoluciones: quién evoluciona en quién
  const pre = new Map();
  for (const e of especies) for (const v of e.evoluciones ?? []) { if (!pre.has(v.a)) pre.set(v.a, []); pre.get(v.a).push({ de: e.id, v }); }
  const directo = id => { const x = res.get(id); return x.salvaje.length > 0 || x.regalo.length > 0 || x.otro.length > 0; };
  const ok = new Set(especies.filter(e => directo(e.id)).map(e => e.id));
  // Punto fijo: evoluciones hacia delante y cría hacia atrás
  let cambia = true;
  while (cambia) {
    cambia = false;
    // Intercambios con personajes: si lo que piden se puede conseguir
    for (const t of tratos) {
      const x = res.get(t.especie), txt = `Intercambio: ${t.lugar}, a cambio de ${p.especies.find(e => e.id === t.pide)?.nombre ?? t.pide}`;
      if (ok.has(t.pide) && !x.otro.includes(txt)) { x.otro.push(txt); if (!ok.has(t.especie)) { ok.add(t.especie); cambia = true; } }
    }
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

/** Resumen de una entrada: 'salvaje' | 'regalo' | 'otro' | 'evolucion' | 'cria' | 'intercambio' | 'evento' | 'sin_datos' (la vía principal) */
export function viaPrincipal(x) {
  if (x.salvaje.length) return 'salvaje';
  if (x.regalo.length) return 'regalo';
  if (x.otro.length) return 'otro';
  if (x.soloIntercambio) return 'intercambio';
  if (x.evolucion.some(y => y.metodo !== 'intercambio')) return 'evolucion';
  if (x.cria.length) return 'cria';
  if (x.evento.length) return 'evento';
  return 'sin_datos';
}
