import { calcularReceta, recetaVacia, necesitaFuentes, ajusteCategoria } from './receta.js';
import { alDia, soloSuyas } from './mejoras.js';
import { cargarFuentes } from './actualizar.js';
// Carga, herencia y validación de paquetes (formato v0.4)

export const SECCIONES = ['tipos', 'especies', 'movimientos', 'habilidades', 'naturalezas', 'objetos', 'maquinas', 'tutores', 'entrenadores', 'zonas', 'objetos_mapa', 'tiendas', 'regalos', 'encuentros', 'frente'];
const DB = 'dex-universal', STORE = 'paquetes', COPIAS = 'copias';

// ---------- almacenamiento de paquetes importados (IndexedDB, opcional)
function abrirDB() {
  return new Promise((ok, ko) => {
    try {
      // v2 (v0.48): almacén de copias de seguridad de los hacks
      const r = indexedDB.open(DB, 2);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'manifiesto.id' });
        if (!db.objectStoreNames.contains(COPIAS)) db.createObjectStore(COPIAS, { keyPath: 'clave' });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    } catch (e) { ko(e); }
  });
}
/** v1.45: ¿se pueden guardar datos en este navegador? (algunos modos privados no dejan) */
export async function hayAlmacen() { try { (await abrirDB()).close(); return true; } catch { return false; } }
export async function listarImportados() {
  try {
    const db = await abrirDB();
    return await new Promise((ok, ko) => {
      const r = db.transaction(STORE).objectStore(STORE).getAll();
      r.onsuccess = () => ok(r.result.map(alDia)); r.onerror = () => ko(r.error);
    });
  } catch { return []; }
}
// v1.45: si el mismo hack está abierto en otra pestaña, se le avisa para que no trabaje con datos viejos
const canal = typeof BroadcastChannel === 'function' ? new BroadcastChannel('fragua') : null;
canal?.unref?.(); // (Node, en las pruebas)
export const alCambiarEnOtraPestana = f => { if (canal) canal.onmessage = ev => f(ev.data); };
export async function guardarImportado(p) {
  alDia(p);
  const db = await abrirDB();
  await new Promise((ok, ko) => {
    const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).put(p);
    t.oncomplete = ok; t.onerror = () => ko(t.error); t.onabort = () => ko(t.error ?? new Error('Sin espacio'));
  });
  canal?.postMessage({ id: p.manifiesto.id });
}
export async function borrarImportado(id) {
  try {
    const db = await abrirDB();
    await new Promise((ok, ko) => {
      const t = db.transaction(STORE, 'readwrite'); t.objectStore(STORE).delete(id);
      t.oncomplete = ok; t.onerror = () => ko(t.error);
    });
    canal?.postMessage({ id, borrado: true });
  } catch { /* sin almacenamiento */ }
}

