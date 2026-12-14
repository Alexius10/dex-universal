// Aleatorio de Pokémon para hacks (decisiones del usuario, 03-12-2026):
// - Qué: salvajes, entrenadores, iniciales y regalos.
// - Cómo: cada Pokémon por otro de fuerza parecida (estadísticas base totales ±10 %; si hay menos de 3
//   candidatos se amplía a ±20 % y ±35 %). Sin legendarios ni singulares.
// - Salvajes: dentro de cada zona, la misma especie original pasa siempre a la misma nueva.
// - Entrenadores: los jefes (líderes, Alto Mando, Campeón) reciben Pokémon de su tipo principal. Los
//   entrenadores con el mismo nombre (el rival, por ejemplo) usan el mismo cambio en todos sus combates.
//   Si también cambian los iniciales, el rival lleva la línea del inicial nuevo que corresponda.
// Todo parte de los datos originales y usa una semilla: con la misma semilla sale lo mismo.
import { LEGENDARIOS, mejoresMovimientos, movsDe } from './dificultad.js';

/** Generador con semilla (mulberry32) */
export function generador(semilla) {
  let a = semilla >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const total = e => Object.values(e?.stats ?? {}).reduce((s, x) => s + x, 0);

function preparar(p) {
  const esp = new Map(p.especies.map(e => [e.id, e]));
  // v0.81: en Cristal, Unown nunca sale al azar: como inicial o regalo cuelga el juego al enseñarlo, y salvaje fuera de las Ruinas Alfa no aparece hasta descifrar letras
  const fuera = p.manifiesto?.juego_base === 'cristal' ? new Set(['unown']) : new Set();
  const pool = p.especies.filter(e => !e.forma_de && !LEGENDARIOS.has(e.numero) && total(e) > 0 && !fuera.has(e.id));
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

/** Salvajes: por zona, la misma especie a la misma nueva. Los huecos de día/noche compartidos se igualan. */
export function azarSalvajes(p, zonas, rnd) {
  const ctx = preparar(p);
  const out = zonas.map(z => {
    const mapa = new Map();
    const nueva = id => { if (!id) return id; if (!mapa.has(id)) mapa.set(id, parecida(ctx, id, rnd)); return mapa.get(id); };
    return { ...structuredClone(z), metodos: z.metodos.map(m => ({ ...structuredClone(m), ranuras: m.ranuras.map(r => ({ ...r, especie: nueva(r.especie), crudo: { forma: 0, ...(r.crudo?.ranura != null ? { ranura: r.crudo.ranura } : {}) } })) })) };
  });
  // Huecos de pesca que comparten varias zonas: todas con el valor de la primera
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
export function azarEntrenadores(p, entrenadores, rnd, { iniciales = null, libre = false } = {}) {
  const ctx = preparar(p);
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
    if (!libre && JEFE_TIPO.test(t.nombre)) {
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

/** Iniciales (tres distintos) y regalos */
export function azarRegalos(p, regalos, rnd) {
  const ctx = preparar(p);
  const usados = new Set();
  return regalos.map(x => {
    const n = parecida(ctx, x.especie, rnd, { evitar: x.inicial ? usados : new Set() });
    if (x.inicial) usados.add(n);
    return { ...structuredClone(x), especie: n };
  });
}

/** Solo el rival: sus Pokémon de la línea de cada inicial antiguo pasan a la línea del nuevo (según su nivel) */
export function rivalConIniciales(p, entrenadores, iniciales) {
  const ctx = preparar(p);
  const movs = movsDe(p);
  const lineas = [...iniciales].filter(([de, a]) => de !== a).map(([de, a]) => [linea(ctx, de), a]);
  return entrenadores.filter(t => /^Rival\b/.test(t.nombre) && t.equipo?.some(m => lineas.some(([s]) => s.has(m.especie)))).map(t0 => {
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
export function azarEncuentros(p, encuentros, rnd, { conseguible = null } = {}) {
  const ctx = preparar(p);
  const leg = p.especies.filter(e => !e.forma_de && LEGENDARIOS.has(e.numero)).map(e => e.id);
  const libres = [...leg];
  const usados = new Set();
  return (encuentros ?? []).map(x0 => {
    const x = structuredClone(x0);
    if (x.tipo === 'concurso') return x;
    if (x.legendario || LEGENDARIOS.has(ctx.esp.get(x.especie)?.numero)) {
      const c = libres.filter(id => id !== x.especie);
      const id = (c.length ? c : libres)[Math.floor(rnd() * (c.length || libres.length))];
      if (id) { libres.splice(libres.indexOf(id), 1); x.especie = id; }
      return x;
    }
    if (x.tipo === 'intercambio') {
      x.especie = parecida(ctx, x.especie, rnd, { evitar: usados });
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
