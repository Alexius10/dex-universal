// Herramientas de objetos para hacks (decisiones del usuario, 03-12-2026):
// - Aleatorio de objetos del suelo «de valor parecido»: cada objeto se cambia por otro del bolsillo de objetos o
//   de Poké Balls con un precio entre la mitad y el doble. MT/MO, objetos clave y los que no tienen precio no se tocan.
// - Nuzlocke: quitar Revivir y Revivir Máx. del suelo (se cambian por otro de valor parecido) y de las tiendas.
// - Poké Balls en la primera tienda desde el principio.

export const REVIVIR = new Set(['revive', 'max-revive']);
const NO_ELEGIR = id => /mail$/.test(id) || /^objeto-cristal-/.test(id);
// v1.86: en Negro y Blanco siguen en la lista objetos de otros juegos que ahí no hacen nada (Bongurís y sus Poké Balls, abonos, pañuelos de
// concurso, partes de colores). No se reparten; las cartas y las Regalosferas (son de la Misión Altruista) tampoco se cambian
const NO_BW = new Set(['pass-orb', 'fast-ball', 'level-ball', 'lure-ball', 'heavy-ball', 'love-ball', 'friend-ball', 'moon-ball', 'sport-ball', 'growth-mulch', 'damp-mulch', 'stable-mulch', 'gooey-mulch', 'shoal-salt', 'shoal-shell']);
// v1.97: en Negro 2 y Blanco 2 las partes de colores sí sirven (pagan a los tutores): tampoco se tocan, para que no falten
const noBW = (p, id) => ['bw', 'b2w2'].includes(p.manifiesto?.juego_base) && (NO_BW.has(id) || /-(apricorn|scarf|shard)$|^bridge-mail-/.test(id) && id !== 'silk-scarf' && id !== 'choice-scarf');

