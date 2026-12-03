// Dificultad automática para los entrenadores de un hack (decisiones del usuario, 03-12-2026):
// - Niveles: se suben un porcentaje elegible (redondeo al entero más cercano, máximo 100).
// - Evoluciones: si con el nivel nuevo un Pokémon ya habría evolucionado subiendo de nivel, se evoluciona
//   (solo evoluciones por nivel sin otras condiciones; piedra, intercambio y amistad no).
// - Jefes (líderes, Alto Mando, Campeón, rival y entrenadores especiales): movimientos elegidos y, si tienen
//   menos de 6, un Pokémon más del tipo principal de su equipo, al nivel de su Pokémon más fuerte.
// Todo se calcula desde los equipos del juego original: aplicarlo dos veces no acumula.

// Legendarios y singulares (n.º nacional): no se dan como Pokémon extra
export const LEGENDARIOS = new Set([144, 145, 146, 150, 151, 243, 244, 245, 249, 250, 251, 377, 378, 379, 380, 381, 382, 383, 384, 385, 386,
  480, 481, 482, 483, 484, 485, 486, 487, 488, 489, 490, 491, 492, 493, 494, 638, 639, 640, 641, 642, 643, 644, 645, 646, 647, 648, 649]);
// Movimientos que no se eligen para los jefes: se debilitan, dependen de otro estado o fallan solos
const EVITAR = new Set(['self-destruct', 'explosion', 'dream-eater', 'focus-punch', 'snore', 'sleep-talk', 'last-resort', 'belch', 'synchronoise', 'false-swipe']);

export const CLASES_JEFE = /^(Líder|Alto Mando|Campeón|Campeona|Rival|Entrenador|Entrenadora)\b/;
export const esJefe = t => CLASES_JEFE.test(t.nombre);

/** Evoluciones por nivel sin más condiciones: especie -> [{ a, nivel }] */
function evosNivel(especies) {
  const m = new Map();
  for (const e of especies) for (const v of e.evoluciones ?? []) {
    const c = v.condiciones ?? {};
    if (v.metodo === 'subir_nivel' && c.nivel_minimo && Object.keys(c).length === 1) {
      if (!m.has(e.id)) m.set(e.id, []);
      m.get(e.id).push({ a: v.a, nivel: c.nivel_minimo });
    }
  }
  return m;
}

/** Nivel mínimo al que un Pokémon salvaje o de entrenador «tiene sentido» (para no dar un Dragonite a nivel 20) */
function nivelesMinimos(especies) {
  const previo = new Map();
  for (const e of especies) for (const v of e.evoluciones ?? []) if (!previo.has(v.a)) previo.set(v.a, { de: e.id, v });
  const memo = new Map();
  const min = id => {
    if (memo.has(id)) return memo.get(id);
    memo.set(id, 1);
    const p = previo.get(id);
    let n = 1;
    // Por nivel: el nivel que pide; por otros medios: 10 más que la fase anterior, como mínimo 20
    if (p) n = p.v.condiciones?.nivel_minimo ?? Math.max(20, min(p.de) + 10);
    if (p) n = Math.max(n, min(p.de));
    memo.set(id, n);
    return n;
  };
  return min;
}

/** Los 4 mejores movimientos que aprende por nivel hasta `nivel`: hasta 3 de daño (mejor de tipos distintos) y 1 de estado */
export function mejoresMovimientos(e, nivel, movs, propios = []) {
  // Candidatos: lo que aprende por nivel y los movimientos que ya llevaba (MT de los líderes, por ejemplo)
  const aprende = [...new Set([...(e?.aprendizaje?.nivel ?? []).filter(([n]) => n <= nivel).map(([, m]) => m), ...propios])].filter(m => movs.has(m) && !EVITAR.has(m));
  const valor = id => { const m = movs.get(id); return (m.potencia ?? 0) * ((m.precision ?? 100) / 100) * (e.tipos.includes(m.tipo) ? 1.5 : 1); };
  const dano = aprende.filter(id => (movs.get(id).potencia ?? 0) > 1).sort((a, b) => valor(b) - valor(a));
  const estado = aprende.filter(id => !((movs.get(id).potencia ?? 0) > 1));
  const elegidos = [];
  const tipos = new Set();
  for (const id of dano) if (elegidos.length < 3 && !tipos.has(movs.get(id).tipo)) { elegidos.push(id); tipos.add(movs.get(id).tipo); }
  for (const id of dano) if (elegidos.length < 3 && !elegidos.includes(id)) elegidos.push(id);
  // El de estado: el último que aprende (suele ser el mejor de su línea)
  if (estado.length) elegidos.push(estado[estado.length - 1]);
  for (const id of dano) if (elegidos.length < 4 && !elegidos.includes(id)) elegidos.push(id);
  for (const id of [...estado].reverse()) if (elegidos.length < 4 && !elegidos.includes(id)) elegidos.push(id);
  if (!elegidos.length) return [...propios, ...(e?.aprendizaje?.nivel ?? []).map(([, m]) => m)].filter(m => movs.has(m)).slice(0, 1);
  return elegidos.slice(0, 4);
}

