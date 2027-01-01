import { esGen2 } from './rom/familia2.js';
import { categoriaEfectiva, rolEspecie } from './aleatorioMovs.js';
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
// v2.02 (petición del usuario, 01-01-2027): los mismos, en tres grupos, para elegir cuáles entran en el aleatorio. Arceus va con los singulares (su
// clasificación oficial; lo decidió él)
export const GRUPOS_LEG = {
  men: { nombre: 'Legendarios menores', ids: new Set([144, 145, 146, 243, 244, 245, 377, 378, 379, 380, 381, 480, 481, 482, 485, 486, 488, 638, 639, 640, 641, 642, 645]) },
  may: { nombre: 'Legendarios mayores', ids: new Set([150, 249, 250, 382, 383, 384, 483, 484, 487, 643, 644, 646]) },
  sin: { nombre: 'Singulares', ids: new Set([151, 251, 385, 386, 489, 490, 491, 492, 493, 494, 647, 648, 649]) },
};
/** ¿Puede salir esta especie (n.º nacional) con los grupos elegidos? Sin grupos, ningún legendario */
export const entraLeg = (numero, grupos) => !LEGENDARIOS.has(numero) || (grupos ?? []).some(g => GRUPOS_LEG[g]?.ids.has(numero));
// Movimientos que no se eligen para los jefes: se debilitan, dependen de otro estado o fallan solos
const EVITAR = new Set(['self-destruct', 'explosion', 'dream-eater', 'focus-punch', 'snore', 'sleep-talk', 'last-resort', 'belch', 'synchronoise', 'false-swipe']);

// v1.58: juegos que ya traen cada ataque como físico o especial: no se ajustan los ataques de los entrenadores
export const DIVISION_DE_SERIE = new Set(['pt', 'dp', 'hgss', 'bw', 'b2w2']);
// v1.58: 4.ª generación. Movimientos que debilitan al que los usa, dependen de su objeto o fallan casi siempre en manos de la IA
const G4 = new Set(['pt', 'dp', 'hgss', 'bw', 'b2w2']); // v1.85: Negro y Blanco usan las mismas listas y las suyas
const EVITAR5 = new Set(['final-gambit', 'after-you', 'ally-switch', 'quash', 'quick-guard', 'wide-guard', 'bestow', 'heal-pulse', 'soak', 'reflect-type', 'telekinesis', 'magic-room', 'wonder-room', 'entrainment', 'simple-beam', 'guard-split', 'power-split', 'sky-drop']);
const EVITAR4 = new Set(['memento', 'healing-wish', 'lunar-dance', 'natural-gift', 'fling', 'trump-card', 'me-first', 'copycat', 'captivate', 'grudge', 'imprison', 'recycle', 'teleport', 'splash', 'follow-me', 'helping-hand', 'spit-up', 'swallow', 'camouflage', 'worry-seed', 'gastro-acid', 'future-sight', 'doom-desire']);
const evita = (id, movs) => EVITAR.has(id) || (movs.g4 && EVITAR4.has(id)) || (movs.g5 && EVITAR5.has(id));

export const CLASES_JEFE = /^(Líder|Alto Mando|Campeón|Campeona|Rival|Entrenador|Entrenadora)\b/;
// v0.80: en 3.ª gen el lector marca cada entrenador con `jefe` ({ tramo, variado } o null)
export const esJefe = t => (t.jefe !== undefined ? !!t.jefe : CLASES_JEFE.test(t.nombre));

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
/** v0.91: movimientos con su categoría efectiva en el hack (`cat`: fisico/especial/estado), según la división física/especial */
export function movsDe(p) {
  const pm = (p.reglas?.categoria_dano ?? 'por_tipo') !== 'por_tipo';
  const ct = new Map((p.tipos ?? []).map(t => [t.id, t.categoria]));
  const r = new Map((p.movimientos ?? []).map(m => [m.id, { ...m, cat: categoriaEfectiva(m, pm, ct) }]));
  r.g4 = G4.has(p.manifiesto?.juego_base); r.g5 = ['bw', 'b2w2'].includes(p.manifiesto?.juego_base);
  return r;
}
// v0.91 (petición del usuario): un Pokémon físico (Ataque > At. Esp. + 15 %) solo lleva ataques físicos, uno especial solo
// especiales; los mixtos, de los dos. Los de estado, siempre. Si no tiene ninguno de su categoría, se permiten los demás.
const encaja = (e, m) => !m?.cat || m.cat === 'estado' || (e?.stats ? ((r => r === 'mixto' || r === m.cat)(rolEspecie(e, 15))) : true);
const deSuCategoria = (e, ids, movs) => { const f = ids.filter(id => encaja(e, movs.get(id))); return f.length ? f : ids; };

/** v0.91: cambia los ataques de la otra categoría (un físico con ataques especiales o al revés) por otros de la suya que
 *  pueda aprender (por nivel, MT, MO o tutor); si no hay ninguno, se quedan. Los de estado no se tocan.
 *  v1.36 (decisión del usuario): primero uno del mismo tipo (Surf → Cascada); si no hay, de cualquier tipo. En los dos casos
 *  el de potencia más parecida al que sustituye, para no cambiar la dificultad. */
