// Aleatorio de Pokémon para hacks (decisiones del usuario, 03-12-2026):
// - Qué: salvajes, entrenadores, iniciales y regalos.
// - Cómo: cada Pokémon por otro de fuerza parecida (estadísticas base totales ±10 %; si hay menos de 3
//   candidatos se amplía a ±20 % y ±35 %). Sin legendarios ni singulares.
// - Salvajes: dentro de cada zona, la misma especie original pasa siempre a la misma nueva.
// - Entrenadores: los jefes (líderes, Alto Mando, Campeón) reciben Pokémon de su tipo principal. Los
//   entrenadores con el mismo nombre (el rival, por ejemplo) usan el mismo cambio en todos sus combates.
//   Si también cambian los iniciales, el rival lleva la línea del inicial nuevo que corresponda.
// Todo parte de los datos originales y usa una semilla: con la misma semilla sale lo mismo.
import { esGen2 } from './rom/familia2.js';
import { LEGENDARIOS, entraLeg, mejoresMovimientos, movimientosJefe, movsDe } from './dificultad.js';
import { rolEspecie } from './aleatorioMovs.js';
import { torreViable, ventana as ventanaTorre } from './rom/torre3.js';
import { frenteViable4, esMetro, TRAMOS_FRENTE } from './rom/frente4.js';