/**
 * Calcula los entrenadores con la dificultad aplicada.
 * `p`: paquete del juego (especies, movimientos); `base`: entrenadores del juego original.
 * Devuelve la lista completa de entrenadores (copias), con los mismos ids.
 */
export function aplicarDificultad(p, base, { porcentaje = 0, evolucionar = true, jefes = true }) {
  const esp = new Map(p.especies.map(e => [e.id, e]));
  const movs = new Map(p.movimientos.map(m => [m.id, m]));
  const evos = evosNivel(p.especies);
  const minNivel = nivelesMinimos(p.especies);
  const subir = n => Math.min(100, Math.max(1, Math.round(n * (1 + porcentaje / 100))));
  const evolucionada = (id, nivel) => {
    for (let paso = 0; paso < 3; paso++) {
      const v = (evos.get(id) ?? []).find(x => x.nivel <= nivel && esp.has(x.a));
      if (!v) break;
      id = v.a;
    }
    return id;
  };
  // Candidatos para el Pokémon extra: especies del juego no legendarias, por tipo
  const candidatos = p.especies.filter(e => !e.forma_de && !LEGENDARIOS.has(e.numero) && e.aprendizaje?.nivel?.length);
  const total = e => Object.values(e.stats ?? {}).reduce((s, x) => s + x, 0);

  return base.map(t0 => {
    const t = structuredClone(t0);
    if (!t.equipo?.length) return t;
    for (const m of t.equipo) {
      m.nivel = subir(m.nivel);
      if (evolucionar) m.especie = evolucionada(m.especie, m.nivel);
    }
    if (!jefes || !esJefe(t)) return t;
    // Pokémon extra del tipo principal
    if (t.equipo.length < 6) {
      const cuenta = new Map();
      for (const m of t.equipo) for (const ty of esp.get(m.especie)?.tipos ?? []) cuenta.set(ty, (cuenta.get(ty) ?? 0) + 1);
      // Si hay empate, gana el que no es Normal (Pegaso: Volador antes que Normal)
      const tipo = [...cuenta].sort((a, b) => b[1] - a[1] || (a[0] === 'normal') - (b[0] === 'normal'))[0]?.[0];
      // Ni muy por encima de su equipo: como mucho un 15 % más de estadísticas base que su mejor Pokémon
      const tope = Math.max(...t.equipo.map(m => total(esp.get(m.especie) ?? {}))) * 1.15;
      const nivel = Math.max(...t.equipo.map(m => m.nivel));
      const usados = new Set(t.equipo.map(m => m.especie));
      const extra = candidatos
        .filter(e => e.tipos.includes(tipo) && !usados.has(e.id) && total(e) <= tope && minNivel(e.id) <= nivel && evolucionada(e.id, nivel) === e.id)
        .sort((a, b) => total(b) - total(a) || a.numero - b.numero)[0];
      if (extra) t.equipo.push({ especie: extra.id, nivel, objeto: null, movimientos: null });
    }
    // Movimientos elegidos para todo el equipo
    t.con_movimientos = true;
    t.equipo.forEach((m, i) => { m.movimientos = mejoresMovimientos(esp.get(m.especie), m.nivel, movs, t0.con_movimientos ? t0.equipo[i]?.movimientos ?? [] : []); });
    t.n_pokemon = t.equipo.length;
    return t;
  });
}