function ajustarMovs(e, nivel, lista, movs) {
  if (!e?.stats || !lista?.length) return lista;
  const rol = rolEspecie(e, 15);
  if (rol === 'mixto') return lista;
  const malo = id => { const x = id && movs.get(id); return !!x && x.cat !== 'estado' && x.cat !== rol && (x.potencia ?? 0) > 1; };
  if (!lista.some(malo)) return lista;
  // Para no cambiar la dificultad, el de potencia más parecida (no el más fuerte): Placaje no pasa a Rayo por MT.
  // A igual diferencia, mejor uno que aprenda por nivel que por MT o tutor.
  const pot = id => { const x = movs.get(id); return (x.potencia ?? 0) * ((x.precision ?? 100) / 100); };
  const porNivel = new Set((e.aprendizaje?.nivel ?? []).filter(([n]) => n <= nivel).map(([, m]) => m));
  const usados = new Set(lista.filter(Boolean));
  const libres = aprendibles(e, nivel, movs, true).filter(id => { const x = movs.get(id); return x.cat === rol && (x.potencia ?? 0) > 1 && !usados.has(id) && !MO_MAPA.has(id); });
  return lista.map(id => {
    if (!malo(id) || !libres.length) return id;
    const tipo = movs.get(id).tipo, p0 = pot(id);
    const orden = (x, y) => Math.abs(pot(x) - p0) - Math.abs(pot(y) - p0) || porNivel.has(y) - porNivel.has(x) || pot(x) - pot(y);
    // Del mismo tipo, si no se aleja mucho en potencia (Lengüetazo no pasa a Bola Sombra en el 4.º gimnasio)
    const cerca = c => Math.abs(pot(c) - p0) <= Math.max(30, p0 * 0.5);
    const mismo = libres.filter(c => movs.get(c).tipo === tipo && cerca(c)).sort(orden);
    const n = mismo[0] ?? [...libres].sort(orden)[0];
    libres.splice(libres.indexOf(n), 1);
    return n;
  });
}
function ajustarCategoria(t, { esp, movs }) {
  for (const m of t.equipo) m.movimientos = ajustarMovs(esp.get(m.especie), m.nivel, m.movimientos, movs);
  return t;
}
/** v1.36: con la división física/especial activa, ajuste sin azar de los entrenadores con ataques propios y del Frente
 *  Batalla (nivel 100, el más alto al que pueden llegar). Devuelve { entrenadores, frente, n } (n = cuántos cambian). */
export function ajustarAFisicoEspecial(p, entrenadores, frente) {
  const esp = new Map(p.especies.map(e => [e.id, e])), movs = movsDe(p);
  let n = 0;
  const ent = (entrenadores ?? []).map(t => {
    if (!t.con_movimientos || t.sin_uso || !t.equipo) return t;
    const nt = ajustarCategoria(structuredClone(t), { esp, movs });
    if (JSON.stringify(nt.equipo) !== JSON.stringify(t.equipo)) { n++; return nt; }
    return t;
  });
  let nf = 0;
  const fre = frente && frente.map(x => {
    const ms = ajustarMovs(esp.get(x.especie), x.tipo === 'torre' && x.id.startsWith('bt50-') ? 50 : 100, x.movimientos, movs); // v1.40: Torre de nivel 50
    if (ms === x.movimientos || JSON.stringify(ms) === JSON.stringify(x.movimientos)) return x;
    nf++; return { ...x, movimientos: ms };
  });
  return { entrenadores: ent, frente: fre, n, nf };
}

// v0.92 (petición del usuario): no todos llevan un movimiento de estado y no se repiten en el equipo. Más o menos la
// mitad de los Pokémon lleva uno (más si tiene pocos ataques), ninguno se repite dentro de un mismo equipo y Tóxico
// sale mucho menos que los demás (casi todos lo aprenden por MT y acababa en medio Alto Mando).
const PESO_ESTADO = { toxic: 0.25, 'double-team': 0.8, 'confuse-ray': 0.8 };
function elegirEstado(opciones, nDano, rnd, enEquipo) {
  const c = opciones.filter(id => !enEquipo?.has(id));
  if (!c.length) return null;
  const prob = nDano >= 3 ? 0.45 : nDano === 2 ? 0.75 : 1;
  if (rnd() >= prob) return null;
  const tot = c.reduce((t, id) => t + (PESO_ESTADO[id] ?? 1), 0);
  let x = rnd() * tot;
  for (const id of c) { x -= PESO_ESTADO[id] ?? 1; if (x < 0) return id; }
  return c[c.length - 1];
}
// Azar determinista para quien no lo trae (misma especie y nivel → mismo resultado)
const azarDe = (e, nivel) => azar([...(e?.id ?? '')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, nivel * 2654435761 >>> 0));

