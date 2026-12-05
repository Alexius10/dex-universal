// Herramientas de objetos para hacks (decisiones del usuario, 03-12-2026):
// - Aleatorio de objetos del suelo «de valor parecido»: cada objeto se cambia por otro del bolsillo de objetos o
//   de Poké Balls con un precio entre la mitad y el doble. MT/MO, objetos clave y los que no tienen precio no se tocan.
// - Nuzlocke: quitar Revivir y Revivir Máx. del suelo (se cambian por otro de valor parecido) y de las tiendas.
// - Poké Balls en la primera tienda desde el principio.

export const REVIVIR = new Set(['revive', 'max-revive']);
const NO_ELEGIR = id => /mail$/.test(id) || /^objeto-cristal-/.test(id);

// Con el Repelente infinito (v0.52) el Repelente es un objeto clave: no se reparte ni se cambia al azar
const repelenteClave = p => (p.reglas?.parches_cristal?.repelente ? p.indices_juego?.objetos?.[0x14] ?? null : null);
function candidatos(p, excluir) {
  const rep = repelenteClave(p);
  return (p.objetos ?? []).filter(o => (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && !excluir.has(o.id) && !NO_ELEGIR(o.id) && o.id !== rep);
}
/** ¿Se puede cambiar este objeto del suelo? (no MT, no objetos clave, con precio) */
export function cambiable(p, id) {
  const o = (p.objetos ?? []).find(x => x.id === id);
  return !!o && (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && id !== repelenteClave(p);
}
function parecido(p, id, pool, rnd) {
  const precio = (p.objetos ?? []).find(x => x.id === id)?.precio ?? 0;
  let c = pool.filter(o => o.id !== id && o.precio >= precio / 2 && o.precio <= precio * 2);
  if (!c.length) c = [...pool].filter(o => o.id !== id).sort((a, b) => Math.abs(a.precio - precio) - Math.abs(b.precio - precio)).slice(0, 3);
  return c.length ? c[Math.floor(rnd() * c.length)].id : id;
}

/** Objetos del suelo al azar, de valor parecido. Devuelve la lista nueva (copias). */
// `actual`: objetos del suelo como están ahora; con el Repelente infinito, donde ahora está el Repelente se deja, y los
// demás Repelentes del original pasan a Superrepelente (como al activarlo).
export function azarSuelo(p, suelo, { sinRevivir = false, rnd = Math.random, actual = [] } = {}) {
  const pool = candidatos(p, sinRevivir ? REVIVIR : new Set());
  const rep = repelenteClave(p), sup = p.indices_juego?.objetos?.[0x2a];
  const fijos = new Set(rep ? actual.filter(x => x.objeto === rep).map(x => x.id) : []);
  return suelo.map(x => {
    if (fijos.has(x.id)) return { ...x, objeto: rep };
    if (rep && x.objeto === rep) return { ...x, objeto: sup ?? x.objeto };
    return cambiable(p, x.objeto) ? { ...x, objeto: parecido(p, x.objeto, pool, rnd) } : { ...x };
  });
}

/** Quita Revivir y Revivir Máx.: del suelo (cambiados por otro de valor parecido) y de las tiendas. */
export function quitarRevivir(p, suelo, tiendas, { rnd = Math.random } = {}) {
  const pool = candidatos(p, REVIVIR);
  return {
    suelo: suelo.map(x => (REVIVIR.has(x.objeto) ? { ...x, objeto: parecido(p, x.objeto, pool, rnd) } : { ...x })),
    // Una tienda no puede quedar vacía: si solo vendía Revivir, se queda con una Poción
    tiendas: tiendas.map(t => { const o = t.objetos.filter(i => !REVIVIR.has(i)); return { ...t, objetos: o.length ? o : ['potion'] }; }),
  };
}

/** Poké Ball en la primera tienda (la de antes de tener la Pokédex) */
export function ballsPrimeraTienda(tiendas, max = 14) {
  return tiendas.map((t, i) => (i === 0 && !t.objetos.includes('poke-ball') && t.objetos.length < max ? { ...t, objetos: ['poke-ball', ...t.objetos] } : { ...t, objetos: [...t.objetos] }));
}
