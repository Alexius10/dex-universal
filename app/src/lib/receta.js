// Receta por capas (v0.83, decisión del usuario del 11-12-2026). El hack guarda una receta (hijo.receta) que se aplica
// SIEMPRE desde el juego base y en este orden fijo:
//   1 Regulación actual   2 Aleatorio   3 Evoluciones sin intercambio   4 Dificultad   5 Mejoras del juego (sus datos)
// El resultado («R») queda debajo de los cambios a mano, que son las entidades guardadas en hijo[sección] y ganan siempre.
// Cambiar una capa recalcula las de después; nada depende del orden en que el usuario usó las herramientas.
//
// receta = {
//   regulacion: { movs: { campos: [...] } | null, esp: { campos: [...], soloAnadir } | null } | null,
//   aleatorio: { salv, modoSalv ('zona'|'global'|'hueco'), todos, ent, libre (jefes sin mantener su tipo), reg, modoIni ('parecida'|'tres_fases'|'trio'|'libre'), mts (qué enseña cada MT; 'libre': cualquier movimiento), tiendas ('parecido'|'libre'), tiendasTodo (sin conservar lo básico), leg (grupos de legendarios), legFijos ('normal'), enc, movs, mo: { modo, umbral, pctStab, pctEstado, progresiva, stab1, sinFulminantes, mt }, semilla } | null,
//   evo: true (propuesta automática) | { auto, cambios: [{ de, k, a, modo, nivel, piedra }] } | undefined,
//   dificultad: { porcentaje, evolucionar, modo: 'tramos'|'sencillo'|'no', perfil, nombre, semilla, jefes } | null,
// }
// Las mejoras del juego siguen siendo reglas del hack (hijo.reglas.parches_cristal) con sus datos en la capa a mano.
import { nombreFrente, esMetro } from './rom/frente4.js';
import { esGen2 } from './rom/familia2.js';
import { proponerMovimientos, aplicarMovimiento, proponerEspecies, aplicarEspecie, CAMPOS_MOV, CAMPOS_ESP } from './actualizar.js';
import { amigosTrato5 } from './tratos5.js'; // v1.87
import { generador, azarSalvajes, azarEntrenadores, azarRegalos, rivalConIniciales, azarEncuentros, cubrirTodos, especiesAzar, asegurarMO, MO_NECESARIAS, azarHabilidades, azarObjetosSalvaje, azarFrente } from './aleatorio.js';
import { azarSueloReceta, azarTiendas } from './objetosAzar.js'; // v1.80
import { obtenibles, viaPrincipal } from './obtenibles.js';
import { azarAprendizaje, azarMT, azarTutores } from './aleatorioMovs.js';
import { aplicarDificultad, ajustarAFisicoEspecial, DIVISION_DE_SERIE } from './dificultad.js';
import { sinIntercambio } from './evoluciones.js';

/** v1.36: el ajuste de ataques va con la división física/especial salvo que se quite (reglas.ajustar_categoria = false) */
// v1.53: no en los juegos que ya traen la división de serie (de la 4.ª generación en adelante): cambiaba ataques de los entrenadores sin
// que nadie lo pidiera
export const ajusteCategoria = (reglas, base) => reglas?.categoria_dano === 'por_movimiento' && reglas?.ajustar_categoria !== false && !DIVISION_DE_SERIE.has(base?.manifiesto?.juego_base);
export const recetaVacia = r => !r || !(r.regulacion || r.aleatorio || r.evo || r.dificultad);
export const necesitaFuentes = r => !!(r?.regulacion && (r.regulacion.movs || r.regulacion.esp));

/**
 * base: juego base (resuelto); receta; fuentes: datos recientes (solo si hay regulación); reglas: las del hack resuelto
 * (para la categoría física/especial y las mejoras). Devuelve { R, resumen } con R = paquete base con la receta aplicada.
 */