export function mejoresMovimientos(e, nivel, movs, propios = [], { rnd = null, enEquipo = null } = {}) {
  // Candidatos: lo que aprende por nivel y los movimientos que ya llevaba (MT de los líderes, por ejemplo)
  const aprende = [...new Set([...(e?.aprendizaje?.nivel ?? []).filter(([n]) => n <= nivel).map(([, m]) => m), ...propios])].filter(m => movs.has(m) && !evita(m, movs));
  const valor = id => { const m = movs.get(id); return (m.potencia ?? 0) * ((m.precision ?? 100) / 100) * (e.tipos.includes(m.tipo) ? 1.5 : 1); };
  let dano = deSuCategoria(e, aprende.filter(id => (movs.get(id).potencia ?? 0) > 1), movs);
  // si por nivel no tiene ataques de su categoría, se buscan entre sus MT, MO y tutores
  if (dano.length && !dano.some(id => encaja(e, movs.get(id)) && movs.get(id).cat !== 'estado') && movs.get(dano[0])?.cat) {
    const mt = [...(e?.aprendizaje?.maquinas ?? []), ...(e?.aprendizaje?.tutor ?? [])].filter(id => movs.has(id) && !evita(id, movs) && !MO_MAPA.has(id) && (movs.get(id).potencia ?? 0) > 1 && encaja(e, movs.get(id)));
    if (mt.length) dano = mt;
  }
  dano = dano.sort((a, b) => valor(b) - valor(a));
  const estado = aprende.filter(id => !((movs.get(id).potencia ?? 0) > 1) && !(movs.g4 && movs.get(id).categoria !== 'estado')); // v1.58: en 4.ª, sin los de potencia variable (Hierba Lazo, Contraataque)
  const elegidos = [];
  const tipos = new Set();
  for (const id of dano) if (elegidos.length < 3 && !tipos.has(movs.get(id).tipo)) { elegidos.push(id); tipos.add(movs.get(id).tipo); }
  for (const id of dano) if (elegidos.length < 3 && !elegidos.includes(id)) elegidos.push(id);
  // De estado: no siempre, sin repetir en el equipo (v0.92); entre los últimos que aprende (suelen ser los mejores)
  const s = elegirEstado(estado.slice(-3), dano.length, rnd ?? azarDe(e, nivel), enEquipo);
  if (s) { elegidos.push(s); enEquipo?.add(s); }
  for (const id of dano) if (elegidos.length < 4 && !elegidos.includes(id)) elegidos.push(id);
  // solo si no tiene ataques suficientes, más de estado
  for (const id of [...estado].reverse()) if (elegidos.length < Math.min(4, 1 + dano.length) && !elegidos.includes(id) && !enEquipo?.has(id)) { elegidos.push(id); enEquipo?.add(id); }
  if (!elegidos.length) return [...propios, ...(e?.aprendizaje?.nivel ?? []).map(([, m]) => m)].filter(m => movs.has(m)).slice(0, 1);
  return elegidos.slice(0, 4);
}

/**
 * Calcula los entrenadores con la dificultad aplicada.
 * `p`: paquete del juego (especies, movimientos); `base`: entrenadores del juego original.
 * Devuelve la lista completa de entrenadores (copias), con los mismos ids.
 */
