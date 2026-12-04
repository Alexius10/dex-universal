// Utilidades de presentación (no son datos de juego)

const COLORES = {
  normal: '#9a9a7a', fire: '#e8622c', water: '#4a86e0', grass: '#5fa83c', electric: '#e3b81b',
  ice: '#6cc6cf', fighting: '#b8342c', poison: '#9a46a0', ground: '#c9a24f', flying: '#8f94e0',
  psychic: '#e9527d', bug: '#97a82a', rock: '#a8913f', ghost: '#6a5594', dragon: '#6a3ff0',
  dark: '#5c4a40', steel: '#8c94a6', fairy: '#e08ac2', unknown: '#6b8f86',
};
export const colorTipo = id => COLORES[id] ?? '#7d7d7d';
// Texto legible sobre el color del tipo (v0.45): blanco solo donde llega a contraste 4,5:1; si no, casi negro
const CLAROS = new Set(['fighting', 'poison', 'ghost', 'dragon', 'dark']);
export const textoTipo = id => (CLAROS.has(id) || !(id in COLORES) ? '#fff' : '#1b1316');

export const STAT_NOMBRE = {
  ps: 'PS', ataque: 'Ataque', defensa: 'Defensa', at_esp: 'At. Esp.', def_esp: 'Def. Esp.',
  especial: 'Especial', velocidad: 'Velocidad',
};
export const CRECIMIENTO = {
  lento: 'Lento', medio: 'Medio', rapido: 'Rápido', parabolico: 'Parabólico', erratico: 'Errático', fluctuante: 'Fluctuante',
};
export const CATEGORIA = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' };
export const EFECTO = {
  quemar: 'Quemar', paralizar: 'Paralizar', dormir: 'Dormir', congelar: 'Congelar',
  envenenar: 'Envenenar', confundir: 'Confundir', amedrentar: 'Amedrentar', efecto_secundario: 'Efecto secundario',
  bajar_ataque: 'Bajar Ataque', bajar_defensa: 'Bajar Defensa', bajar_def_esp: 'Bajar Def. Esp.', bajar_velocidad: 'Bajar Velocidad', bajar_precision: 'Bajar precisión',
  subir_ataque: 'Subir su Ataque', subir_defensa: 'Subir su Defensa', subir_todas: 'Subir todas sus estadísticas', robar_objeto: 'Robar el objeto', quemar_congelar_paralizar: 'Quemar, congelar o paralizar',
};

export function nombreDe(mapa, id) { return mapa.get(id)?.nombre ?? id; }

// Categoría efectiva: por movimiento o deducida del tipo (Gen 1-3)
export function categoriaMov(ix, m) {
  if (m.categoria) return m.categoria;
  return ix.tipos.get(m.tipo)?.categoria ?? null;
}

// Multiplicador defensivo de un atacante contra una lista de tipos
export function multiplicador(tabla, atacante, defensores) {
  return defensores.reduce((x, d) => x * (tabla[atacante]?.[d] ?? 1), 1);
}
export function perfilDefensivo(ix, defensores) {
  const grupos = new Map();
  for (const t of ix.p.tipos) {
    const m = multiplicador(ix.tabla, t.id, defensores);
    if (m === 1) continue;
    if (!grupos.has(m)) grupos.set(m, []);
    grupos.get(m).push(t.id);
  }
  return [...grupos.entries()].sort((a, b) => b[0] - a[0]);
}
export function fmtMult(m) {
  const s = { 0.25: '¼', 0.5: '½', 0.125: '⅛' }[m];
  return '×' + (s ?? String(+m.toFixed(3)));
}