/** Generador con semilla (mulberry32) */
export function generador(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const total = e => Object.values(e?.stats ?? {}).reduce((s, x) => s + x, 0);

// leg (v2.02): grupos de legendarios que pueden salir ('men', 'may', 'sin'); sin él, ninguno
function preparar(p, leg = null) {
  const esp = new Map(p.especies.map(e => [e.id, e]));
  // v0.81: en Cristal, Unown nunca sale al azar: como inicial o regalo cuelga el juego al enseñarlo, y salvaje fuera de las Ruinas Alfa no aparece hasta descifrar letras
  const fuera = esGen2(p.manifiesto?.juego_base) || p.manifiesto?.juego_base === 'hgss' ? new Set(['unown']) /* v1.74: en HeartGold y SoulSilver tampoco sale hasta resolver un rompecabezas de las ruinas */ : new Set();
  const pool = p.especies.filter(e => !e.forma_de && entraLeg(e.numero, leg) && total(e) > 0 && !fuera.has(e.id));
  return { esp, pool };
}
/** Otra especie de fuerza parecida (y del tipo dado, si se pide y es posible) */
function parecida(ctx, id, rnd, { tipo = null, evitar = new Set() } = {}) {
  const t0 = total(ctx.esp.get(id));
  for (const margen of [0.1, 0.2, 0.35, 1]) {
    let c = ctx.pool.filter(e => e.id !== id && !evitar.has(e.id) && Math.abs(total(e) - t0) <= t0 * margen);
    if (tipo) { const ct = c.filter(e => e.tipos.includes(tipo)); if (ct.length >= 2 || (margen === 1 && ct.length)) c = ct; else if (margen < 1) continue; }
    if (c.length >= 3 || margen === 1) return c.length ? c[Math.floor(rnd() * c.length)].id : id;
  }
  return id;
}
function evolucionada(ctx, id, nivel) {
  for (let k = 0; k < 3; k++) {
    const v = (ctx.esp.get(id)?.evoluciones ?? []).find(x => x.metodo === 'subir_nivel' && x.condiciones?.nivel_minimo && Object.keys(x.condiciones).length === 1 && x.condiciones.nivel_minimo <= nivel);
    if (!v) break;
    id = v.a;
  }
  return id;
}
function linea(ctx, id) {
  const out = new Set([id]); const cola = [id];
  while (cola.length) for (const v of ctx.esp.get(cola.pop())?.evoluciones ?? []) if (!out.has(v.a)) { out.add(v.a); cola.push(v.a); }
  return out;
}

/** Salvajes. modo (v0.95, petición del usuario): 'zona' (por defecto: en cada zona, la misma especie pasa siempre a la
 *  misma nueva), 'global' (cada especie pasa a la misma nueva en todo el juego, sin repetir destino mientras se pueda) o
 *  'hueco' (cada hueco por su cuenta, sin repetir especie dentro del mismo método). Siempre con fuerza parecida.
 *  Los huecos de día/noche compartidos se igualan. */
export function azarSalvajes(p, zonas, rnd, { modo = 'zona', variedad = false, leg = null } = {}) {
  if (variedad && modo === 'zona') return igualarPesca(azarVariado(p, zonas, rnd, leg));
  const ctx = preparar(p, leg);
  const global = new Map(), destinos = new Set();
  const out = zonas.map(z => {
    const mapa = new Map();
    const nueva = id => {
      if (!id) return id;
      if (modo === 'global') { if (!global.has(id)) { const n = parecida(ctx, id, rnd, { evitar: destinos }); global.set(id, n); destinos.add(n); } return global.get(id); }
      if (!mapa.has(id)) mapa.set(id, parecida(ctx, id, rnd)); return mapa.get(id);
    };
    return { ...structuredClone(z), metodos: z.metodos.map(m => {
      const enMetodo = new Set();
      const pon = id => { if (modo !== 'hueco' || !id) return nueva(id); const n = parecida(ctx, id, rnd, { evitar: enMetodo }); enMetodo.add(n); return n; };
      return { ...structuredClone(m), ranuras: m.ranuras.map(r => ({ ...r, especie: pon(r.especie), crudo: { forma: 0, ...(r.crudo?.ranura != null ? { ranura: r.crudo.ranura } : {}) } })) };
    }) };
  });
  return igualarPesca(out);
}
/** v1.73 «Más variedad entre rutas» (petición del usuario, 25-12-2026): misma regla de fuerza parecida, pero de los candidatos solo entran en el sorteo
 *  los que menos zonas llevan ya. Se reparte de menos a más nivel (orden aproximado de la partida): primero la hierba y las cuevas; luego agua, pesca,
 *  enjambres y demás. En una misma zona no se repite mientras queden candidatos. Solo con «Por zona»: en «Igual en todo el juego» ya no se
 *  repite, y en «Cada aparición por separado» cada zona gasta tantos que no se nota. */
function azarVariado(p, zonas, rnd, leg) {
  const ctx = preparar(p, leg), usos = new Map(), out = structuredClone(zonas), mapas = out.map(() => new Map()), enZona = out.map(() => new Set());
  const suelo = m => !m.condicion && m.hueco_hora == null && !/surf|agua|cana|pesca|radar|roca|cabez|arbol|miel|enjambre/.test(m.clave);
  const media = ms => { const n = ms.flatMap(m => m.ranuras).filter(r => r.especie).map(r => ((r.nivel_min ?? r.nivel_max ?? 0) + (r.nivel_max ?? r.nivel_min ?? 0)) / 2); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : 999; };
  const elegir = (id, k) => {
    const t0 = total(ctx.esp.get(id)); let c = [];
    for (const margen of [0.1, 0.2, 0.35, 1]) { c = ctx.pool.filter(e => e.id !== id && Math.abs(total(e) - t0) <= t0 * margen); if (c.length >= 3) break; }
    const l = c.filter(e => !enZona[k].has(e.id)); if (l.length) c = l;
    if (!c.length) return id;
    const min = Math.min(...c.map(e => usos.get(e.id) ?? 0)); c = c.filter(e => (usos.get(e.id) ?? 0) === min);
    const n = c[Math.floor(rnd() * c.length)].id;
    if (!enZona[k].has(n)) { enZona[k].add(n); usos.set(n, (usos.get(n) ?? 0) + 1); }
    return n;
  };
  const orden = out.map((z, k) => { const s = z.metodos.filter(suelo); return { z, k, n: media(s.length ? s : z.metodos) }; }).sort((a, b) => a.n - b.n || a.k - b.k);
  for (const paso of [true, false]) for (const { z, k } of orden) for (const m of z.metodos) {
    if (suelo(m) !== paso) continue;
    for (const r of m.ranuras) {
      r.crudo = { forma: 0, ...(r.crudo?.ranura != null ? { ranura: r.crudo.ranura } : {}) };
      if (!r.especie) continue;
      if (!mapas[k].has(r.especie)) mapas[k].set(r.especie, elegir(r.especie, k));
      r.especie = mapas[k].get(r.especie);
    }
  }
  return out;
}
// Huecos de pesca que comparten varias zonas: todas con el valor de la primera
function igualarPesca(out) {
  const hueco = new Map();
  for (const z of out) for (const m of z.metodos) if (m.hueco_hora != null) {
    const k = `${m.hueco_hora}-${m.clave.includes('_noche_') ? 'n' : 'd'}`;
    if (hueco.has(k)) m.ranuras = structuredClone(hueco.get(k)); else hueco.set(k, m.ranuras);
  }
  return out;
}

const JEFE_TIPO = /^(Líder|Alto Mando|Campeón|Campeona)\b/;
/** Entrenadores; `iniciales`: Map especie original -> especie nueva (si también se cambian) */
// v0.93: `libre` (petición del usuario): todo al azar, también los jefes (sin mantener su tipo); sigue sin repetir y
// con fuerza parecida
export function azarEntrenadores(p, entrenadores, rnd, { iniciales = null, libre = false, leg = null } = {}) {
  const ctx = preparar(p, leg);
  const movs = movsDe(p);
  const porNombre = new Map();
  // Línea de cada inicial original -> inicial nuevo
  const lineas = iniciales ? [...iniciales].map(([de, a]) => [linea(ctx, de), a]) : [];
  return entrenadores.map(t0 => {
    const t = structuredClone(t0);
    if (!t.equipo?.length || t.sin_uso) return t;
    if (!porNombre.has(t.nombre)) porNombre.set(t.nombre, new Map());
    const mapa = porNombre.get(t.nombre);
    let tipo = null;
    // v1.04: en 3.ª gen el nombre no lleva la clase («Brock», clase «Líder»): manda la marca de jefe del lector
    if (!libre && (t.jefe !== undefined ? !!t.jefe && !t.jefe.variado : JEFE_TIPO.test(t.nombre))) {
      const cuenta = new Map();
      for (const m of t.equipo) for (const ty of ctx.esp.get(m.especie)?.tipos ?? []) cuenta.set(ty, (cuenta.get(ty) ?? 0) + 1);
      tipo = [...cuenta].sort((a, b) => b[1] - a[1] || (a[0] === 'normal') - (b[0] === 'normal'))[0]?.[0] ?? null;
    }
    // v0.86: en los equipos, ningún Pokémon repetido (también si el original repetía): cada repetición tiene su propia
    // sustitución y no puede coincidir con otro del equipo
    // v0.87: también en los entrenadores normales
    const jefe = true, enEquipo = new Set(), vistos = new Map(), estadoEquipo = new Set();
    for (const m of t.equipo) {
      const l = lineas.find(([s]) => s.has(m.especie));
      if (l) m.especie = evolucionada(ctx, l[1], m.nivel);
      else if (jefe) {
        const n = vistos.get(m.especie) ?? 0; vistos.set(m.especie, n + 1);
        const clave = n ? `${m.especie}#${n}` : m.especie;
        let nuevo = mapa.get(clave);
        if (!nuevo || enEquipo.has(nuevo)) { nuevo = parecida(ctx, m.especie, rnd, { tipo, evitar: enEquipo }); mapa.set(clave, nuevo); }
        m.especie = nuevo;
      }
      else { if (!mapa.has(m.especie)) mapa.set(m.especie, parecida(ctx, m.especie, rnd, { tipo })); m.especie = mapa.get(m.especie); }
      enEquipo.add(m.especie);
      if (t.con_movimientos) m.movimientos = mejoresMovimientos(ctx.esp.get(m.especie), m.nivel, movs, [], { enEquipo: estadoEquipo });
    }
    return t;
  });
}

/** Iniciales (tres distintos) y regalos. modoIni (v0.95, petición del usuario) para los iniciales: 'parecida' (por
 *  defecto: fuerza parecida), 'tres_fases' (Pokémon básicos que evolucionan dos veces), 'trio' (uno de Planta, uno de
 *  Fuego y uno de Agua, en el hueco del inicial de ese tipo; básicos que evolucionan dos veces si los hay) o 'libre'
 *  (cualquiera, sin legendarios). Los demás regalos, siempre por fuerza parecida. */
export function azarRegalos(p, regalos, rnd, { modoIni = 'parecida', leg = null } = {}) {
  const ctx = preparar(p, leg);
  const usados = new Set();
  const previas = new Set(p.especies.flatMap(e => (e.evoluciones ?? []).map(x => x.a)));
  const fases = id => { let n = 1, cola = [[id, 1]]; while (cola.length) { const [x, k] = cola.pop(); n = Math.max(n, k); for (const v of ctx.esp.get(x)?.evoluciones ?? []) if (ctx.esp.has(v.a) && k < 4) cola.push([v.a, k + 1]); } return n; };
  const basicos = ctx.pool.filter(e => !previas.has(e.id));
  const al = l => l[Math.floor(rnd() * l.length)];
  const deTipo = tipo => { const c = basicos.filter(e => !usados.has(e.id) && e.tipos.includes(tipo)); const t3 = c.filter(e => fases(e.id) >= 3); return (t3.length ? t3 : c); };
  const nuevoInicial = x => {
    if (modoIni === 'libre') return al(ctx.pool.filter(e => !usados.has(e.id))).id;
    if (modoIni === 'tres_fases') { const c = basicos.filter(e => !usados.has(e.id) && fases(e.id) >= 3); if (c.length) return al(c).id; }
    if (modoIni === 'trio') {
      const t = ['grass', 'fire', 'water'].find(k => ctx.esp.get(x.especie)?.tipos.includes(k));
      const c = t ? deTipo(t) : basicos.filter(e => !usados.has(e.id) && fases(e.id) >= 3);
      if (c.length) return al(c).id;
    }
    return parecida(ctx, x.especie, rnd, { evitar: usados });
  };
  const porGrupo = new Map(), distintos = x => p.manifiesto?.juego_base === 'hgss' && /^(kanto|hoenn|trigal|azulona)$/.test(x.nivel_comun ?? ''); // v1.75: allí el juego los distingue por la especie
  return regalos.map(x => {
    const g = distintos(x) ? porGrupo.get(x.nivel_comun) ?? porGrupo.set(x.nivel_comun, new Set()).get(x.nivel_comun) : new Set();
    const n = x.inicial ? nuevoInicial(x) : parecida(ctx, x.especie, rnd, { evitar: g });
    if (distintos(x)) g.add(n);
    if (x.inicial) usados.add(n);
    return { ...structuredClone(x), especie: n };
  });
}

/** Solo el rival: sus Pokémon de la línea de cada inicial antiguo pasan a la línea del nuevo (según su nivel) */
export function rivalConIniciales(p, entrenadores, iniciales) {
  const ctx = preparar(p);
  const movs = movsDe(p);
  const lineas = [...iniciales].filter(([de, a]) => de !== a).map(([de, a]) => [linea(ctx, de), a]);
  return entrenadores.filter(t => (/^Rival\b/.test(t.nombre) || /^(Rival|Campeón)$/.test(t.clase ?? '') || t.jefe?.rival || t.aliado) && t.equipo?.some(m => lineas.some(([s]) => s.has(m.especie)))).map(t0 => {
    const t = structuredClone(t0);
    for (const m of t.equipo) {
      const l = lineas.find(([s]) => s.has(m.especie));
      if (!l) continue;
      m.especie = evolucionada(ctx, l[1], m.nivel);
      if (t.con_movimientos) m.movimientos = mejoresMovimientos(ctx.esp.get(m.especie), m.nivel, movs);
    }
    return t;
  });
}

/** v0.90: combates fijos, errantes, premios del Casino e intercambios con personajes (el Concurso no). Decisión del usuario:
 *  los legendarios se cambian entre ellos (sin repetir); el resto, por uno de fuerza parecida. En los intercambios, lo que
 *  piden sale de los Pokémon que se pueden conseguir (conseguible(id)), para que el intercambio sea posible. */
// v2.02: grupos = los legendarios que pueden salir (en los sitios de legendario, los de esos grupos; sin grupos, cualquiera); fijos = 'normal': en los
// sitios de legendario, un Pokémon que no lo sea
export function azarEncuentros(p, encuentros, rnd, { conseguible = null, leg: grupos = null, fijos = null } = {}) {
  const ctx = preparar(p, grupos), sinLeg = fijos === 'normal' ? preparar(p) : null;
  const leg = p.especies.filter(e => !e.forma_de && LEGENDARIOS.has(e.numero) && (!grupos?.length || entraLeg(e.numero, grupos))).map(e => e.id);
  const libres = [...leg];
  const usados = new Set();
  return (encuentros ?? []).map(x0 => {
    const x = structuredClone(x0);
    if (x.tipo === 'concurso') return x;
    if (x.legendario || LEGENDARIOS.has(ctx.esp.get(x.especie)?.numero)) {
      if (sinLeg) { x.especie = parecida(sinLeg, x.especie, rnd, { evitar: usados }); usados.add(x.especie); return x; }
      if (!libres.length && grupos?.length) libres.push(...leg); // con pocos grupos puede haber más sitios que legendarios: se repiten
      const c = libres.filter(id => id !== x.especie);
      const id = (c.length ? c : libres)[Math.floor(rnd() * (c.length || libres.length))];
      if (id) { libres.splice(libres.indexOf(id), 1); x.especie = id; if (grupos?.length) usados.add(id); }
      return x;
    }
    if (x.tipo === 'intercambio') {
      x.especie = parecida(ctx, x.especie, rnd, { evitar: usados });
      if (!x.pide) { usados.add(x.especie); return x; } // v1.76: Yasmina acepta cualquiera
      const ctxP = conseguible ? { ...ctx, pool: ctx.pool.filter(e => conseguible(e.id)) } : ctx;
      x.pide = parecida(ctxP, x.pide, rnd, { evitar: new Set([x.especie]) });
      if (x.pide === x.especie) x.pide = x0.pide;
      usados.add(x.especie);
      return x;
    }
    x.especie = parecida(ctx, x.especie, rnd, { evitar: usados });
    usados.add(x.especie);
    return x;
  });
}

/** v0.95: «Que se puedan conseguir todos». faltan: especies (forma base de su línea) que no se pueden conseguir. Cada una
 *  ocupa un hueco de salvaje cuya especie salga en al menos otro hueco del juego, eligiendo la de fuerza más parecida.
 *  No toca los huecos de pesca compartidos. Devuelve { zonas, puestas, sinSitio }. */
export function cubrirTodos(p, zonas, faltan, rnd) {
  const ctx = preparar(p);
  const out = structuredClone(zonas);
  const cuenta = new Map();
  const huecos = [];
  for (const z of out) for (const m of z.metodos) { if (m.hueco_hora != null || m.condicion) continue; for (const r of m.ranuras) if (r.especie) { cuenta.set(r.especie, (cuenta.get(r.especie) ?? 0) + 1); huecos.push({ m, r }); } }
  for (const z of out) for (const m of z.metodos) if (m.hueco_hora != null || (m.condicion && m.condicion !== 'gba' && m.condicion !== 'claro')) for (const r of m.ranuras) if (r.especie) cuenta.set(r.especie, (cuenta.get(r.especie) ?? 0) + 1);
  const puestas = [], sinSitio = [];
  for (const id of barajarA(faltan, rnd)) {
    const t = total(ctx.esp.get(id));
    let mejor = null, dif = Infinity;
    for (const h of huecos) {
      if ((cuenta.get(h.r.especie) ?? 0) < 2 || h.m.ranuras.some(r => r.especie === id)) continue;
      const d = Math.abs(total(ctx.esp.get(h.r.especie)) - t);
      if (d < dif) { dif = d; mejor = h; }
    }
    if (!mejor) { sinSitio.push(id); continue; }
    cuenta.set(mejor.r.especie, cuenta.get(mejor.r.especie) - 1);
    mejor.r.especie = id; cuenta.set(id, 1);
    huecos.splice(huecos.indexOf(mejor), 1);
    puestas.push(id);
  }
  return { zonas: out, puestas, sinSitio };
}
const barajarA = (a, rnd) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Especies del grupo de azar (sin legendarios ni, en Cristal, Unown) */
export const especiesAzar = (p, leg = null) => preparar(p, leg).pool.map(e => e.id);

/** v0.95 (decisión del usuario: arreglo automático). MO necesarias para avanzar en Cristal y nivel aproximado al que hacen
 *  falta (el de los salvajes que hay a esa altura del juego). Si no hay ningún Pokémon que la aprenda entre los salvajes
 *  de hasta ese nivel ni entre los regalos, se cambia un hueco de salvaje de ese nivel por uno de fuerza parecida que sí
 *  la aprenda (si su especie sale en otro hueco del juego, para no dejarla imposible). Fuerza no es MO en Cristal: es la
 *  MO04 y hace falta para la Ruta de Hielo. Vuelo y Destello no hacen falta para avanzar. */
export const MO_NECESARIAS = {
  cristal: [['cut', 'Corte', 12], ['surf', 'Surf', 19], ['strength', 'Fuerza', 23], ['whirlpool', 'Torbellino', 26], ['waterfall', 'Cascada', 32]],
  // v1.30: también Rojo Fuego / Verde Hoja y Esmeralda (niveles aproximados de las zonas a las que se llega antes de necesitarla)
  frlg: [['cut', 'Corte', 15], ['surf', 'Surf', 30], ['strength', 'Fuerza', 38]],
  e: [['cut', 'Corte', 15], ['rock-smash', 'Golpe Roca', 20], ['strength', 'Fuerza', 25], ['surf', 'Surf', 30], ['dive', 'Buceo', 38], ['waterfall', 'Cascada', 40]],
  // v1.58: Platino. Golpe Roca (Senda Desolada), Corte (gimnasio de Ciudad Vetusta), Surf (hacia Ciudad Canal), Treparrocas (Lago Agudeza y Monte
  // Corona), Fuerza y Cascada (Calle Victoria). Vuelo y Despejar no hacen falta
  pt: [['rock-smash', 'Golpe Roca', 8], ['cut', 'Corte', 16], ['surf', 'Surf', 30], ['rock-climb', 'Treparrocas', 35], ['strength', 'Fuerza', 40], ['waterfall', 'Cascada', 41]],
  // v1.74: las de Cristal; niveles aproximados
  hgss: [['cut', 'Corte', 12], ['surf', 'Surf', 19], ['strength', 'Fuerza', 23], ['whirlpool', 'Torbellino', 26], ['waterfall', 'Cascada', 32]],
  bw: [['cut', 'Corte', 10]], // v1.85: el Solar de los Sueños, tras la 1.ª medalla; las demás no hacen falta para llegar a la Liga
  // v1.96: Corte (Ciudad Hormigón), Fuerza (Cloacas de Ciudad Porcelana), Surf (Ruta 6) y Cascada (Calle Victoria); las guías no coinciden en cuáles son imprescindibles, así que van las cuatro
  b2w2: [['cut', 'Corte', 16], ['strength', 'Fuerza', 22], ['surf', 'Surf', 30], ['waterfall', 'Cascada', 48]],
  dp: [['rock-smash', 'Golpe Roca', 8], ['cut', 'Corte', 16], ['surf', 'Surf', 30], ['rock-climb', 'Treparrocas', 35], ['strength', 'Fuerza', 40], ['waterfall', 'Cascada', 41]], // v1.65: las mismas; niveles aproximados
}; // nivel máximo de los salvajes de las zonas a las que se llega antes de necesitarla (aproximado)
export function asegurarMO(p, zonas, regalos, rnd, necesarias) {
  const ctx = preparar(p);
  const out = structuredClone(zonas);
  const aprende = (id, mo) => { const a = ctx.esp.get(id)?.aprendizaje ?? {}; return (a.maquinas ?? []).includes(mo) || (a.tutor ?? []).includes(mo); };
  const cuenta = new Map();
  for (const z of out) for (const m of z.metodos) for (const r of m.ranuras) if (r.especie) cuenta.set(r.especie, (cuenta.get(r.especie) ?? 0) + 1);
  const puestos = [], sinArreglo = [];
  for (const [mo, nombre, nivel] of necesarias) {
    const hay = out.some(z => z.metodos.some(m => !m.condicion && m.ranuras.some(r => r.especie && (r.nivel_max ?? r.nivel_min ?? 99) <= nivel && aprende(r.especie, mo))))
      || (regalos ?? []).some(g => !(p.manifiesto?.juego_base === 'hgss' && /^(kanto|hoenn|azulona|fosiles)$/.test(g.nivel_comun ?? '')) /* esos llegan en Kanto */ && (g.nivel ?? 99) <= nivel && aprende(g.especie, mo));
    if (hay) continue;
    const huecos = [];
    for (const z of out) for (const m of z.metodos) { if (m.hueco_hora != null || m.condicion) continue; for (const r of m.ranuras) if (r.especie && (r.nivel_max ?? 99) <= nivel && (cuenta.get(r.especie) ?? 0) >= 2) huecos.push({ z, r }); }
    const c = ctx.pool.filter(e => aprende(e.id, mo));
    if (!huecos.length || !c.length) { sinArreglo.push(nombre); continue; }
    // el hueco de más nivel posible (más cerca de cuando hace falta), al azar entre los de ese nivel
    const top = Math.max(...huecos.map(h => h.r.nivel_max ?? 0));
    const h = (l => l[Math.floor(rnd() * l.length)])(huecos.filter(x => (x.r.nivel_max ?? 0) === top));
    const t0 = total(ctx.esp.get(h.r.especie));
    const n = [...c].sort((a, b) => Math.abs(total(a) - t0) - Math.abs(total(b) - t0)).slice(0, 4)[Math.floor(rnd() * Math.min(4, c.length))];
    cuenta.set(h.r.especie, cuenta.get(h.r.especie) - 1); cuenta.set(n.id, (cuenta.get(n.id) ?? 0) + 1);
    h.r.especie = n.id;
    puestos.push({ mo: nombre, especie: n.id, zona: h.z.nombre });
  }
  return { zonas: out, puestos, sinArreglo };
}

// v1.06: habilidades al azar (3.ª gen en adelante). Cada familia evolutiva recibe las mismas habilidades, para que un
// Pokémon no cambie de habilidad al evolucionar.
// v1.06b (decisión del usuario): todo al azar por defecto, también Superguarda y Pereza (para bien y para mal). Con
// `fijas`, los que tienen Superguarda (Shedinja) o Pereza (Slaking) la conservan y esas dos no se reparten a otros.
const FIJAS = new Set(['wonder-guard', 'truant']);
// v1.80 (petición del usuario): con cada = true, cada Pokémon tiene las suyas y cambian al evolucionar, como en los juegos al azar de los
// streamers; ninguna es igual a las de su preevolución o su evolución
export function azarHabilidades(p, rnd, { fijas = false, cada = false } = {}) {
  const habs = (p.habilidades ?? []).map(h => h.id).filter(id => id && id !== 'none' && !(fijas && FIJAS.has(id)));
  if (!habs.length) return { especies: p.especies, n: 0 };
  // Raíz de cada familia: el que no es evolución de nadie
  const padre = new Map();
  for (const e of p.especies) for (const v of e.evoluciones ?? []) if (v.a && !padre.has(v.a)) padre.set(v.a, e.id);
  const raiz = id => { let x = id, n = 0; while (padre.has(x) && n++ < 5) x = padre.get(x); return x; };
  const porFamilia = new Map();
  const elegir = () => habs[Math.floor(rnd() * habs.length)];
  let n = 0;
  const especies = p.especies.map(e => {
    if (!e.habilidades?.length || e.forma_de) return e;
    const r = cada ? e.id : raiz(e.id);
    if (!porFamilia.has(r)) { const cerca = cada ? new Set([padre.get(e.id), ...(e.evoluciones ?? []).map(v => v.a)].flatMap(x => porFamilia.get(x) ?? [])) : null, toma = () => { let x = elegir(); for (let k = 0; k < 20 && cerca?.has(x); k++) x = elegir(); return x; }; const a = toma(); let b = toma(); for (let k = 0; k < 5 && b === a; k++) b = toma(); porFamilia.set(r, [a, b]); }
    const [a, b] = porFamilia.get(r);
    const normales = e.habilidades.filter(h => !h.oculta);
    if (fijas && normales.some(h => FIJAS.has(h.id))) return e;
    const nuevas = normales.length >= 2 ? [{ id: a, oculta: false }, { id: b, oculta: false }] : [{ id: a, oculta: false }];
    n++;
    return { ...e, habilidades: [...nuevas, ...e.habilidades.filter(h => h.oculta)] };
  });
  return { especies, n };
}

// v1.06: objetos que llevan los Pokémon salvajes (3.ª gen). Lleva objeto quien ya lo llevaba (común y/o raro) y se elige
// otro al azar entre los del bolsillo de objetos y las bayas (sin cartas, que no sirven de nada).
export function azarObjetosSalvaje(p, rnd) {
  const pool = (p.objetos ?? []).filter(o => (o.bolsillo === 'objetos' || o.bolsillo === 'bayas') && !/-mail$/.test(o.id) && o.precio !== undefined).map(o => o.id);
  if (!pool.length) return { especies: p.especies, n: 0 };
  const elegir = () => pool[Math.floor(rnd() * pool.length)];
  let n = 0;
  const especies = p.especies.map(e => {
    const os = e.objetos_salvaje;
    if (!os || (!os.comun && !os.raro)) return e;
    n++;
    // Mismo objeto en los dos huecos = lo lleva siempre: se mantiene así
    if (os.comun && os.comun === os.raro) { const x = elegir(); return { ...e, objetos_salvaje: { comun: x, raro: x } }; }
    return { ...e, objetos_salvaje: { comun: os.comun ? elegir() : null, raro: os.raro ? elegir() : null } };
  });
  return { especies, n };
}

// v1.35: Frente Batalla de Esmeralda (rivales, alquiler y Ases). Cada Pokémon por otro de fuerza parecida (en `libre`,
// cualquiera sin legendarios); en cada equipo de As, sin repetir. Movimientos: los mejores que puede aprender (nivel 100,
// MT y tutores incluidos). Naturaleza y reparto de esfuerzo según sea físico o especial; el objeto se conserva.
const NAT_ROL = { fisico: ['adamant', 'jolly'], especial: ['modest', 'timid'], mixto: ['hardy', 'naive', 'hasty'] };
const EV_ROL = { fisico: 2 | 8, especial: 16 | 8 }; // bits: PS 1, Ataque 2, Defensa 4, Velocidad 8, At. Esp. 16, Def. Esp. 32
export function azarFrente(p, frente, rnd, { libre = false, torreEquipos = null, equiposFrente = null, leg = null } = {}) {
  const ctx = preparar(p, leg), movs = movsDe(p);
  const porEquipo = new Map();
  const nuevoMon = (x, evitar) => {
    let n;
    if (libre) { const c = ctx.pool.filter(e => !evitar.has(e.id)); n = c.length ? c[Math.floor(rnd() * c.length)].id : x.especie; }
    else n = parecida(ctx, x.especie, rnd, { evitar });
    x.especie = n;
    const e = ctx.esp.get(n);
    // v1.40: la lista de nivel 50 de la Torre Batalla (Rubí/Zafiro) con movimientos de nivel 50
    const m = movimientosJefe(e, x.tipo === 'torre' && x.id.startsWith('bt50-') ? 50 : 100, movs, { modo: 'logicos', mt: true }, rnd, [], new Set());
    x.movimientos = [...m, null, null, null, null].slice(0, 4);
    const rol = rolEspecie(e, 15), nat = NAT_ROL[rol];
    x.naturaleza = nat[Math.floor(rnd() * nat.length)];
    if (x.evs || (x.evs === 0 && x.tipo === 'frente')) x.evs = EV_ROL[rol] ?? (2 | 16 | 8); // v2.00: los del Rascacielos Negro van sin esfuerzo y siguen así
  };
  const metro = esMetro(frente);
  const out = frente.map(x0 => {
    const x = structuredClone(x0);
    // v1.62: en Platino, sin repetir Pokémon dentro de cada tramo de la lista (como en el original): la Fábrica saca 6 de un tramo
    const tramo = equiposFrente && x.tipo === 'frente' ? TRAMOS_FRENTE[metro ? 5 : 4].findIndex(t => Number(x.id.slice(3)) <= t) : -1;
    const grupo = metro && /^as-[23]-/.test(x.id) ? `as-m-${x.id.split('-')[2]}` /* v1.94: los dos Jefes luchan juntos */ : x.tipo === 'as' ? x.id.split('-').slice(0, 3).join('-') : x.tipo === 'pwt' ? `pw-${x.id.split('-')[1]}-${x.grupo}-${x.lugar}` : x.tipo === 'prestado' ? `${x.lugar}-${Math.floor(Number(x.id.slice(3)) / 175)}` : x.tipo === 'rasca' ? `ra-${Math.floor((Number(x.id.slice(3)) - 1) / 20)}` /* v2.00 */ : tramo >= 0 ? `tramo-${tramo}` : x.id;
    if (!porEquipo.has(grupo)) porEquipo.set(grupo, { esp: new Set(), estado: new Set() });
    const eq = porEquipo.get(grupo);
    let n;
    if (x.tipo === 'sala') { // v1.62: en la Sala Batalla eliges el tipo del rival: cada uno cambia por otro que comparta un tipo con él
      const ts = ctx.esp.get(x.especie)?.tipos ?? [], t = ts[Math.floor(rnd() * ts.length)] ?? null;
      if (libre) { const c = ctx.pool.filter(e => !t || e.tipos.includes(t)); n = c.length ? c[Math.floor(rnd() * c.length)].id : x.especie; }
      else n = parecida(ctx, x.especie, rnd, { tipo: t });
    } else if (x.tema && ctx.pool.filter(e => e.tipos.includes(x.tema) && !eq.esp.has(e.id)).length > 2) { // v2.00: los especialistas del PWT siguen con su tipo
      if (libre) { const c = ctx.pool.filter(e => e.tipos.includes(x.tema) && !eq.esp.has(e.id)); n = c[Math.floor(rnd() * c.length)].id; }
      else n = parecida(ctx, x.especie, rnd, { tipo: x.tema, evitar: eq.esp });
    } else if (libre) { const c = ctx.pool.filter(e => !eq.esp.has(e.id)); n = c.length ? c[Math.floor(rnd() * c.length)].id : x.especie; }
    else n = parecida(ctx, x.especie, rnd, { evitar: eq.esp });
    eq.esp.add(n); x.especie = n;
    const e = ctx.esp.get(n);
    const m = movimientosJefe(e, 100, movs, { modo: 'logicos', mt: true }, rnd, [], tramo >= 0 || x.tipo === 'prestado' || x.tipo === 'rasca' ? new Set() : eq.estado);
    x.movimientos = [...m, null, null, null, null].slice(0, 4);
    const rol = rolEspecie(e, 15), nat = NAT_ROL[rol];
    x.naturaleza = nat[Math.floor(rnd() * nat.length)];
    if (x.evs || (x.evs === 0 && x.tipo === 'frente')) x.evs = EV_ROL[rol] ?? (2 | 16 | 8); // v2.00: los del Rascacielos Negro van sin esfuerzo y siguen así
    return x;
  });
  // v1.40: Torre Batalla. Cada entrenador tiene que poder formar un equipo de 3 sin especie ni objeto repetidos dentro
  // de su ventana de la lista (si no, el juego se cuelga buscando). Si el azar repite especies y lo impide, los
  // repetidos de esa ventana se cambian por otros que no estén en ella.
  if (torreEquipos) for (let vuelta = 0; vuelta < 30; vuelta++) {
    const malos = torreViable(out, torreEquipos);
    if (!malos.length) break;
    const { nivel, entrenador } = malos[0], [a, b] = ventanaTorre(entrenador);
    const vent = out.filter(x => x.tipo === 'torre' && x.id.startsWith(`bt${nivel}-`)).sort((u, v) => Number(u.id.split('-')[1]) - Number(v.id.split('-')[1])).slice(a, b);
    const vistos = new Set();
    for (const x of vent) { if (vistos.has(x.especie)) nuevoMon(x, new Set(vent.map(y => y.especie))); vistos.add(x.especie); }
  }
  // v1.62: Platino. Lo que dejaría al juego buscando sin fin se arregla cambiando otra vez los que se repiten (o, en la
  // Sala Batalla, poniendo Pokémon del tipo que falta)
  if (equiposFrente) for (let vuelta = 0; vuelta < 2000; vuelta++) {
    const malos = frenteViable4(out, equiposFrente, x => ctx.esp.get(x.especie)?.tipos);
    if (!malos.length) break;
    const m = malos[0], g = new Set(m.ids), l = out.filter(x => g.has(x.id));
    if (m.que === 'sala') {
      const de = x => ctx.esp.get(x.especie)?.tipos ?? [], n = new Map(); for (const x of l) for (const t of de(x)) n.set(t, (n.get(t) ?? 0) + 1);
      const c = l.filter(x => de(x).every(t => n.get(t) > 8)); // de los tipos que sobran
      const x = c.length ? c[Math.floor(rnd() * c.length)] : l[Math.floor(rnd() * l.length)];
      const q = ctx.pool.filter(e => e.tipos.includes(m.tipo)), ya = new Set(l.map(y => y.especie)), nuevos = q.some(e => !ya.has(e.id)), fuera = new Set(ctx.pool.filter(e => !e.tipos.includes(m.tipo) || (nuevos && ya.has(e.id))).map(e => e.id)); // v1.83: que no repita uno que ya está
      if (!q.length) break; // ningún Pokémon tiene ya ese tipo
      nuevoMon(x, fuera);
    } else {
      const nE = new Map(); for (const x of l) nE.set(x.especie, (nE.get(x.especie) ?? 0) + 1);
      const rep = l.filter(x => nE.get(x.especie) > 1), x = (rep.length ? rep : l)[Math.floor(rnd() * (rep.length || l.length))];
      nuevoMon(x, new Set(l.map(y => y.especie)));
    }
  }
  return out;
}