export function calcularReceta(base, receta, fuentes, reglas = {}, vista = null) {
  const R = structuredClone(base);
  // v0.91: el aleatorio y la dificultad deciden con los Pokémon, movimientos y reglas del hack tal como quedan con los
  // cambios a mano (por ejemplo, la división física/especial); lo que calculan se guarda en R, que no lleva esos cambios.
  const V = () => (vista ? vista(R) : R);
  const resumen = {};
  const r = receta ?? {};
  // 1 Regulación actual
  if (r.regulacion && fuentes) {
    const { movs, esp } = r.regulacion;
    if (movs) {
      const porMovimiento = (reglas.categoria_dano ?? R.reglas?.categoria_dano ?? 'por_tipo') !== 'por_tipo';
      const campos = new Set((movs.campos ?? Object.keys(CAMPOS_MOV)).filter(k => (k !== 'categoria' || porMovimiento) && (k !== 'probabilidad' || ['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(base.manifiesto?.juego_base))));
      const prop = proponerMovimientos(R, fuentes, { porMovimiento, probabilidad: ['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(base.manifiesto?.juego_base) })
        .map(x => ({ ...x, cambios: x.cambios.filter(c => campos.has(c.campo)) })).filter(x => x.cambios.length);
      const m = new Map(prop.map(x => [x.id, x]));
      R.movimientos = R.movimientos.map(mv => (m.has(mv.id) ? aplicarMovimiento(mv, m.get(mv.id).cambios, campos) : mv));
      resumen.regulacion = { movimientos: m.size };
    }
    if (esp) {
      const campos = new Set(esp.campos ?? Object.keys(CAMPOS_ESP));
      const mapa = new Map(R.especies.map(e => [e.id, e]));
      const prop = proponerEspecies(R, fuentes).map(x => {
        if (!esp.soloAnadir || !x.cambios.maquinas) return x;
        const e = mapa.get(x.id), mq = x.cambios.maquinas;
        return { ...x, cambios: { ...x.cambios, maquinas: mq.mas.length ? { maquinas: [...new Set([...mq.maquinas, ...(e.aprendizaje?.maquinas ?? [])])].sort(), tutor: [...new Set([...mq.tutor, ...(e.aprendizaje?.tutor ?? [])])].sort(), mas: mq.mas, menos: [] } : undefined } };
      }).map(x => ({ ...x, cambios: Object.fromEntries(Object.entries(x.cambios).filter(([k, v]) => v && campos.has(k))) })).filter(x => Object.keys(x.cambios).length);
      const m = new Map(prop.map(x => [x.id, x]));
      R.especies = R.especies.map(e => (m.has(e.id) ? aplicarEspecie(e, m.get(e.id).cambios, campos) : e));
      resumen.regulacion = { ...(resumen.regulacion ?? {}), especies: m.size };
    }
  }
  // 2 Aleatorio (mismo orden y semilla que la herramienta Aleatorio de siempre)
  if (r.aleatorio) {
    const a = r.aleatorio, rnd = generador(a.semilla ?? 0), hecho = {};
    // v0.91: con v = 2 cada parte tiene su propia semilla (a.semillas[parte] o la general mezclada), para poder volver a
    // sortear solo una parte. Sin v (hacks anteriores y Hack rápido), lo de siempre: una sola secuencia para regalos,
    // salvajes y entrenadores. Combates fijos y aprendizaje ya iban aparte y salen igual en los dos modos.
    const MEZCLA = { reg: 0x1e6a, salv: 0x5a17, ent: 0xe7e5, enc: 0xe4c0, movs: 0x5eed, mts: 0x3a7c, hab: 0x4ab1, objs: 0x0b1e, tut: 0x7e70, fre: 0xf4e7, suelo: 0x5e10, tiendas: 0x71e4 };
    const sem = k => (a.semillas?.[k] ?? ((a.semilla ?? 0) ^ MEZCLA[k])) >>> 0;
    const gen = k => (a.v === 2 ? generador(sem(k)) : rnd);
    const leg = a.leg?.length ? a.leg : null; // v2.02: grupos de legendarios que pueden salir
    let v = V();
    let iniciales = null;
    if (a.reg && (R.regalos ?? []).length) {
      const nuevos = azarRegalos(v, R.regalos, gen('reg'), { modoIni: a.modoIni ?? 'parecida', leg });
      iniciales = new Map(R.regalos.map((x, i) => [x, nuevos[i]]).filter(([x]) => x.inicial).map(([x, n]) => [x.especie, n.especie]));
      R.regalos = nuevos; hecho.regalos = nuevos.length;
      if (!a.ent) R.entrenadores = R.entrenadores.map(t => rivalConIniciales(v, [t], iniciales)[0] ?? t);
    }
    if (a.salv && (R.zonas ?? []).length) { R.zonas = azarSalvajes(v, R.zonas, gen('salv'), { modo: a.modoSalv ?? 'zona', variedad: !!a.variedad, leg }); hecho.zonas = R.zonas.length; }
    if (a.ent && (R.entrenadores ?? []).length) { R.entrenadores = azarEntrenadores(v, R.entrenadores, gen('ent'), { iniciales, libre: !!a.libre, leg }); hecho.entrenadores = R.entrenadores.filter(t => !t.sin_uso).length; }
    // v0.90: combates fijos, errantes, Casino e intercambios (con su propia semilla derivada, para no cambiar lo demás)
    if (a.enc && (R.encuentros ?? []).length) {
      v = V(); const ob = obtenibles(v, { seguro: true }), ok = id => { const v = ob.get(id); return !!v && !['intercambio', 'evento', 'sin_datos'].includes(viaPrincipal(v)); };
      R.encuentros = azarEncuentros(v, R.encuentros, generador(sem('enc')), { conseguible: ok, leg, fijos: a.legFijos ?? null });
      hecho.encuentros = R.encuentros.filter(x => x.tipo !== 'concurso').length;
      { const m = new Map(amigosTrato5(V(), R.encuentros, R.entrenadores).map(t => [t.id, t])); if (m.size) R.entrenadores = R.entrenadores.map(t => m.get(t.id) ?? t); } // v1.87
    }
    // v1.35: Frente Batalla de Esmeralda
    if (a.fre && (R.frente ?? []).length) { R.frente = azarFrente(V(), R.frente, generador(sem('fre')), { libre: a.fre === 'libre', torreEquipos: base.manifiesto?.lectura?.torreEquipos ?? null, equiposFrente: base.manifiesto?.lectura?.equiposFrente ?? null, leg }); hecho.frente = R.frente.length; }
    // v0.95: «Que se puedan conseguir todos»: los que no salen por ningún sitio entran en huecos de salvaje
    if (a.salv && a.todos && (R.zonas ?? []).length) {
      v = V();
      const ob = obtenibles(v, { seguro: true }), OK = new Set(['salvaje', 'regalo', 'otro', 'evolucion', 'cria']);
      const previas = new Set(v.especies.flatMap(e => (e.evoluciones ?? []).map(x => x.a)));
      const faltan = especiesAzar(v, leg).filter(id => { const x = ob.get(id); return x && !OK.has(viaPrincipal(x)) && !previas.has(id); });
      const c = cubrirTodos(v, R.zonas, faltan, generador(sem('salv') ^ 0x7070));
      R.zonas = c.zonas; hecho.cubiertos = c.puestas.length; if (c.sinSitio.length) hecho.sinSitio = c.sinSitio;
    }
    if (a.hab) { const x = azarHabilidades(V(), generador(sem('hab')), { fijas: !!a.habFijas, cada: !!a.habCada }), xm = new Map(x.especies.map(z => [z.id, z])); R.especies = R.especies.map(e => { const y = xm.get(e.id); return y && y.habilidades !== e.habilidades ? { ...e, habilidades: y.habilidades } : e; }); hecho.habilidades = x.n; } // v1.06
    if (a.objs) { const x = azarObjetosSalvaje(V(), generador(sem('objs'))), xm = new Map(x.especies.map(z => [z.id, z])); R.especies = R.especies.map(e => { const y = xm.get(e.id); return y && y.objetos_salvaje !== e.objetos_salvaje ? { ...e, objetos_salvaje: y.objetos_salvaje } : e; }); hecho.objetos_salvaje = x.n; } // v1.06
    if (a.suelo && (R.objetos_mapa ?? []).length) { const antes = R.objetos_mapa; R.objetos_mapa = azarSueloReceta(V(), antes, generador(sem('suelo')), { libre: a.suelo === 'libre', sinRevivir: !!a.sinRevivir }); hecho.suelo = R.objetos_mapa.filter((x, i) => x !== antes[i]).length; } // v1.80
    if (a.tiendas && (R.tiendas ?? []).length) { const antes = R.tiendas; R.tiendas = azarTiendas(V(), antes, generador(sem('tiendas')), { libre: a.tiendas === 'libre', basicos: !a.tiendasTodo, sinRevivir: !!a.sinRevivir }); hecho.tiendas = R.tiendas.filter((t, i) => t !== antes[i]).length; } // v2.02
    // v0.96: qué enseña cada MT (antes del aprendizaje aleatorio, que usa la lista de MT)
    if (a.mts && (R.maquinas ?? []).length) {
      const x = azarMT(V(), generador(sem('mts')), { libre: a.mts === 'libre' });
      R.maquinas = x.maquinas;
      const m = new Map(x.especies.map(e => [e.id, e.aprendizaje.maquinas]));
      R.especies = R.especies.map(e => (m.has(e.id) ? { ...e, aprendizaje: { ...(e.aprendizaje ?? {}), maquinas: m.get(e.id) } } : e));
      hecho.mts = R.maquinas.filter(q => /^tm/.test(q.id)).length;
    }
    if (a.tut && (R.tutores ?? []).length) { // v1.12
      const x = azarTutores(V(), generador(sem('tut')));
      R.tutores = x.tutores;
      const m = new Map(x.especies.map(e => [e.id, e.aprendizaje.tutor]));
      R.especies = R.especies.map(e => (m.has(e.id) ? { ...e, aprendizaje: { ...(e.aprendizaje ?? {}), tutor: m.get(e.id) } } : e));
      hecho.tutores = R.tutores.length;
    }
    if (a.movs) {
      const mo = a.mo ?? { modo: 'estadisticas' };
      const m = new Map(azarAprendizaje(V(), mo, generador(sem('movs'))).map(e => [e.id, e]));
      // solo el aprendizaje: lo demás de la especie (con sus cambios a mano) no pasa a R
      R.especies = R.especies.map(e => (m.has(e.id) ? { ...e, aprendizaje: m.get(e.id).aprendizaje } : e)); hecho.aprendizaje = m.size;
    }
    // v0.95: que haya Pokémon para las MO necesarias a tiempo (salvo con la mejora «MO sin enseñarlas»)
    const necesarias = MO_NECESARIAS[base.manifiesto?.juego_base];
    if (a.salv && necesarias && !reglas.parches_cristal?.mo && !reglas.parches_gba?.mo && (R.zonas ?? []).length) {
      const x = asegurarMO(V(), R.zonas, R.regalos, generador(sem('salv') ^ 0x4d4f), necesarias);
      R.zonas = x.zonas; if (x.puestos.length) hecho.mo = x.puestos; if (x.sinArreglo.length) hecho.moSinArreglo = x.sinArreglo;
    }
    resumen.aleatorio = { ...hecho, semilla: a.semilla };
  }
  // 3 Evoluciones sin intercambio (antes de la dificultad, que evoluciona por nivel)
  if (r.evo) {
    const auto = r.evo === true || r.evo.auto;
    const m = new Map(auto ? sinIntercambio(R).map(e => [e.id, e]) : []);
    // Elegidas una a una en «Evoluciones fáciles»: { de, k, a, modo: 'nivel'|'piedra', nivel, piedra }
    for (const c of r.evo.cambios ?? []) {
      const e = m.get(c.de) ?? structuredClone(R.especies.find(x => x.id === c.de));
      if (!e?.evoluciones?.[c.k] || e.evoluciones[c.k].a !== c.a) continue;
      e.evoluciones[c.k] = c.modo === 'nivel' ? { a: c.a, metodo: 'subir_nivel', condiciones: { nivel_minimo: Number(c.nivel) } } : { a: c.a, metodo: 'usar_objeto', condiciones: { objeto: c.piedra } };
      m.set(c.de, e);
    }
    R.especies = R.especies.map(e => m.get(e.id) ?? e);
    resumen.evo = { especies: m.size };
  }
  // 4 Dificultad
  const d = r.dificultad;
  if (d && (R.entrenadores ?? []).length) { // v0.87: también con 0 % y sin jefes (quita los repetidos)
    const jefes = d.modo === 'tramos' ? d.jefes : d.modo === 'sencillo';
    const antes = R.entrenadores;
    R.entrenadores = aplicarDificultad(V(), antes, { porcentaje: Number(d.porcentaje) || 0, evolucionar: d.evolucionar !== false, jefes, semilla: d.semilla ?? 1, libre: !!(r.aleatorio?.ent && r.aleatorio.libre) });
    if (esGen2(base.manifiesto?.juego_base) && d.modo === 'tramos' && (d.jefes?.ia || d.jefes?.curas)) R.reglas = { ...(R.reglas ?? {}), jefes_cristal: { ia: !!d.jefes.ia, curas: !!d.jefes.curas } };
    resumen.dificultad = { entrenadores: R.entrenadores.filter((t, i) => JSON.stringify(t) !== JSON.stringify(antes[i])).length, nombre: d.nombre };
  }
  // 5 v1.36: ataques de cada Pokémon de su categoría (con la división física/especial; sin azar)
  if (ajusteCategoria(reglas, base)) {
    const a = ajustarAFisicoEspecial(V(), R.entrenadores, R.frente);
    R.entrenadores = a.entrenadores; if (a.frente) R.frente = a.frente;
    if (a.n || a.nf) resumen.ajuste = { entrenadores: a.n, frente: a.nf };
  }
  return { R, resumen };
}

const NOMBRE_SEC = { especies: 'Pokémon', movimientos: 'Movimientos', entrenadores: 'Entrenadores', zonas: 'Pokémon salvajes', regalos: 'Iniciales y regalos', encuentros: 'Combates fijos y premios', frente: 'Frente Batalla', objetos_mapa: 'Objetos del suelo', tiendas: 'Tiendas' };
/** Cambios a mano (hijo[s]) en campos que cambian al pasar de la capa «antes» a «despues». */
export function choquesConReceta(hijo, antes, despues) {
  const out = { n: 0, lista: [], campos: {}, sobran: {} };
  if (!antes || !despues || antes === despues) return out;
  for (const s of Object.keys(NOMBRE_SEC)) {
    const man = hijo[s] ?? [];
    if (!man.length) continue;
    const A = new Map((antes[s] ?? []).map(e => [e.id, e])), D = new Map((despues[s] ?? []).map(e => [e.id, e]));
    let n = 0;
    for (const e of man) {
      const a = A.get(e.id), d = D.get(e.id);
      if (!a || !d || a === d) continue;
      if (s === 'objetos_mapa' && e.objeto === 'super-repel' && a.objeto === 'repel') continue; // lo puso el Repelente infinito, no el usuario (v1.80)
      const f = Object.keys(e).filter(k => k !== 'id' && JSON.stringify(a[k]) !== JSON.stringify(d[k]));
      // Lo que a mano ya queda igual que con la nueva receta sobra: se quita sin preguntar
      const igual = f.filter(k => JSON.stringify(mezclar(d[k], e[k])) === JSON.stringify(d[k]));
      if (igual.length) (out.sobran[s] ??= {})[e.id] = igual;
      const c = f.filter(k => !igual.includes(k));
      if (c.length) { (out.campos[s] ??= {})[e.id] = c; n++; }
    }
    if (n) { out.n += n; out.lista.push(`${s === 'frente' ? nombreFrente((antes.frente ?? []).some(x => x.tipo === 'pwt') ? 'b2w2' : esMetro(antes.frente) ? 'bw' : (antes.frente ?? []).some(x => x.tipo === 'torre') ? 'rs' : null) : NOMBRE_SEC[s]}: ${n}`); }
  }
  return out;
}
const esObj = v => v && typeof v === 'object' && !Array.isArray(v);
function mezclar(a, b) {
  if (!esObj(a) || !esObj(b) || !Object.keys(b).length) return b;
  const o = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = esObj(v) && esObj(o[k]) && Object.keys(v).length ? mezclar(o[k], v) : v;
  return o;
}
/** Quita de los cambios a mano los campos de choques[cual] ('campos' = los que chocan, 'sobran' = los ya iguales). */
export function quitarChoques(hijo, choques, cual = 'campos') {
  const h = structuredClone(hijo);
  for (const [s, ids] of Object.entries(choques[cual])) {
    h[s] = (h[s] ?? []).map(e => {
      const f = ids[e.id];
      if (!f) return e;
      const x = { ...e };
      for (const k of f) delete x[k];
      return x;
    }).filter(e => Object.keys(e).length > 1);
    if (!h[s].length) delete h[s];
  }
  return h;
}
