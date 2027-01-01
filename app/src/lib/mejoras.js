// Cambios de datos que acompañan a las mejoras del juego (v0.62: compartido por «Mejoras del juego» y «Hack rápido»).
// Repelente infinito: los Repelentes del suelo pasan a Superrepelente y se quita de las tiendas. Desde v0.82 el Repelente
// está en la mochila al empezar (parche de partida nueva); si un hack anterior lo había puesto en la Ruta 29, vuelve la Poción.
export const esRuta29 = o => /^Ruta 29\b/.test(o.lugar ?? '') && !o.oculto;

/** p: paquete (actual), original: id → entidad del juego base por sección. Devuelve { objetos_mapa, tiendas, sitio } o null. */
export function datosRepelente(p, original) {
  const OBJ = p.indices_juego?.objetos ?? {};
  const rep = OBJ[0x14], sup = OBJ[0x2a], poc = OBJ[0x12];
  if (!rep || !sup || !poc) return null;
  const suelo = p.objetos_mapa ?? [], tiendas = p.tiendas ?? [];
  const sitio = null;
  const obj = [], tie = [];
  for (const o of suelo) {
    if (o.objeto !== rep) continue;
    const antes = original('objetos_mapa', o.id)?.objeto;
    obj.push({ ...structuredClone(o), objeto: esRuta29(o) && antes === poc ? poc : sup });
  }
  for (const t of tiendas) if (t.objetos.includes(rep)) tie.push({ ...structuredClone(t), objetos: t.objetos.filter(x => x !== rep) });
  return { objetos_mapa: obj, tiendas: tie, sitio };
}

// Centro Pokémon portátil (v0.67): el objeto clave «Botiquín» (hueco sin usar 0x19); desde v0.82 va en la mochila al
// empezar (antes sustituía al Antídoto del suelo de la Ruta 30, que vuelve si estaba así). Se renombra en la lista de objetos.
export function datosBotiquin(p, original) {
  const OBJ = p.indices_juego?.objetos ?? {};
  const bot = OBJ[0x19], ant = OBJ[0x09];
  if (!bot || !ant) return null;
  const suelo = p.objetos_mapa ?? [];
  const sitio = null;
  const obj = (p.objetos ?? []).find(o => o.id === bot);
  return {
    objetos_mapa: suelo.filter(o => o.objeto === bot && original('objetos_mapa', o.id)?.objeto === ant).map(o => ({ ...structuredClone(o), objeto: ant })),
    objetos: obj ? [{ ...structuredClone(obj), nombre: 'Botiquín', bolsillo: 'clave', precio: 0, descripcion: 'Cura a todo el equipo fuera de combate. No se gasta.' }] : [],
    sitio, bot, ant,
  };
}

// v1.17: Repelente infinito en Rojo Fuego / Verde Hoja: los Repelentes (0x56) del suelo pasan a Superrepelente (0x53) y
// se quita de las tiendas (como objeto clave, comprarlo o recogerlo otra vez no tiene sentido).
/** v1.70: juegos con «Naturaleza, IV y EV a la vista» */
export const CON_IVEV = ['pt', 'dp', 'frlg', 'e', 'rs'];
/** v1.81: juegos donde los tickets se llaman «objetos de evento» */
export const OBJ_EVENTO = ['pt', 'dp', 'hgss', 'bw'];
/** v1.59: mejoras de Platino */
export const MEJORAS_PT = ['limite', 'caramelo', 'repelente', 'mt', 'texto', 'obediencia', 'botiquin', 'mo', 'recordador', 'tickets', 'dobles', 'vida', 'miel', 'feebas', 'ivev']; // v1.61: todas menos correr en interiores, que Platino ya lo permite
/** v1.77: HeartGold y SoulSilver (correr en interiores ya lo permiten) */
export const MEJORAS_HG = ['limite', 'repelente', 'botiquin', 'recordador', 'caramelo', 'mt', 'texto', 'obediencia', 'mo', 'tickets', 'dobles', 'vida', 'ivev'];
/** v1.88: Negro y Blanco (las MT ya no se gastan y ya se corre en interiores) */
export const MEJORAS_BW = ['limite', 'repelente', 'botiquin', 'recordador', 'tickets', 'sinTriples', 'sinDobles', 'caramelo', 'texto', 'obediencia', 'mo', 'ivev'];
/** v1.99: Negro 2 y Blanco 2: las de Negro y Blanco menos los objetos de evento (no tienen ninguno), y las suyas: el modo Reto y el Sistema Clave */
export const MEJORAS_B2 = ['limite', 'reto', 'claves', 'repelente', 'botiquin', 'recordador', 'sinTriples', 'sinDobles', 'caramelo', 'texto', 'obediencia', 'mo', 'ivev'];
const GBA = ['limite', 'tickets', 'repelente', 'botiquin', 'caramelo', 'recordador', 'dobles', 'mo', 'correr', 'texto', 'mt', 'obediencia', 'ivev'];
/** v2.04: las mejoras de cada juego, una a una. Lo que no está en su lista no se ofrece ni se escribe (antes, en los de GBA se enseñaba todo lo que no
 *  estuviera en una lista de exclusiones, y se colaron las de Negro y Blanco) */
