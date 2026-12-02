// Diferencias de un juego (p. ej. leído de una ROM de hack) respecto a su juego oficial de referencia.
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function difEspecie(e, o, opciones) {
  if (!e || !o) return null;
  const d = { hay: false };
  if (!igual(e.tipos, o.tipos)) d.tipos = o.tipos;
  const stats = {};
  for (const [s, v] of Object.entries(e.stats)) if (o.stats?.[s] !== undefined && o.stats[s] !== v) stats[s] = o.stats[s];
  if (Object.keys(stats).length) d.stats = stats;
  const hab = x => (x.habilidades ?? []).map(h => h.id + (h.oculta ? '*' : '')).sort();
  if (!opciones?.sinHabilidades && !igual(hab(e), hab(o))) d.habilidades = o.habilidades ?? [];
  if (e.crecimiento !== o.crecimiento) d.crecimiento = o.crecimiento;
  if (e.ratio_captura !== o.ratio_captura) d.ratio_captura = o.ratio_captura;
  if (e.ratio_hembra !== o.ratio_hembra) d.ratio_hembra = o.ratio_hembra;
  // Se comparan destino, método y condiciones esenciales (los lugares concretos se describen distinto en la ROM y en los datos oficiales)
  const esencial = c => Object.fromEntries(Object.entries(c ?? {}).filter(([k]) => !['ubicacion', 'detalle', 'cerca_de_roca', 'lluvia', 'consola_boca_abajo'].includes(k)));
  const ev = x => (x.evoluciones ?? []).map(v => JSON.stringify([v.a, v.metodo, esencial(v.condiciones)])).sort();
  if (!igual(ev(e), ev(o))) d.evoluciones = o.evoluciones ?? [];
  // Aprendizaje por nivel: pares nivel-movimiento nuevos y quitados
  // Con un juego de referencia de otra generación (soloBasicos) los movimientos no son comparables
  const ae = e.aprendizaje ?? {}, ao = opciones?.soloBasicos ? ae : (o.aprendizaje ?? {});
  const clave = ([lv, mv]) => `${lv}|${mv}`;
  const setO = new Set((ao.nivel ?? []).map(clave)), setE = new Set((ae.nivel ?? []).map(clave));
  const nivelOficial = new Map();
  for (const [lv, mv] of ao.nivel ?? []) if (!nivelOficial.has(mv)) nivelOficial.set(mv, lv);
  d.nivelNuevo = new Set((ae.nivel ?? []).filter(x => !setO.has(clave(x))).map(clave));
  d.nivelAntes = nivelOficial; // movimiento -> nivel oficial (para "antes nv. X")
  d.nivelQuitado = (ao.nivel ?? []).filter(x => !setE.has(clave(x)) && !(ae.nivel ?? []).some(y => y[1] === x[1]));
  for (const k of ['maquinas', 'huevo', 'tutor']) {
    const se = new Set(ae[k] ?? []), so = new Set(ao[k] ?? []);
    d[k + 'Nuevo'] = new Set([...se].filter(x => !so.has(x)));
    d[k + 'Quitado'] = [...so].filter(x => !se.has(x));
  }
  d.hay = !!(d.tipos || d.stats || d.habilidades || d.crecimiento || d.ratio_captura !== undefined || d.ratio_hembra !== undefined || d.evoluciones
    || d.nivelNuevo.size || d.nivelQuitado.length || ['maquinas', 'huevo', 'tutor'].some(k => d[k + 'Nuevo'].size || d[k + 'Quitado'].length));
  d.basicos = !!(d.tipos || d.stats || d.habilidades || d.evoluciones);
  return d;
}

export function difMovimiento(m, o) {
  if (!m || !o) return null;
  const d = {};
  for (const k of ['tipo', 'categoria', 'potencia', 'precision', 'pp', 'prioridad']) if (m[k] !== o[k]) d[k] = o[k];
  if (!igual(m.efecto, o.efecto)) d.efecto = o.efecto;
  d.hay = Object.keys(d).length > 0;
  return d;
}