// ---------- copias de seguridad de un hack (v0.48): las 15 más recientes de cada hack
const MAX_COPIAS = 15;
export async function listarCopias(hackId) {
  try {
    const db = await abrirDB();
    const todas = await new Promise((ok, ko) => { const r = db.transaction(COPIAS).objectStore(COPIAS).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
    for (const c of todas) alDia(c.hijo);
    return todas.filter(c => c.hack === hackId).sort((a, b) => b.fecha - a.fecha);
  } catch { return []; }
}
export async function guardarCopia(hijo, motivo) {
  const hackId = hijo.manifiesto.id;
  const previas = await listarCopias(hackId);
  // Si la última copia ya es igual, no se repite
  if (previas[0] && JSON.stringify(previas[0].hijo) === JSON.stringify(hijo)) return previas[0];
  const fecha = Date.now();
  const c = { clave: `${hackId}|${fecha}`, hack: hackId, fecha, motivo, cambios: contarCambios(hijo), hijo: structuredClone(hijo) };
  const db = await abrirDB();
  await new Promise((ok, ko) => {
    const t = db.transaction(COPIAS, 'readwrite'), st = t.objectStore(COPIAS);
    st.put(c);
    for (const v of previas.slice(MAX_COPIAS - 1)) st.delete(v.clave);
    t.oncomplete = ok; t.onerror = () => ko(t.error);
  });
  return c;
}
export async function borrarCopias(hackId) {
  try {
    const db = await abrirDB(), previas = await listarCopias(hackId);
    await new Promise((ok, ko) => { const t = db.transaction(COPIAS, 'readwrite'); for (const v of previas) t.objectStore(COPIAS).delete(v.clave); t.oncomplete = ok; t.onerror = () => ko(t.error); });
  } catch { /* sin almacenamiento */ }
}

// ---------- herencia
function esObjeto(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function combinar(a, b) {
  const o = structuredClone(a ?? {});
  for (const [k, v] of Object.entries(b ?? {})) {
    if (esObjeto(v) && esObjeto(o[k]) && Object.keys(v).length) o[k] = combinar(o[k], v);
    else o[k] = structuredClone(v);
  }
  return o;
}
export function resolver(base, hijo) {
  // El hijo hereda del base los datos de lectura (juego base, índices internos, juego de referencia)
  const heredado = {};
  for (const k of ['comparar_con', 'juego_base', 'lectura', 'codigo_juego']) if (base.manifiesto?.[k] !== undefined) heredado[k] = base.manifiesto[k];
  const out = { manifiesto: { ...heredado, ...hijo.manifiesto }, reglas: combinar(base.reglas, soloSuyas(hijo, base.manifiesto?.juego_base).reglas) }; // v2.04
  for (const k of ['indices_juego']) if (base[k] !== undefined) out[k] = hijo[k] ?? base[k];
  const tabla = combinar(base.tabla_tipos, hijo.tabla_tipos);
  out.tabla_tipos = {};
  for (const [a, fila] of Object.entries(tabla)) {
    const f = Object.fromEntries(Object.entries(fila).filter(([, v]) => v !== 1));
    if (Object.keys(f).length) out.tabla_tipos[a] = f;
  }
  const elim = hijo.eliminar ?? {};
  for (const s of SECCIONES) {
    const borrar = new Set(elim[s] ?? []);
    const m = new Map((base[s] ?? []).filter(e => !borrar.has(e.id)).map(e => [e.id, e]));
    for (const e of hijo[s] ?? []) m.set(e.id, m.has(e.id) ? combinar(m.get(e.id), e) : e);
    out[s] = [...m.values()];
  }
  return out;
}

// ---------- carga
const cacheCrudo = new Map();
export async function obtenerCrudo(id, importados) {
  if (cacheCrudo.has(id)) return cacheCrudo.get(id);
  const imp = importados.find(p => p.manifiesto.id === id);
  let p;
  if (imp) p = imp;
  else {
    const r = await fetch(`paquetes/${encodeURIComponent(id)}.json`);
    if (!r.ok) throw new Error(`No se encuentra el paquete base "${id}"`);
    p = await r.json();
  }
  cacheCrudo.set(id, p);
  return p;
}
export function olvidarCrudo(id) { cacheCrudo.delete(id); }

export async function cargarResuelto(id, importados, cadena = []) {
  if (cadena.includes(id)) throw new Error(`Herencia circular: ${[...cadena, id].join(' → ')}`);
  const p = await obtenerCrudo(id, importados);
  const base = p.manifiesto.extiende;
  if (!base) {
    const o = { ...p };
    for (const s of SECCIONES) o[s] = o[s] ?? [];
    o.tabla_tipos = o.tabla_tipos ?? {};
    return o;
  }
  const b = await cargarResuelto(base, importados, [...cadena, id]);
  return resolver(await capaDe(b, p, importados), p);
}

// ---------- receta por capas (v0.83)
// Paquete base con la receta del hack aplicada (capa «R»); sin receta, el propio base. Se guarda en caché por base y receta.
const cacheCapa = new WeakMap();
let fuentesRecientes = null;
export async function capaDe(base, hijo, importados) {
  const r = hijo?.receta ?? {};
  if (!base) return base;
  const reglas = combinar(base.reglas, hijo?.reglas);
  // v1.36: con la división física/especial hay capa aunque la receta esté vacía (ajuste de ataques)
  const ajuste = ajusteCategoria(reglas, base);
  if (recetaVacia(r) && !ajuste) return base;
  // v0.91: el aleatorio y la dificultad ven los Pokémon, movimientos, tipos y reglas con los cambios a mano
  const mano = r.aleatorio || r.dificultad || ajuste ? { manifiesto: hijo.manifiesto, reglas: hijo.reglas ?? {}, especies: hijo.especies ?? [], movimientos: hijo.movimientos ?? [], tipos: hijo.tipos ?? [] } : null;
  const clave = JSON.stringify([r, reglas.categoria_dano ?? null, ajuste, mano && [mano.reglas, mano.especies, mano.movimientos, mano.tipos]]);
  let m = cacheCapa.get(base);
  if (!m) cacheCapa.set(base, (m = new Map()));
  if (!m.has(clave)) {
    let fuentes = null;
    if (necesitaFuentes(r)) fuentes = await (fuentesRecientes ??= cargarFuentes(id => cargarResuelto(id, importados)).catch(e => { fuentesRecientes = null; throw e; }));
    m.set(clave, calcularReceta(base, r, fuentes, reglas, mano ? R => resolver(R, mano) : null));
    if (m.size > 6) m.delete(m.keys().next().value);
  }
  return m.get(clave).R;
}
/** Qué hace cada capa de la receta (cifras), si ya se ha calculado. */
export function resumenReceta(base, hijo) {
  const r = hijo?.receta ?? {};
  if (!base) return {};
  const reglas = combinar(base.reglas, hijo?.reglas);
  const ajuste = ajusteCategoria(reglas, base);
  if (recetaVacia(r) && !ajuste) return {};
  const mano = r.aleatorio || r.dificultad || ajuste ? [hijo.reglas ?? {}, hijo.especies ?? [], hijo.movimientos ?? [], hijo.tipos ?? []] : null;
  return cacheCapa.get(base)?.get(JSON.stringify([r, reglas.categoria_dano ?? null, ajuste, mano]))?.resumen ?? {};
}

// ---------- validación
export function validar(p) {
  const errores = [], avisos = [];
  const tipos = new Set(p.tipos.map(t => t.id));
  const movs = new Set(p.movimientos.map(m => m.id));
  const esp = new Set(p.especies.map(e => e.id));
  const habs = new Set(p.habilidades.map(h => h.id));
  const stats = p.reglas?.stats ?? [];
  if (!p.reglas?.motor) errores.push('Faltan las reglas (motor) del paquete');
  for (const [a, fila] of Object.entries(p.tabla_tipos))
    for (const d of Object.keys(fila))
      if (!tipos.has(a) || !tipos.has(d)) errores.push(`Tabla de tipos: ${a} → ${d} no existe`);
  for (const m of p.movimientos) if (!tipos.has(m.tipo)) errores.push(`Movimiento ${m.id}: tipo ${m.tipo} no existe`);
  for (const e of p.especies) {
    const ks = Object.keys(e.stats ?? {});
    if (ks.length !== stats.length || !stats.every(s => ks.includes(s))) errores.push(`${e.id}: stats no coinciden con las reglas`);
    for (const t of e.tipos ?? []) if (!tipos.has(t)) errores.push(`${e.id}: tipo ${t} no existe`);
    for (const h of e.habilidades ?? []) if (!habs.has(h.id)) avisos.push(`${e.id}: habilidad ${h.id} no definida`);
    for (const ev of e.evoluciones ?? []) if (!esp.has(ev.a)) avisos.push(`${e.id}: evoluciona a ${ev.a}, que no está en el paquete`);
    const ap = e.aprendizaje ?? {};
    for (const [, mv] of ap.nivel ?? []) if (!movs.has(mv)) avisos.push(`${e.id}: movimiento ${mv} no definido`);
    for (const k of ['maquinas', 'huevo', 'tutor']) for (const mv of ap[k] ?? []) if (!movs.has(mv)) avisos.push(`${e.id}: movimiento ${mv} no definido`);
    if (e.forma_de && !esp.has(e.forma_de)) avisos.push(`${e.id}: forma de ${e.forma_de}, que no está`);
  }
  for (const mq of p.maquinas) if (!movs.has(mq.movimiento)) avisos.push(`Máquina ${mq.id}: movimiento ${mq.movimiento} no definido`);
  return { errores, avisos };
}

// ---------- índices para consulta rápida
export function indexar(p) {
  const por = s => new Map(p[s].map(e => [e.id, e]));
  const ix = {
    p, reglas: p.reglas, tabla: p.tabla_tipos,
    tipos: por('tipos'), especies: por('especies'), movimientos: por('movimientos'),
    habilidades: por('habilidades'), objetos: por('objetos'), naturalezas: por('naturalezas'),
    maquinaDe: new Map(p.maquinas.map(m => [m.movimiento, m])),
    origenEvo: new Map(), aprendices: new Map(),
  };
  for (const e of p.especies) {
    for (const ev of e.evoluciones ?? []) ix.origenEvo.set(ev.a, e.id);
    const ap = aprendizajeDe(ix, e);
    const add = (mv, metodo, nivel) => {
      if (!ix.aprendices.has(mv)) ix.aprendices.set(mv, []);
      ix.aprendices.get(mv).push({ especie: e.id, metodo, nivel });
    };
    for (const [lv, mv] of ap.nivel ?? []) add(mv, 'nivel', lv);
    for (const k of ['maquinas', 'huevo', 'tutor']) for (const mv of ap[k] ?? []) add(mv, k);
  }
  return ix;
}

export function aprendizajeDe(ix, e) {
  const ap = e.aprendizaje ?? {};
  const vacio = !['nivel', 'maquinas', 'huevo', 'tutor'].some(k => (ap[k] ?? []).length);
  if (vacio && e.forma_de && ix.especies.has(e.forma_de)) return { ...ix.especies.get(e.forma_de).aprendizaje, heredado: e.forma_de };
  return ap;
}

// ---------- edición (paquetes hijos guardados como diferencias)
export function diffObj(a, b) {
  const out = {};
  for (const [k, v] of Object.entries(b)) {
    if (!(k in (a ?? {}))) out[k] = v;
    else if (esObjeto(v) && esObjeto(a[k]) && Object.keys(v).length && Object.keys(a[k]).length) {
      const d = diffObj(a[k], v);
      if (Object.keys(d).length) out[k] = d;
    } else if (JSON.stringify(v) !== JSON.stringify(a[k])) out[k] = v;
  }
  return out;
}

/** Guarda en el paquete hijo la versión editada de una entidad, como diferencia respecto al base. */
export function fijarEntidad(hijo, base, seccion, editada) {
  const h = structuredClone(hijo);
  const lista = (h[seccion] ?? []).filter(e => e.id !== editada.id);
  const b = base[seccion].find(e => e.id === editada.id);
  if (!b) lista.push(editada);
  else {
    const d = diffObj(b, editada);
    if (Object.keys(d).length) lista.push({ id: editada.id, ...d });
  }
  h[seccion] = lista;
  if (!lista.length) delete h[seccion];
  return h;
}

export function restaurarEntidad(hijo, seccion, id) {
  const h = structuredClone(hijo);
  h[seccion] = (h[seccion] ?? []).filter(e => e.id !== id);
  if (!h[seccion].length) delete h[seccion];
  return h;
}

export function fijarCelda(hijo, base, atacante, defensor, valor) {
  const h = structuredClone(hijo);
  const vb = base.tabla_tipos[atacante]?.[defensor] ?? 1;
  h.tabla_tipos = h.tabla_tipos ?? {};
  const fila = { ...(h.tabla_tipos[atacante] ?? {}) };
  if (valor === vb) delete fila[defensor]; else fila[defensor] = valor;
  if (Object.keys(fila).length) h.tabla_tipos[atacante] = fila; else delete h.tabla_tipos[atacante];
  if (!Object.keys(h.tabla_tipos).length) delete h.tabla_tipos;
  return h;
}

export function contarCambios(hijo) {
  let n = 0;
  for (const s of SECCIONES) n += (hijo[s] ?? []).length;
  for (const f of Object.values(hijo.tabla_tipos ?? {})) n += Object.keys(f).length;
  for (const l of Object.values(hijo.eliminar ?? {})) n += l.length;
  n += Object.keys(hijo.reglas ?? {}).length;
  n += Object.values(hijo.receta ?? {}).filter(Boolean).length;
  return n;
}

export function nuevoHijo(id, nombre, baseId) {
  return { manifiesto: { id, nombre, version: '0.1.0', formato: '0.5', extiende: baseId, autor: '', notas: '' } };
}

/** Borra una entidad: si existe en el base, se anota en `eliminar`; si es nueva, desaparece del hijo. */
export function eliminarEntidad(hijo, base, seccion, id) {
  let h = restaurarEntidad(hijo, seccion, id);
  if (base[seccion].some(e => e.id === id)) {
    h.eliminar = { ...(h.eliminar ?? {}) };
    h.eliminar[seccion] = [...new Set([...(h.eliminar[seccion] ?? []), id])];
  }
  return h;
}

export function restaurarEliminado(hijo, seccion, id) {
  const h = structuredClone(hijo);
  if (!h.eliminar?.[seccion]) return h;
  h.eliminar[seccion] = h.eliminar[seccion].filter(x => x !== id);
  if (!h.eliminar[seccion].length) delete h.eliminar[seccion];
  if (!Object.keys(h.eliminar).length) delete h.eliminar;
  return h;
}

export function idLibre(base, existentes) {
  const limpio = (base || 'nuevo').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'nuevo';
  let id = limpio, n = 2;
  while (existentes.has(id)) id = `${limpio}-${n++}`;
  return id;
}