// v1.05 (decisión del usuario): el primer combate del rival (laboratorio) no recibe Pokémon extra ni refuerzo de jefe, solo
// la subida de nivel: con 4 Pokémon contra un inicial de nivel 5 era casi imposible. Cristal y Rojo Fuego/Verde Hoja.
// v1.30: por juego (los números de entrenador se repiten entre Rojo Fuego y Esmeralda). Esmeralda: Bruno y Aura en la Ruta 103
const PRIMER_RIVAL_JUEGO = { b2w2: new Set([161, 162, 163].map(n => `entrenador-${n}`)), bw: new Set([53, 54, 55, 59, 60, 61].map(n => `entrenador-${n}`)), hgss: new Set(['entrenador-495', 'entrenador-496', 'entrenador-497']), pt: new Set(['entrenador-850', 'entrenador-851', 'entrenador-852']), 'oro-plata': new Set(['cr-ent-9-1', 'cr-ent-9-2', 'cr-ent-9-3']), cristal: new Set(['cr-ent-9-1', 'cr-ent-9-2', 'cr-ent-9-3']), frlg: new Set(['entrenador-326', 'entrenador-327', 'entrenador-328']), e: new Set([520, 523, 526, 529, 532, 535, 853, 854].map(n => `entrenador-${n}`)), rs: new Set([520, 523, 526, 529, 532, 535].map(n => `entrenador-${n}`)) };
export const esPrimerRival = (id, juego) => !!PRIMER_RIVAL_JUEGO[juego]?.has(id);
export function aplicarDificultad(p, base, { porcentaje = 0, evolucionar = true, jefes = true, semilla = 1, libre = false }) {
  const esp = new Map(p.especies.map(e => [e.id, e]));
  const movs = movsDe(p);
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
  let candidatos = p.especies.filter(e => !e.forma_de && !LEGENDARIOS.has(e.numero) && e.aprendizaje?.nivel?.length && !(e.id === 'unown' && (esGen2(p.manifiesto?.juego_base) || G4.has(p.manifiesto?.juego_base))));
  // v0.80: en 3.ª gen (Rojo Fuego/Esmeralda) solo Pokémon que aparecen en el juego (salvajes o en equipos) y sus
  // evoluciones; si no, los jefes de Kanto acababan con Pokémon de Hoenn que no se pueden conseguir. Cristal no cambia.
  if (base.some(t => t.jefe !== undefined) && (p.zonas ?? []).length) {
    const hay = new Set();
    for (const z of p.zonas) for (const m of z.metodos) for (const r of m.ranuras) if (r.especie) hay.add(r.especie);
    for (const t of base) for (const m of t.equipo ?? []) if (!t.sin_uso) hay.add(m.especie);
    for (let cambio = true; cambio;) {
      cambio = false;
      for (const e of p.especies) if (hay.has(e.id)) for (const v of e.evoluciones ?? []) if (v.a && !hay.has(v.a)) { hay.add(v.a); cambio = true; }
    }
    candidatos = candidatos.filter(e => hay.has(e.id));
  }
  const total = e => Object.values(e?.stats ?? {}).reduce((s, x) => s + x, 0);

  const aux = { esp, movs, evolucionada, minNivel, candidatos, total, ids: new Set((p.objetos ?? []).map(o => o.id)) };
  const out = base.map(t0 => {
    const t = structuredClone(t0);
    if (!t.equipo?.length || t.sin_uso) return t;
    for (const m of t.equipo) {
      m.nivel = subir(m.nivel);
      if (evolucionar) m.especie = evolucionada(m.especie, m.nivel);
    }
    // v0.86/v0.87 (petición del usuario): ningún equipo con Pokémon repetidos, tampoco los entrenadores normales (los que
    // salen al evolucionar o ya traía el original). Se cambia la especie de los repetidos (se queda el de más nivel).
    const antes = t.equipo.map(m => m.especie);
    const variado = libre || (t.jefe !== undefined ? !!t.jefe?.variado : VARIADOS.has(t.crudo?.clase));
    sinRepetir(t, aux, azar(semilla ^ ((t.indice ?? t.crudo?.n ?? 0) * 104729 + (t.crudo?.clase ?? 0) * 7919 + 17)), variado);
    // v0.59: configuración por tramos (objeto); `true` es el refuerzo sencillo de antes
    const primerRival = esPrimerRival(t.id, p.manifiesto?.juego_base);
    if (!primerRival && jefes && typeof jefes === 'object' && tramoJefe(t) != null) return reforzarJefe(p, t, jefes, semilla, { ...aux, libre });
    if (primerRival || !jefes || !esJefe(t) || typeof jefes === 'object') {
      // Los que cambiaron de especie necesitan movimientos propios si el entrenador los lleva
      if (t.con_movimientos) { const enEquipo = new Set(t.equipo.flatMap((m, i) => (antes[i] === m.especie ? m.movimientos ?? [] : []))); t.equipo.forEach((m, i) => { if (antes[i] !== m.especie) m.movimientos = mejoresMovimientos(esp.get(m.especie), m.nivel, movs, [], { enEquipo }); }); }
      t.n_pokemon = t.equipo.length;
      return t;
    }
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
        .filter(e => (libre || e.tipos.includes(tipo)) && !usados.has(e.id) && total(e) <= tope && minNivel(e.id) <= nivel && evolucionada(e.id, nivel) === e.id)
        .sort((a, b) => total(b) - total(a) || a.numero - b.numero)[0];
      if (extra) t.equipo.push({ especie: extra.id, nivel, objeto: null, movimientos: null });
    }
    // Movimientos elegidos para todo el equipo
    t.con_movimientos = true;
    { const enEquipo = new Set(); t.equipo.forEach((m, i) => { m.movimientos = mejoresMovimientos(esp.get(m.especie), m.nivel, movs, t0.con_movimientos && antes[i] === m.especie ? t0.equipo[i]?.movimientos ?? [] : [], { enEquipo }); }); }
    t.n_pokemon = t.equipo.length;
    return t;
  });
  // v0.91: los ataques de cada Pokémon, de su categoría (con la división física/especial del hack si la tiene)
  const ajustar = !DIVISION_DE_SERIE.has(p.manifiesto?.juego_base); // v1.58
  return out.map(t => iaCuras3(ajustar && t.con_movimientos && !t.sin_uso ? ajustarCategoria(t, aux) : t, jefes, p.manifiesto?.juego_base));
}

// v1.06: en 3.ª gen la IA y los objetos de curación van en cada entrenador (aiFlags y 4 objetos). Solo jefes, salvo el
// primer combate contra el rival. En Cristal van como regla del hack (jefes_cristal), no aquí.
const CURAS3 = [['super-potion', 'super-potion'], ['hyper-potion', 'hyper-potion', 'full-heal'], ['full-restore', 'full-restore', 'max-potion', 'max-potion']];
function iaCuras3(t, jefes, juego) {
  if (!jefes || typeof jefes !== 'object' || !(jefes.ia || jefes.curas) || !t.jefe || t.ia == null || esPrimerRival(t.id, juego)) return t;
  const x = { ...t };
  if (jefes.ia) x.ia = (t.ia | 7) >>> 0; // comprobar ataques inútiles, intentar debilitar, elegir el más viable
  const c = CURAS3[Math.min(2, t.jefe.tramo ?? 0)];
  if (jefes.curas && c.length > (t.curas ?? []).length) x.curas = c;
  return x;
}

