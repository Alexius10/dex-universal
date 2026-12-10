// Cambios de datos que acompañan a las mejoras del juego (v0.62: compartido por «Mejoras del juego» y «Hack rápido»).
// Repelente infinito: el Repelente sustituye a la Poción del suelo de la Ruta 29; los demás Repelentes del suelo pasan a
// Superrepelente y se quita de las tiendas.
export const esRuta29 = o => /^Ruta 29\b/.test(o.lugar ?? '') && !o.oculto;

/** p: paquete (actual), original: id → entidad del juego base por sección. Devuelve { objetos_mapa, tiendas, sitio } o null. */
export function datosRepelente(p, original) {
  const OBJ = p.indices_juego?.objetos ?? {};
  const rep = OBJ[0x14], sup = OBJ[0x2a], poc = OBJ[0x12];
  if (!rep || !sup || !poc) return null;
  const suelo = p.objetos_mapa ?? [], tiendas = p.tiendas ?? [];
  const sitio = suelo.find(o => esRuta29(o) && o.objeto === poc && original('objetos_mapa', o.id)?.objeto === poc) ?? null;
  const obj = [], tie = [];
  if (sitio) obj.push({ ...structuredClone(sitio), objeto: rep });
  for (const o of suelo) if (o.objeto === rep && o !== sitio) obj.push({ ...structuredClone(o), objeto: sup });
  for (const t of tiendas) if (t.objetos.includes(rep)) tie.push({ ...structuredClone(t), objetos: t.objetos.filter(x => x !== rep) });
  return { objetos_mapa: obj, tiendas: tie, sitio };
}

// Centro Pokémon portátil (v0.67): el objeto clave «Botiquín» (hueco sin usar 0x19) sustituye al Antídoto del suelo de la
// Ruta 30; también se renombra en la lista de objetos del hack para que se vea bien en la app.
export const esRuta30 = o => /^Ruta 30\b/.test(o.lugar ?? '') && !o.oculto;
export function datosBotiquin(p, original) {
  const OBJ = p.indices_juego?.objetos ?? {};
  const bot = OBJ[0x19], ant = OBJ[0x09];
  if (!bot || !ant) return null;
  const suelo = p.objetos_mapa ?? [];
  const sitio = suelo.find(o => esRuta30(o) && o.objeto === ant && original('objetos_mapa', o.id)?.objeto === ant) ?? null;
  const obj = (p.objetos ?? []).find(o => o.id === bot);
  return {
    objetos_mapa: sitio ? [{ ...structuredClone(sitio), objeto: bot }] : [],
    objetos: obj ? [{ ...structuredClone(obj), nombre: 'Botiquín', bolsillo: 'clave', precio: 0, descripcion: 'Cura a todo el equipo fuera de combate. No se gasta.' }] : [],
    sitio, bot, ant,
  };
}
