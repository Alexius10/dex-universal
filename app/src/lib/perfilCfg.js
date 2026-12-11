// Saneado de configuraciones de dificultad (v0.77), sin dependencias de Svelte
/** Configuración saneada (perfiles que llegan en un código o de una versión antigua): valores fuera de rango o
 *  desconocidos se cambian por los de «Difícil». Devuelve null si no se puede usar. */
export function sanearCfg(c) {
  if (!c || typeof c !== 'object') return null;
  const num = (v, a, b, d) => (Number.isFinite(Number(v)) ? Math.min(b, Math.max(a, Math.round(Number(v)))) : d);
  const modo = ['tramos', 'sencillo', 'no'].includes(c.modo) ? c.modo : 'tramos';
  const out = { porcentaje: num(c.porcentaje, 0, 300, 15), evolucionar: c.evolucionar !== false, modo, jefes: modo === 'sencillo' };
  if (modo === 'tramos') {
    const j = c.jefes && typeof c.jefes === 'object' ? c.jefes : {};
    const tr = Array.isArray(j.tramos) ? j.tramos : [];
    const DEF = [{ pokemon: 4, potMin: 0, potMax: 80, objetos: 'bayas' }, { pokemon: 5, potMin: 50, potMax: 0, objetos: 'competitivos' }, { pokemon: 6, potMin: 60, potMax: 0, objetos: 'competitivos' }];
    out.jefes = {
      movimientos: ['logicos', 'aleatorios', 'originales'].includes(j.movimientos) ? j.movimientos : 'logicos',
      mt: j.mt !== false, ia: !!j.ia, curas: !!j.curas,
      tramos: DEF.map((d, k) => { const t = tr[k] ?? d; return { pokemon: num(t.pokemon, 0, 6, d.pokemon), potMin: num(t.potMin, 0, 250, d.potMin), potMax: num(t.potMax, 0, 250, d.potMax), objetos: ['original', 'ninguno', 'bayas', 'competitivos'].includes(t.objetos) ? t.objetos : d.objetos }; }),
    };
  }
  return out;
}
