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