// ---------- Jefes ampliados (v0.59, decisiones del usuario del 09-12-2026)
// Jefes: líderes, rival, Alto Mando, Lance, Rojo y ejecutivos Rocket. Por tramos de la partida (en Cristal):
//  1: hasta la 3.ª medalla (Pegaso, Antón, Blanca y el rival en Ciudad Cerezo y Pueblo Azalea)
//  2: de la 4.ª a la 8.ª medalla (Morti, Aníbal, Yasmina, Fredo, Débora, rival en la Torre Quemada, el subterráneo y Calle
//     Victoria, ejecutivos Rocket)
//  3: Alto Mando, Lance, Kanto, Rojo y el rival en Kanto
// En cada tramo: número de Pokémon (2-6, o el original), potencia mínima y máxima de sus ataques y objetos.
// Los Pokémon nuevos: líderes y Alto Mando, de su tipo; rival, Rojo y ejecutivos, de tipos variados. Evolucionados según el
// nivel y sin legendarios. Todo se calcula con semilla: con la misma semilla sale lo mismo.
export const TRAMOS = ['Hasta la 3.ª medalla', 'De la 4.ª a la 8.ª medalla', 'Alto Mando, Kanto y Rojo'];
/** Tramo de un jefe (0-2) o null: Cristal por su clase; 3.ª gen por la marca del lector */
export const tramoJefe = t => (t.jefe !== undefined ? t.jefe?.tramo ?? null : tramoCristal(t));
export const tramosDe = juego => (esGen2(juego) || juego === 'hgss' ? TRAMOS : TRAMOS_KANTO);
export const TRAMOS_KANTO = ['Hasta la 3.ª medalla', 'De la 4.ª a la 8.ª medalla', 'Alto Mando y Campeón'];
export function tramoCristal(t) {
  const c = t.crudo?.clase, n = t.crudo?.n;
  if (c == null) return null;
  if ([1, 2, 3].includes(c) || (c === 9 && n <= 6)) return 0;
  if ([4, 5, 6, 7, 8, 51, 55].includes(c) || c === 9) return 1;
  if ([11, 13, 14, 15, 16, 17, 18, 19, 21, 26, 35, 42, 46, 63, 64].includes(c)) return 2;
  return null;
}
const VARIADOS = new Set([9, 42, 51, 55, 63]); // rival, ejecutivos y Rojo: Pokémon nuevos de tipos variados

export const OBJ_TIPO = { normal: 'silk-scarf', fire: 'charcoal', water: 'mystic-water', electric: 'magnet', grass: 'miracle-seed', ice: 'never-melt-ice', fighting: 'black-belt', poison: 'poison-barb', ground: 'soft-sand', flying: 'sharp-beak', psychic: 'twisted-spoon', bug: 'silver-powder', rock: 'hard-stone', ghost: 'spell-tag', dragon: 'dragon-fang', dark: 'black-glasses', steel: 'metal-coat' };
const BAYAS = ['sitrus-berry', 'lum-berry'];
const APOYO4 = ['life-orb', 'focus-sash', 'expert-belt', 'wide-lens', 'muscle-band', 'wise-glasses', 'sitrus-berry', 'lum-berry']; // v1.58
const APOYO5 = ['life-orb', 'focus-sash', 'rocky-helmet', 'expert-belt', 'air-balloon', 'wide-lens', 'sitrus-berry', 'lum-berry']; // v1.85
const APOYO = ['scope-lens', 'bright-powder', 'focus-band', 'kings-rock', 'sitrus-berry', 'lum-berry'];
// Movimientos de estado útiles, por preferencia: dormir y paralizar primero; luego mejoras según sea físico o especial
const DORMIR = ['spore', 'sleep-powder', 'hypnosis', 'lovely-kiss', 'sing'];
const ESTADO_FIS = [...DORMIR, 'glare', 'thunder-wave', 'stun-spore', 'swords-dance', 'belly-drum', 'toxic', 'agility', 'curse', 'meditate', 'sharpen', 'confuse-ray', 'reflect', 'leech-seed', 'double-team'];
// Las MO de mapa no se ponen a los jefes en «lógicos» (todos acababan con Fuerza o Vuelo); Surf y Cascada sí
const MO_MAPA = new Set(['cut', 'fly', 'strength', 'flash', 'whirlpool', 'rock-smash']);
const ESTADO_ESP = [...DORMIR, 'glare', 'thunder-wave', 'stun-spore', 'amnesia', 'growth', 'recover', 'soft-boiled', 'milk-drink', 'moonlight', 'morning-sun', 'synthesis', 'toxic', 'confuse-ray', 'light-screen', 'leech-seed', 'double-team'];
const ESTADO_FIS4 = ['dark-void', ...ESTADO_FIS, 'yawn', 'dragon-dance', 'bulk-up', 'rock-polish', 'will-o-wisp', 'stealth-rock', 'roost'], ESTADO_ESP4 = ['dark-void', ...ESTADO_ESP, 'yawn', 'nasty-plot', 'calm-mind', 'will-o-wisp', 'roost', 'slack-off', 'heal-order']; // v1.58
// Ataques con turno de carga o de recarga, o que dependen de repetirse: valen menos al elegir
const PESO = { 'hyper-beam': 0.6, 'solar-beam': 0.55, 'sky-attack': 0.5, 'skull-bash': 0.5, 'razor-wind': 0.5, dig: 0.85, fly: 0.85, thrash: 0.9, outrage: 0.9, 'petal-dance': 0.9, rollout: 0.4, 'fury-cutter': 0.4, 'ice-ball': 0.4, 'hyper-fang': 1, present: 0, magnitude: 0.7 };
const PESO4 = { ...PESO, 'giga-impact': 0.6, 'rock-wrecker': 0.6, 'roar-of-time': 0.6, 'shadow-force': 0.6, 'draco-meteor': 0.75, 'leaf-storm': 0.75, overheat: 0.75, superpower: 0.85, 'head-smash': 0.7, 'sucker-punch': 0.8, dive: 0.7, bounce: 0.7 }; // v1.58