// Con el Repelente infinito (v0.52) el Repelente es un objeto clave: no se reparte ni se cambia al azar
const repelenteClave = p => (p.reglas?.parches_cristal?.repelente ? p.indices_juego?.objetos?.[0x14] ?? null : null);
function candidatos(p, excluir) {
  const rep = repelenteClave(p);
  return (p.objetos ?? []).filter(o => (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && !excluir.has(o.id) && !NO_ELEGIR(o.id) && !noBW(p, o.id) && o.id !== rep);
}
/** ¿Se puede cambiar este objeto del suelo? (no MT, no objetos clave, con precio) */
export function cambiable(p, id) {
  const o = (p.objetos ?? []).find(x => x.id === id);
  return !!o && (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && !noBW(p, id) && id !== repelenteClave(p);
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

/** v1.80: objetos del suelo como parte del aleatorio (receta). libre: cualquier objeto; si no, de valor parecido. Las MT se reparten entre los
 *  sitios donde había una MT (no se pierde ninguna) y las bayas, por otra baya. No cambian las MO, los objetos clave, los que no tienen
 *  precio (Piedra Lunar en algunos juegos, Master Ball) ni la Piedra Espíritu, que hace falta para Spiritomb. El Repelente nunca se reparte:
 *  con el Repelente infinito es un objeto clave. */
export function azarSueloReceta(p, suelo, rnd, { libre = false, sinRevivir = false } = {}) {
  const O = new Map((p.objetos ?? []).map(o => [o.id, o])), uno = l => l[Math.floor(rnd() * l.length)], FIJOS = new Set(['odd-keystone']);
  const normal = o => !!o && (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && !FIJOS.has(o.id) && !noBW(p, o.id) && !NO_ELEGIR(o.id) && !/^objeto-/.test(o.id);
  const pool = (p.objetos ?? []).filter(o => normal(o) && o.id !== 'repel' && !(sinRevivir && REVIVIR.has(o.id)));
  const bayas = (p.objetos ?? []).filter(o => o.bolsillo === 'bayas' && o.id !== 'enigma-berry' && !/^objeto-/.test(o.id)).map(o => o.id), esMT = id => /^tm\d+$/.test(id);
  const mts = suelo.filter(x => !x.fijo && esMT(x.objeto)).map(x => x.objeto);
  for (let i = mts.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [mts[i], mts[j]] = [mts[j], mts[i]]; }
  let k = 0;
  return suelo.map(x => {
    if (x.fijo) return x;
    const o = O.get(x.objeto); let n = x.objeto;
    if (esMT(x.objeto)) n = mts[k++];
    else if (o?.bolsillo === 'bayas' && bayas.length) n = uno(bayas);
    else if (normal(o) && pool.length) n = libre ? uno(pool).id : parecido(p, x.objeto, pool, rnd);
    return n === x.objeto ? x : { ...x, objeto: n };
  });
}
// v2.02 (petición del usuario, 01-01-2027): tiendas al azar. Con basicos = true se quedan en su sitio las Poké Balls, las pociones y las piedras evolutivas
export const BASICOS = new Set(['poke-ball', 'great-ball', 'ultra-ball', 'potion', 'super-potion', 'hyper-potion', 'max-potion', 'full-restore', 'fire-stone', 'water-stone', 'thunder-stone', 'leaf-stone', 'moon-stone', 'sun-stone', 'shiny-stone', 'dusk-stone', 'dawn-stone']);
/** Cada objeto de una tienda por otro (de valor parecido o cualquiera), sin repetir en la misma tienda. No cambian las MT, las bayas ni las cartas. Las
 *  listas de una misma tienda (por medallas, antes y después de un suceso) usan el mismo cambio. El Repelente nunca se pone y siempre se cambia: con el
 *  Repelente infinito es un objeto clave. */
export function azarTiendas(p, tiendas, rnd, { libre = false, basicos = true, sinRevivir = false } = {}) {
  const O = new Map((p.objetos ?? []).map(o => [o.id, o])), normal = o => !!o && (o.bolsillo === 'objetos' || o.bolsillo === 'balls') && o.precio > 0 && !noBW(p, o.id) && !NO_ELEGIR(o.id) && !/^objeto-/.test(o.id);
  const queda = id => !normal(O.get(id)) || (basicos && BASICOS.has(id)), pool = (p.objetos ?? []).filter(o => normal(o) && o.id !== 'repel' && o.id !== 'odd-keystone' && !(sinRevivir && REVIVIR.has(o.id)));
  const grupo = t => t.nombre.replace(/,? (\(.*\)|(desde el principio|sin medallas|con \d.*))$/, ''), G = new Map();
  for (const t of tiendas) { const g = G.get(grupo(t)) ?? G.set(grupo(t), { mapa: new Map(), usados: new Set() }).get(grupo(t)); for (const id of t.objetos) if (queda(id)) g.usados.add(id); }
  return tiendas.map(t => {
    const { mapa, usados } = G.get(grupo(t)), aqui = new Set(t.objetos.filter(queda));
    const objetos = t.objetos.map(id => {
      if (queda(id)) return id;
      let n = mapa.get(id);
      if (!n || aqui.has(n)) {
        let l = pool.filter(o => o.id !== id && !usados.has(o.id)); if (!l.length) l = pool.filter(o => o.id !== id && !aqui.has(o.id)); if (!l.length) return id;
        n = libre ? l[Math.floor(rnd() * l.length)].id : parecido(p, id, l, rnd); if (!mapa.has(id)) mapa.set(id, n);
      }
      usados.add(n); aqui.add(n); return n;
    });
    return objetos.join() === t.objetos.join() ? t : { ...t, objetos };
  });
}
/** v2.02: con el Repelente infinito, las tiendas no lo venden. Se ajusta al cambiar la receta: con las tiendas al azar ya no sale ninguno y sobran las
 *  listas «sin Repelente» que puso la mejora (taparían el azar); sin ellas, hay que volver a quitarlo. Devuelve { poner: [tiendas], quitar: [ids] } */
export function tiendasConRepelente(base, capa, hijo, alAzar) {
  const B = new Map((base.tiendas ?? []).map(t => [t.id, t])), H = new Map((hijo.tiendas ?? []).map(t => [t.id, t])), poner = [], quitar = [], sin = l => l.filter(x => x !== 'repel');
  for (const t of capa.tiendas ?? []) {
    const b = B.get(t.id), h = H.get(t.id); if (!b?.objetos.includes('repel')) continue;
    if (alAzar) { if (h?.objetos && h.objetos.join() === sin(b.objetos).join()) quitar.push(t.id); }
    else if (!h?.objetos && t.objetos.includes('repel')) poner.push({ ...structuredClone(t), objetos: sin(t.objetos) });
  }
  return { poner, quitar };
}
/** Los Repelentes del suelo del juego original como Superrepelente: para activar el Repelente infinito con el suelo al azar */
export function repelentesDelSuelo(original, sup) {
  return (original ?? []).filter(x => x.objeto === 'repel').map(x => ({ ...structuredClone(x), objeto: sup }));
}
