// Actualizar a la regulación actual (v0.57: movimientos).
// Para cada movimiento se toman los datos del juego más reciente en el que existe (Escarlata/Púrpura, si no Espada/Escudo,
// si no Ultrasol/Ultraluna…). Solo se cambian campos que el juego del hack puede guardar:
//  - potencia: si en los dos es un número fijo ≥ 2 (las de daño fijo o variable, como Sísmico o Patada Baja, no se tocan;
//    en 1.ª y 2.ª gen la potencia 1 marca daño especial)
//  - precisión: si en los dos es un número. v1.31: si en el juego reciente nunca falla («—») y en el hack tiene número, pasa a «—»,
//    salvo los movimientos cuyo efecto, en ese juego, sí calcula la precisión (ahí «—» se guarda como 0 y fallarían siempre en
//    3.ª gen; en 1.ª y 2.ª gen no hay forma de guardarlo)
//  - PP
//  - tipo: si el tipo existe en el juego (en Cristal no hay Hada) y no es Maldición (en 2.ª gen es de tipo ???)
//  - categoría: solo si el juego la guarda por movimiento (4.ª gen en adelante, o Cristal con la división física/especial)
//  - probabilidad del efecto: si los dos tienen efecto con probabilidad
// Los efectos en sí no se cambian.

export const FUENTES = ['escarlata-purpura', 'espada-escudo', 'ultrasol-ultraluna', 'sol-luna', 'x-y', 'negro2-blanco2'];
export const CAMPOS_MOV = {
  potencia: 'Potencia', precision: 'Precisión', pp: 'PP', tipo: 'Tipo', categoria: 'Categoría', probabilidad: 'Probabilidad de efecto',
};
const NO_TIPO = new Set(['curse']);
// v1.31: movimientos que hoy nunca fallan pero cuyo efecto calcula la precisión en ese juego (comprobado con el código de los
// combates de 3.ª gen: Remolino y Rugido, Combate, Telépata, Fijar Blanco, Profecía y Rastreo; en 1.ª y 2.ª gen, Remolino y Rugido)
const PRECISION_CALCULADA = {
  1: new Set(['whirlwind', 'roar']), 2: new Set(['whirlwind', 'roar']),
  3: new Set(['whirlwind', 'roar', 'struggle', 'mind-reader', 'lock-on', 'foresight', 'odor-sleuth']),
};
const GEN_FAMILIA = { 'rojo-azul': 1, amarillo: 1, 'oro-plata': 2, cristal: 2, frlg: 3, e: 3, rz: 3, vh: 3 };
/** v1.31: nombres de los movimientos del hack que hoy nunca fallan pero se quedan con su precisión (para explicarlo en pantalla) */
export function precisionQueSeQueda(p) {
  const gen = GEN_FAMILIA[p.manifiesto?.juego_base], c = PRECISION_CALCULADA[gen];
  return { gen, nombres: c ? (p.movimientos ?? []).filter(m => c.has(m.id) && num(m.precision)).map(m => m.nombre) : [] };
}

/** Carga las fuentes modernas (resueltas). `cargar(id)` → paquete resuelto. Devuelve lista de paquetes, del más nuevo al más viejo. */
export async function cargarFuentes(cargar) {
  const r = [];
  for (const id of FUENTES) { try { r.push(await cargar(id)); } catch { /* sin esa fuente */ } }
  if (!r.length) throw new Error('No se han podido cargar los datos de los juegos recientes.');
  return r;
}

function buscar(fuentes, seccion, id) {
  for (const f of fuentes) {
    const x = (f[seccion] ?? []).find(e => e.id === id);
    if (x) return { x, de: f.manifiesto?.nombre ?? f.manifiesto?.id };
  }
  return null;
}
const num = v => typeof v === 'number' && Number.isFinite(v);

/**
 * Cambios propuestos para los movimientos del hack.
 * p: paquete resuelto del hack; porMovimiento: true si el juego guarda la categoría por movimiento; probabilidad: false si el
 * escritor de ese juego no sabe guardar la probabilidad del efecto (Cristal y, desde v1.06, Rojo Fuego/Verde Hoja y Esmeralda).
 * Devuelve [{ id, nombre, de, cambios: [{ campo, antes, despues }] }]
 */