const PESO5 = { ...PESO4, 'freeze-shock': 0.5, 'ice-burn': 0.5, 'dragon-tail': 0.7, 'circle-throw': 0.7, 'echoed-voice': 0.6, 'v-create': 0.75 };
const ESTADO_FIS5 = ['shell-smash', 'shift-gear', 'coil', ...ESTADO_FIS4, 'hone-claws'].filter(x => x !== 'double-team'), ESTADO_ESP5 = ['quiver-dance', 'shell-smash', ...ESTADO_ESP4].filter(x => x !== 'double-team'); // sin Doble Equipo: en estos juegos la IA lo repite turno tras turno

export const PERFILES = {
  normal: { nombre: 'Normal', porcentaje: 0, evolucionar: false, jefes: null }, // v0.87: como el original, pero sin repetidos
  dificil: { nombre: 'Difícil', porcentaje: 15, jefes: { movimientos: 'logicos', mt: true, ia: true, curas: true, tramos: [{ pokemon: 4, potMin: 0, potMax: 80, objetos: 'bayas' }, { pokemon: 5, potMin: 50, potMax: 0, objetos: 'competitivos' }, { pokemon: 6, potMin: 60, potMax: 0, objetos: 'competitivos' }] } },
  muy_dificil: { nombre: 'Muy difícil', porcentaje: 30, jefes: { movimientos: 'logicos', mt: true, ia: true, curas: true, tramos: [{ pokemon: 6, potMin: 0, potMax: 80, objetos: 'competitivos' }, { pokemon: 6, potMin: 60, potMax: 0, objetos: 'competitivos' }, { pokemon: 6, potMin: 70, potMax: 0, objetos: 'competitivos' }] } },
};

