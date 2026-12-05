// Evoluciones por intercambio sustituidas por nivel o piedra (v0.49: compartido por la herramienta Evoluciones y las plantillas).
// Propuesta de Claude (regla propia, no oficial): piedra en las ramas que chocarían con otra evolución por nivel; nivel en el resto.
export const PROPUESTA = {
  alakazam: 37, machamp: 37, golem: 37, gengar: 37, steelix: 30, scizor: 30, kingdra: 40, porygon2: 30,
  slowking: 'water-stone', politoed: 'sun-stone', espeon: 'sun-stone', umbreon: 'moon-stone',
  crobat: 30, blissey: 40, pikachu: 10, clefairy: 10, jigglypuff: 10, togetic: 15,
};
const piedrasDe = p => (p.objetos ?? []).filter(o => /-stone$/.test(o.id) && !['everstone', 'hard-stone'].includes(o.id));

/** Especies (copias) con sus evoluciones por intercambio cambiadas según la propuesta. */
export function sinIntercambio(p) {
  const piedras = piedrasDe(p);
  const out = [];
  for (const e of p.especies) {
    if (!(e.evoluciones ?? []).some(v => v.metodo === 'intercambio')) continue;
    const c = structuredClone(e);
    c.evoluciones = c.evoluciones.map(v => {
      if (v.metodo !== 'intercambio') return v;
      const x = PROPUESTA[v.a] ?? 37;
      return typeof x === 'string' && piedras.some(o => o.id === x)
        ? { a: v.a, metodo: 'usar_objeto', condiciones: { objeto: x } }
        : { a: v.a, metodo: 'subir_nivel', condiciones: { nivel_minimo: typeof x === 'number' ? x : 37 } };
    });
    out.push(c);
  }
  return out;
}