export const MEJORAS = { frlg: [...GBA, 'evonac'], e: [...GBA, 'tutores'], rs: GBA, pt: MEJORAS_PT, dp: MEJORAS_PT, hgss: MEJORAS_HG, bw: MEJORAS_BW, b2w2: MEJORAS_B2 };
const ACOMPAÑAN = ['topes', 'final', 'mochila', 'variocolor'];
/** Quita de un hack las mejoras que no son de su juego. Devuelve el mismo objeto si no hay ninguna */
export function soloSuyas(p, juego) {
  const pg = p?.reglas?.parches_gba, l = MEJORAS[juego]; if (!pg || !l) return p;
  const vale = k => l.includes(k) || ACOMPAÑAN.includes(k) || (k === 'salvo' && l.includes('sinDobles'));
  if (Object.keys(pg).every(vale)) return p;
  const q = Object.fromEntries(Object.entries(pg).filter(([k]) => vale(k))), reglas = { ...p.reglas };
  if (Object.keys(q).length) reglas.parches_gba = q; else delete reglas.parches_gba;
  return { ...p, reglas };
}
/** v1.90 y v1.91: el combate que tendrá un entrenador en la ROM. Con «Triples y rotatorios a individuales» o «Dobles a individuales», los que el juego trae de
 *  esa clase son individuales, salvo los que el usuario ponga a mano (los que deja como en el original van en «salvo»). Si la ROM base ya la lleva, está decidido */
export const reglaCombate = c => ({ doble: 'sinDobles', triple: 'sinTriples', rotatorio: 'sinTriples' })[c];
export const combateReal = (t, o, pg, pgBase) => { const k = reglaCombate(o?.combate); return k && pg?.[k] && !pgBase?.[k] && t.combate === o.combate && !pg.salvo?.includes(t.id) ? 'individual' : t.combate; };
/** v1.91: la mejora «Solo combates individuales» de la v1.90 son ahora dos. Pone al día un paquete guardado */
export function alDia(p) { const pg = p?.reglas?.parches_gba; if (pg?.individual) { pg.sinTriples = pg.sinDobles = true; delete pg.individual; } return p; }
export const conCombateReal = (ents, baseEnt, reglas, reglasBase) => { const B = new Map((baseEnt ?? []).map(t => [t.id, t])); return (ents ?? []).map(t => { const c = combateReal(t, B.get(t.id), reglas?.parches_gba, reglasBase?.parches_gba); return c === t.combate ? t : { ...t, combate: c }; }); };
export function datosRepelente3(p) {
  const OBJ = p.indices_juego?.objetos ?? {};
  const pt = ['pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(p.manifiesto?.juego_base), rep = OBJ[pt ? 79 : 0x56], sup = OBJ[pt ? 76 : 0x53]; // v1.59: Platino
  if (!rep || !sup) return null;
  const obj = (p.objetos_mapa ?? []).filter(o => o.objeto === rep).map(o => ({ ...structuredClone(o), objeto: sup }));
  const tie = (p.tiendas ?? []).filter(t => t.objetos.includes(rep)).map(t => ({ ...structuredClone(t), objetos: t.objetos.filter(x => x !== rep) }));
  return { rep, sup, objetos_mapa: obj, tiendas: tie };
}