export function proponerMovimientos(p, fuentes, { porMovimiento, probabilidad = true }) {
  const tipos = new Set((p.tipos ?? []).map(t => t.id));
  const catTipo = new Map((p.tipos ?? []).map(t => [t.id, t.categoria]));
  const out = [];
  const calculada = PRECISION_CALCULADA[GEN_FAMILIA[p.manifiesto?.juego_base]] ?? new Set();
  for (const m of p.movimientos ?? []) {
    const f = buscar(fuentes, 'movimientos', m.id);
    if (!f) continue;
    const a = f.x, cambios = [];
    const poner = (campo, antes, despues) => { if (antes !== despues) cambios.push({ campo, antes, despues }); };
    if (num(m.potencia) && m.potencia >= 2 && num(a.potencia) && a.potencia >= 2) poner('potencia', m.potencia, a.potencia);
    if (num(m.precision) && num(a.precision)) poner('precision', m.precision, a.precision);
    else if (num(m.precision) && a.precision == null && !calculada.has(m.id)) poner('precision', m.precision, null);
    if (num(m.pp) && num(a.pp)) poner('pp', m.pp, a.pp);
    if (a.tipo && tipos.has(a.tipo) && !NO_TIPO.has(m.id)) poner('tipo', m.tipo, a.tipo);
    // categoría: sin valor propio sigue la de su tipo (Cristal con división); solo cambia si la efectiva es distinta
    if (porMovimiento && ['fisico', 'especial', 'estado'].includes(a.categoria)) {
      const tipoFinal = cambios.find(c => c.campo === 'tipo')?.despues ?? m.tipo;
      const efectiva = m.categoria ?? (num(m.potencia) && m.potencia > 0 ? catTipo.get(tipoFinal) : 'estado');
      if (efectiva !== a.categoria) poner('categoria', m.categoria ?? null, a.categoria);
    }
    const pa = m.efecto?.probabilidad, pn = a.efecto?.probabilidad;
    if (probabilidad && num(pa) && num(pn)) poner('probabilidad', pa, pn);
    if (cambios.length) out.push({ id: m.id, nombre: m.nombre, de: f.de, cambios });
  }
  return out;
}

/** El movimiento con los cambios de los campos elegidos */
export function aplicarMovimiento(m, cambios, campos) {
  const n = structuredClone(m);
  for (const c of cambios) {
    if (!campos.has(c.campo)) continue;
    if (c.campo === 'probabilidad') n.efecto = { ...n.efecto, probabilidad: c.despues };
    else n[c.campo] = c.despues;
  }
  return n;
}

// ---------- Pokémon (v0.58)
// Estadísticas base, tipos y habilidades: del juego más reciente que tiene la especie. Los tipos que el juego no tiene (Hada en 2.ª-5.ª gen)
// se quitan; si no queda ninguno, se dejan los originales.
// Movimientos por nivel («moderna + rellenar», decisión del usuario): la lista moderna con sus niveles, sin los movimientos
// que el juego no tiene; si queda más corta que la original, se añaden los de la original que falten (con su nivel) hasta
// igualarla. Los de evolución (nivel 0) pasan al nivel en que evoluciona, o a 1. Si la moderna lo tiene todo a nivel 1, se
// conservan también los de nivel mayor de la original.
// MT, MO y tutores: compatible si lo aprende (por nivel, MT o tutor) en el juego más reciente que tiene la especie y en el que
// ese movimiento se enseña con MT o tutor; si ninguno lo enseña, se deja como estaba. Las MO solo se añaden (nunca se quitan, para no bloquear la partida).
// No se tocan: experiencia que da (la fórmula moderna es otra), crecimiento, captura, huevos ni evoluciones.
export const CAMPOS_ESP = { stats: 'Estadísticas', tipos: 'Tipos', habilidades: 'Habilidades', nivel: 'Movimientos por nivel', maquinas: 'MT, MO y tutores' };
const STATS = { ps: 'PS', ataque: 'Ataque', defensa: 'Defensa', at_esp: 'At. Esp.', def_esp: 'Def. Esp.', especial: 'Especial', velocidad: 'Velocidad' };
export const nombreStat = k => STATS[k] ?? k;