function azar(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const barajar = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** Movimientos que puede llevar: por nivel hasta `nivel` y, si `mt`, los de MT, MO y tutor */
function aprendibles(e, nivel, movs, mt, propios = []) {
  const a = e?.aprendizaje ?? {};
  const l = [...(a.nivel ?? []).filter(([n]) => n <= nivel).map(([, m]) => m), ...(mt ? [...(a.maquinas ?? []), ...(a.tutor ?? [])] : []), ...propios];
  return [...new Set(l)].filter(m => movs.has(m) && !evita(m, movs));
}

/** 4 movimientos para un Pokémon de jefe según el tramo */
export function movimientosJefe(e, nivel, movs, { modo = 'logicos', mt = true, potMin = 0, potMax = 0 } = {}, rnd = Math.random, propios = [], enEquipo = null) {
  const pool = aprendibles(e, nivel, movs, mt, propios);
  const pot = id => movs.get(id).potencia ?? 0;
  const danoTodos = deSuCategoria(e, pool.filter(id => pot(id) > 1), movs);
  let dano = danoTodos.filter(id => pot(id) >= potMin && (!potMax || pot(id) <= potMax));
  if (!dano.length) dano = danoTodos.filter(id => !potMax || pot(id) <= potMax);
  if (!dano.length) dano = danoTodos;
  const estado = pool.filter(id => pot(id) <= 1 && movs.get(id).categoria !== 'fisico' && movs.get(id).categoria !== 'especial');
  const stab = id => e.tipos.includes(movs.get(id).tipo);
  const valor = id => pot(id) * ((movs.get(id).precision ?? 100) / 100) * (stab(id) ? 1.5 : 1) * ((movs.g5 ? PESO5 : movs.g4 ? PESO4 : PESO)[id] ?? 1);
  const fisico = (e?.stats?.ataque ?? 0) >= (e?.stats?.at_esp ?? 0); // para elegir el de estado útil
  // Maldición solo para los que no son de tipo Fantasma (en ellos resta PS)
  // (y solo para los lentos: baja la Velocidad)
  const ESTADO_BUENO = (movs.g5 ? (fisico ? ESTADO_FIS5 : ESTADO_ESP5) : movs.g4 ? (fisico ? ESTADO_FIS4 : ESTADO_ESP4) : fisico ? ESTADO_FIS : ESTADO_ESP).filter(id => id !== 'curse' || (!e.tipos.includes('ghost') && (e?.stats?.velocidad ?? 100) < 70));
  const elegidos = [], tipos = new Set();
  if (modo === 'aleatorios') {
    const d = barajar(dano, rnd), s = barajar(estado, rnd);
    const st = d.find(stab);
    if (st) { elegidos.push(st); tipos.add(movs.get(st).tipo); }
    for (const id of d) if (elegidos.length < 3 && !elegidos.includes(id)) elegidos.push(id);
    const se = s.find(id => !enEquipo?.has(id));
    if (se && (elegidos.length < 3 || rnd() < 0.4)) { elegidos.push(se); enEquipo?.add(se); }
    for (const id of [...d, ...s]) if (elegidos.length < 4 && !elegidos.includes(id)) elegidos.push(id);
  } else {
    // Para cada hueco, entre los ataques casi tan buenos como el mejor (88 % o más) se elige al azar: así no llevan todos lo mismo
    const sinMO = dano.filter(id => !MO_MAPA.has(id));
    const d = [...(sinMO.length ? sinMO : dano)].sort((a, b) => valor(b) - valor(a));
    const escoger = lista => { if (!lista.length) return null; const top = valor(lista[0]); const c = lista.filter(id => valor(id) >= top * 0.88); return c[Math.floor(rnd() * c.length)]; };
    while (elegidos.length < 3) {
      const id = escoger(d.filter(x => !elegidos.includes(x) && !tipos.has(movs.get(x).tipo))) ?? escoger(d.filter(x => !elegidos.includes(x)));
      if (!id) break;
      elegidos.push(id); tipos.add(movs.get(id).tipo);
    }
    // un movimiento de estado solo si es de los útiles; si no, otro ataque
    const utiles = ESTADO_BUENO.filter(id => estado.includes(id));
    const s = elegirEstado(utiles, elegidos.length, rnd, enEquipo);
    if (s) { elegidos.push(s); enEquipo?.add(s); }
    for (const id of d) if (elegidos.length < 4 && !elegidos.includes(id)) elegidos.push(id);
    for (const id of estado) if (elegidos.length < 4 && !elegidos.includes(id) && !enEquipo?.has(id) && elegidos.length < 1 + d.length) { elegidos.push(id); enEquipo?.add(id); }
  }
  return elegidos.length ? elegidos.slice(0, 4) : pool.slice(0, 1);
}

/** Objetos para el equipo de un jefe */
export function objetosJefe(equipo, esp, movs, modo, ids) {
  if (modo === 'ninguno') return equipo.map(() => null);
  const hay = id => ids.has(id);
  const as = Math.max(...equipo.map(m => m.nivel));
  const iAs = equipo.findIndex(m => m.nivel === as);
  if (modo === 'bayas') return equipo.map((m, i) => (i === iAs ? (hay('lum-berry') ? 'lum-berry' : null) : hay('sitrus-berry') ? 'sitrus-berry' : null));
  const usados = new Set();
  return equipo.map((m, i) => {
    const e = esp.get(m.especie);
    let o = null;
    if (i === iAs && hay('leftovers')) o = 'leftovers';
    else if ((e?.stats?.velocidad ?? 100) < 50 && hay('quick-claw') && !usados.has('quick-claw')) o = 'quick-claw';
    else {
      // potenciador del tipo de su mejor ataque del propio tipo
      const st = (m.movimientos ?? []).map(id => movs.get(id)).filter(x => x && (x.potencia ?? 0) > 1 && e?.tipos.includes(x.tipo)).sort((a, b) => b.potencia - a.potencia)[0];
      const t = st && OBJ_TIPO[st.tipo];
      if (t && hay(t) && !usados.has(t)) o = t;
      else if (movs.g5 && e?.evoluciones?.length && hay('eviolite') && !usados.has('eviolite')) o = 'eviolite'; // v1.85: Mineral Evolutivo, a quien aún puede evolucionar
      else o = (movs.g5 ? APOYO5 : movs.g4 ? APOYO4 : APOYO).find(x => hay(x) && !usados.has(x)) ?? BAYAS.find(hay) ?? null;
    }
    if (o) usados.add(o);
    return o;
  });
}

/**
 * Refuerza un jefe (Cristal). `cfg` = { movimientos, mt, tramos: [{ pokemon, potMin, potMax, objetos }] }.
 * Devuelve una copia del entrenador o el mismo si no es jefe.
 */
/** v0.86: cambia los Pokémon repetidos del equipo (se queda el de más nivel) y devuelve elegir(nivel) para añadir más sin
 *  repetir: primero de su tipo principal (o de tipos nuevos si es variado) sin pasar de un 15 % más de fuerza que su mejor
 *  Pokémon; si no quedan, de cualquier tipo con ese tope; y, si tampoco, el más flojo de los posibles. */
function sinRepetir(t, aux, rnd, variado) {
  const { esp, evolucionada, minNivel, candidatos, total } = aux;
  const cuenta = new Map();
  for (const m of t.equipo) for (const ty of esp.get(m.especie)?.tipos ?? []) cuenta.set(ty, (cuenta.get(ty) ?? 0) + 1);
  const tipo = [...cuenta].sort((a, b) => b[1] - a[1] || (a[0] === 'normal') - (b[0] === 'normal'))[0]?.[0];
  const tope = Math.max(...t.equipo.map(m => total(esp.get(m.especie) ?? {}))) * 1.15;
  const nivelMax = Math.max(...t.equipo.map(m => m.nivel));
  const usados = new Set();
  const tiposUsados = new Set(t.equipo.flatMap(m => esp.get(m.especie)?.tipos ?? []));
  const elegir = nivel => {
    const base = candidatos.filter(e => !usados.has(e.id) && minNivel(e.id) <= nivel && evolucionada(e.id, nivel) === e.id);
    const pasos = [base.filter(e => total(e) <= tope && (variado || e.tipos.includes(tipo))), base.filter(e => total(e) <= tope), base];
    const k = pasos.findIndex(x => x.length);
    if (k < 0) return null;
    let lista = pasos[k];
    if (variado) { const otros = lista.filter(e => !e.tipos.some(x => tiposUsados.has(x))); if (otros.length) lista = otros; }
    // entre los más fuertes de los posibles, al azar (sin tope, entre los más flojos para no pasarse)
    const orden = [...lista].sort((a, b) => (k === 2 ? total(a) - total(b) : total(b) - total(a)) || a.numero - b.numero).slice(0, 6);
    const e = orden[Math.floor(rnd() * orden.length)];
    usados.add(e.id); for (const x of e.tipos) tiposUsados.add(x);
    return e.id;
  };
  const orden = t.equipo.map((m, i) => i).sort((a, b) => t.equipo[b].nivel - t.equipo[a].nivel || a - b);
  const cambiar = [];
  for (const i of orden) { const sp = t.equipo[i].especie; if (usados.has(sp)) cambiar.push(i); else usados.add(sp); }
  for (const i of cambiar) {
    const id = elegir(t.equipo[i].nivel);
    if (id) t.equipo[i] = { ...t.equipo[i], especie: id, objeto: null, movimientos: null };
  }
  return { elegir, nivelMax };
}

export function reforzarJefe(p, t0, cfg, semilla, aux) {
  const k = tramoJefe(t0);
  if (k == null || !t0.equipo?.length) return t0;
  const tr = cfg.tramos[k];
  const { esp, movs, ids } = aux;
  const rnd = azar(semilla ^ (t0.jefe !== undefined ? t0.indice * 104729 : t0.crudo.clase * 7919 + t0.crudo.n * 104729));
  const t = structuredClone(t0);
  const propios = t0.con_movimientos ? t0.equipo.map(m => m.movimientos ?? []) : [];
  // Número de Pokémon
  // v0.72: el número es un mínimo; un jefe nunca pierde Pokémon (antes el rival de 6 bajaba a 5 con «Difícil»)
  const n = tr.pokemon ? Math.max(t.equipo.length, Math.min(6, tr.pokemon)) : t.equipo.length;
  while (t.equipo.length > n) {
    const min = Math.min(...t.equipo.map(m => m.nivel));
    t.equipo.splice(t.equipo.findIndex(m => m.nivel === min), 1);
  }
  // v0.86 (petición del usuario): en los jefes no se repite ningún Pokémon. Se completa con los de su tipo sin repetir;
  // si no quedan, con otros de cualquier tipo; y los repetidos que ya traiga el equipo se cambian (salvo el de más nivel).
  {
    const variado = aux.libre || (t0.jefe !== undefined ? !!t0.jefe?.variado : VARIADOS.has(t0.crudo.clase));
    const { elegir, nivelMax } = sinRepetir(t, aux, rnd, variado);
    if (t.equipo.length < n) {
      const nivel = Math.max(2, nivelMax - 2);
      const nuevos = [];
      while (t.equipo.length + nuevos.length < n) {
        const id = elegir(nivel);
        if (!id) break; // sin especies posibles: mejor un Pokémon menos que uno repetido
        nuevos.push({ especie: id, nivel, objeto: null, movimientos: null });
      }
      // los nuevos van antes del as (el de más nivel, último)
      const iAs = t.equipo.findIndex(m => m.nivel === nivelMax);
      t.equipo.splice(iAs, 0, ...nuevos);
    }
  }
  // Movimientos
  const original = cfg.movimientos === 'originales';
  if (!original || t0.con_movimientos || t.equipo.some(m => !t0.equipo.some(o => o.especie === m.especie))) {
    t.con_movimientos = true;
    const enEquipo = new Set();
    t.equipo.forEach(m => {
      const j = t0.equipo.findIndex(o => o.especie === m.especie);
      const tenia = j >= 0 && t0.con_movimientos ? t0.equipo[j].movimientos ?? [] : [];
      m.movimientos = original && tenia.length ? tenia : movimientosJefe(esp.get(m.especie), m.nivel, movs, { modo: original ? 'logicos' : cfg.movimientos, mt: cfg.mt, potMin: tr.potMin, potMax: tr.potMax }, rnd, j >= 0 ? propios[j] ?? [] : [], enEquipo);
    });
  }
  // Objetos
  if (tr.objetos && tr.objetos !== 'original') {
    const ob = objetosJefe(t.equipo, esp, movs, tr.objetos, ids);
    if (ob.some(Boolean)) { t.con_objetos = true; t.equipo.forEach((m, i) => { m.objeto = ob[i]; }); }
    else if (tr.objetos === 'ninguno') { t.equipo.forEach(m => { m.objeto = null; }); }
  }
  t.n_pokemon = t.equipo.length;
  return t;
}

/** Huella de un texto (para la memoria de la dificultad: saber si un equipo se ha retocado a mano después) */
export const hashTexto = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; };