// Texto legible de una evolución
export function textoEvolucion(ix, ev) {
  const c = ev.condiciones ?? {};
  const partes = [];
  const base = { subir_nivel: 'Subir de nivel', intercambio: 'Intercambio', usar_objeto: 'Usar objeto', muda: 'Muda', otro: 'Especial' }[ev.metodo] ?? ev.metodo;
  if (ev.metodo === 'subir_nivel' && c.nivel_minimo != null) partes.push(`Nivel ${c.nivel_minimo}`);
  else if (ev.metodo === 'usar_objeto' && c.objeto) partes.push(nombreDe(ix.objetos, c.objeto));
  else partes.push(base);
  if (ev.metodo === 'subir_nivel' && c.nivel_minimo == null && Object.keys(c).length) partes[0] = 'Subir de nivel';
  if (c.objeto && ev.metodo !== 'usar_objeto') partes.push(`con ${nombreDe(ix.objetos, c.objeto)}`);
  if (c.objeto_equipado) partes.push(`equipado con ${nombreDe(ix.objetos, c.objeto_equipado)}`);
  if (c.amistad_minima != null) partes.push(`amistad ≥ ${c.amistad_minima}`);
  if (c.afecto_minimo != null) partes.push(`afecto ≥ ${c.afecto_minimo}`);
  if (c.belleza_minima != null) partes.push(`belleza ≥ ${c.belleza_minima}`);
  if (c.momento) partes.push({ dia: 'de día', noche: 'de noche', atardecer: 'al atardecer' }[c.momento] ?? c.momento);
  if (c.movimiento) partes.push(`conociendo ${nombreDe(ix.movimientos, c.movimiento)}`);
  if (c.tipo_movimiento) partes.push(`conociendo un movimiento de tipo ${nombreDe(ix.tipos, c.tipo_movimiento)}`);
  if (c.ubicacion) partes.push(`en ${c.ubicacion}`);
  if (c.genero) partes.push(c.genero === 'hembra' ? 'solo hembras' : 'solo machos');
  if (c.ataque_vs_defensa) partes.push({ mayor: 'Ataque > Defensa', igual: 'Ataque = Defensa', menor: 'Ataque < Defensa' }[c.ataque_vs_defensa]);
  if (c.especie_en_equipo) partes.push(`con ${nombreDe(ix.especies, c.especie_en_equipo)} en el equipo`);
  if (c.tipo_en_equipo) partes.push(`con un Pokémon de tipo ${nombreDe(ix.tipos, c.tipo_en_equipo)} en el equipo`);
  if (c.intercambio_por) partes.push(`a cambio de ${nombreDe(ix.especies, c.intercambio_por)}`);
  if (c.lluvia) partes.push('con lluvia');
  if (c.consola_boca_abajo) partes.push('con la consola boca abajo');
  if (c.cerca_de_roca) partes.push('junto a una roca especial');
  if (c.detalle) partes.push(`(${c.detalle})`);
  return partes.join(', ');
}

export function normalizar(s) {
  return (s ?? '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

export const STAT_CORTO = { ps: 'PS', ataque: 'Atq.', defensa: 'Def.', at_esp: 'At. Esp.', def_esp: 'Def. Esp.', velocidad: 'Vel.', especial: 'Esp.' };
const NAT_STATS = ['ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];
/** Efecto de la naturaleza por índice interno (0-24): sube = i/5, baja = i%5. */
export function efectoNat(i) {
  const sube = NAT_STATS[Math.floor(i / 5)], baja = NAT_STATS[i % 5];
  return sube === baja ? null : { sube, baja };
}
export function etiquetaNat(nombre, i) {
  const e = efectoNat(i);
  return e ? `${nombre} (+${STAT_CORTO[e.sube]} −${STAT_CORTO[e.baja]})` : `${nombre} (neutra)`;
}

// Pokémon y movimientos que existen en el juego (v0.47): en un hack sobre una ROM, los creados en la app no se pueden
// escribir en ella, así que no se ofrecen en equipos, zonas ni regalos
export function especiesJuego(ix) {
  const rom = ix.p.especies.some(e => e.indice_juego != null);
  return ix.p.especies.filter(e => (rom ? e.indice_juego != null || e.indice_forma : !e.forma_de || e.indice_forma));
}
export function movimientosJuego(ix) {
  const v = ix.p.indices_juego?.movimientos;
  if (!v) return ix.p.movimientos;
  const ok = new Set(Object.values(v));
  return ix.p.movimientos.filter(m => ok.has(m.id));
}