function indiceFuentes(fuentes) {
  return fuentes.map(f => {
    const esp = new Map((f.especies ?? []).map(e => [e.id, e]));
    // movimientos que en ese juego se enseñan con MT o tutor a alguna especie
    const ensenable = new Set();
    for (const e of esp.values()) for (const id of [...(e.aprendizaje?.maquinas ?? []), ...(e.aprendizaje?.tutor ?? [])]) ensenable.add(id);
    return { f, esp, mov: new Set((f.movimientos ?? []).map(m => m.id)), ensenable };
  });
}
const conjunto = a => new Set([...(a?.nivel ?? []).map(x => x[1]), ...(a?.maquinas ?? []), ...(a?.tutor ?? [])]);

export function proponerEspecies(p, fuentes) {
  const idx = indiceFuentes(fuentes);
  const tipos = new Set((p.tipos ?? []).map(t => t.id));
  const movs = new Set((p.movimientos ?? []).map(m => m.id));
  const habs = new Set((p.habilidades ?? []).map(h => h.id));
  const mts = (p.maquinas ?? []).filter(m => m.movimiento);
  const esMO = new Map(mts.map(m => [m.movimiento, /^hm/.test(m.id)]));
  // v1.60: también los tutores de 3.ª y 4.ª gen (p.tutores); antes solo se miraban los de Cristal y en los demás se borraban todos
  const tutores = [...new Set((p.tutores_gb ?? p.tutores ?? []).map(t => t.movimiento ?? t).filter(Boolean))], esTutor = new Set(tutores);
  // nivel de evolución de cada especie (para los movimientos de nivel 0)
  const nivelEvo = new Map();
  for (const e of p.especies ?? []) for (const ev of e.evoluciones ?? []) if (ev.condiciones?.nivel_minimo) nivelEvo.set(ev.a, ev.condiciones.nivel_minimo);
  const out = [];
  for (const e of p.especies ?? []) {
    const f = idx.find(x => x.esp.has(e.id));
    if (!f) continue;
    const m = f.esp.get(e.id), cambios = {};
    // estadísticas
    const st = {};
    // en 1.ª gen hay un solo Especial: se toma el Ataque Especial actual
    const valorMod = k => (k === 'especial' ? m.stats?.especial ?? m.stats?.at_esp : m.stats?.[k]);
    for (const k of Object.keys(e.stats ?? {})) if (Number.isFinite(valorMod(k)) && valorMod(k) !== e.stats[k]) st[k] = [e.stats[k], valorMod(k)];
    if (Object.keys(st).length) cambios.stats = st;
    // tipos
    let t = (m.tipos ?? []).filter(x => tipos.has(x));
    if (!t.length) t = e.tipos;
    if (t.join() !== (e.tipos ?? []).join()) cambios.tipos = [e.tipos, t];
    // habilidades (3.ª gen en adelante): las actuales que existen en este juego; la oculta solo si el juego tiene ese hueco.
    // Si no queda ninguna normal (Gengar tiene ahora Cuerpo Maldito, que no existe en 3.ª gen), se dejan las originales
    if (Array.isArray(e.habilidades) && e.habilidades.length && Array.isArray(m.habilidades)) {
      const hayOculta = e.habilidades.some(h => h.oculta);
      const normales = m.habilidades.filter(h => !h.oculta && habs.has(h.id)).map(h => ({ id: h.id, oculta: false }));
      const oculta = hayOculta ? m.habilidades.filter(h => h.oculta && habs.has(h.id)).map(h => ({ id: h.id, oculta: true })) : [];
      if (normales.length) {
        const nueva = [...normales.slice(0, 2), ...(oculta.length ? oculta.slice(0, 1) : e.habilidades.filter(h => h.oculta))];
        const clave = l => l.map(h => `${h.id}${h.oculta ? '*' : ''}`).join();
        if (clave(nueva) !== clave(e.habilidades)) cambios.habilidades = [e.habilidades, nueva];
      }
    }
    // movimientos por nivel
    const orig = e.aprendizaje?.nivel ?? [];
    let nuevo = (m.aprendizaje?.nivel ?? []).filter(([, id]) => movs.has(id)).map(([l, id]) => [l > 0 ? l : nivelEvo.get(e.id) ?? 1, id]);
    nuevo = nuevo.filter((x, k) => nuevo.findIndex(y => y[1] === x[1]) === k);
    // Si la lista moderna lo pone todo a nivel 1 (pasa con los que evolucionan por piedra, como Nidoking), se conservan además
    // los movimientos de la original que se aprenden subiendo de nivel; si no, dejaría de aprender nada al subir
    if (nuevo.length && nuevo.every(x => x[0] <= 1) && orig.some(x => x[0] > 1))
      for (const x of orig) if (x[0] > 1 && !nuevo.some(y => y[1] === x[1])) nuevo.push([...x]);
    if (nuevo.length) {
      for (const x of orig) { if (nuevo.length >= orig.length) break; if (!nuevo.some(y => y[1] === x[1])) nuevo.push([...x]); }
      nuevo.sort((a, b) => a[0] - b[0]);
      if (JSON.stringify(nuevo) !== JSON.stringify(orig)) {
        const a = new Set(orig.map(x => x[1])), b = new Set(nuevo.map(x => x[1]));
        cambios.nivel = { lista: nuevo, mas: [...b].filter(x => !a.has(x)), menos: [...a].filter(x => !b.has(x)) };
      }
    }
    // MT, MO y tutores
    if (mts.length || tutores.length) {
      // Fuente: el juego más reciente que tiene la especie y en el que ese movimiento se enseña con MT o tutor (así un
      // movimiento que el último juego ya no enseña no desaparece). Si ningún juego reciente lo enseña (Golpe Cabeza,
      // Puño Dinámico…), se deja como estaba.
      const aprende = id => {
        const s = idx.find(x => x.esp.has(e.id) && x.ensenable.has(id));
        return s ? conjunto(s.esp.get(e.id).aprendizaje).has(id) : null;
      };
      const maq0 = new Set(e.aprendizaje?.maquinas ?? []), tut0 = new Set(e.aprendizaje?.tutor ?? []);
      const maq = new Set(), tut = new Set();
      for (const { movimiento: id } of mts) { const r = aprende(id); if (r === null ? maq0.has(id) : r || (esMO.get(id) && maq0.has(id))) maq.add(id); }
      for (const id of tutores) { const r = aprende(id); if (r === null ? tut0.has(id) : r) tut.add(id); }
      for (const id of maq0) if (!esMO.has(id)) maq.add(id); // lo que no es una MT de este juego se deja
      for (const id of tut0) if (!esTutor.has(id)) tut.add(id); // ni lo que no enseña ningún tutor de este juego (el ataque propio de cada forma de Rotom)
      const mas = [...maq, ...tut].filter(x => !maq0.has(x) && !tut0.has(x)), menos = [...maq0, ...tut0].filter(x => !maq.has(x) && !tut.has(x));
      if (mas.length || menos.length) cambios.maquinas = { maquinas: [...maq].sort(), tutor: [...tut].sort(), mas, menos };
    }
    if (Object.keys(cambios).length) out.push({ id: e.id, nombre: e.nombre, de: f.f.manifiesto?.nombre ?? f.f.manifiesto?.id, cambios });
  }
  return out;
}

export function aplicarEspecie(e, cambios, campos) {
  const n = structuredClone(e);
  if (campos.has('stats') && cambios.stats) for (const [k, [, v]] of Object.entries(cambios.stats)) n.stats[k] = v;
  if (campos.has('tipos') && cambios.tipos) n.tipos = [...cambios.tipos[1]];
  if (campos.has('habilidades') && cambios.habilidades) n.habilidades = structuredClone(cambios.habilidades[1]);
  if (campos.has('nivel') && cambios.nivel) n.aprendizaje = { ...n.aprendizaje, nivel: cambios.nivel.lista.map(x => [...x]) };
  if (campos.has('maquinas') && cambios.maquinas) n.aprendizaje = { ...n.aprendizaje, maquinas: [...cambios.maquinas.maquinas], ...(cambios.maquinas.tutor.length || n.aprendizaje?.tutor ? { tutor: [...cambios.maquinas.tutor] } : {}) };
  return n;
}
