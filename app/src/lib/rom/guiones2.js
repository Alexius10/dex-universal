// v1.51: posición de los guiones de regalos, combates fijos y premios del Casino en los cartuchos españoles. Las firmas son cortas
// (3 a 6 bytes) y en una ROM con muchos cambios pueden aparecer otra vez por casualidad en los datos nuevos: antes se descartaban y ese
// regalo o premio dejaba de poder editarse al hacer un hack sobre otro. Con la posición conocida se sabe cuál es la buena.
import { buscarTodas } from './buscar.js';
import { version2 } from './familia2.js';

const POS = {
  cristal: { 'cr-fijo-sudowoodo': [0x194067], 'cr-fijo-lapras': [0x5a3f0], 'cr-fijo-gyarados': [0x7006d], 'cr-fijo-trampa-voltorb': [0x6ca75], 'cr-fijo-trampa-geodude': [0x6ca88], 'cr-fijo-trampa-koffing': [0x6ca9b], 'cr-fijo-electrode': [0x6d154, 0x6d17f, 0x6d1aa], 'cr-fijo-suicune': [0x185138], 'cr-fijo-hooh': [0x77256], 'cr-fijo-lugia': [0x18c54c], 'cr-fijo-snorlax': [0x1aaa6e], 'cr-evento-celebi': [0x6ee7c], 'cr-casino-abra': [0x56d96], 'cr-casino-cubone': [0x56dc4], 'cr-casino-wobbuffet': [0x56df2], 'cr-casino-pikachu': [0x727ec], 'cr-casino-porygon': [0x7281a], 'cr-casino-larvitar': [0x72848], 'cr-inicial-1': [0x78c93], 'cr-inicial-2': [0x78cd5], 'cr-inicial-3': [0x78d11], 'cr-huevo-togepi': [0x695f1], 'cr-regalo-eevee': [0x54c59], 'cr-regalo-tyrogue': [0x7e1f5], 'cr-regalo-dratini': [0x18d222] },
  oro: { 'cr-fijo-sudowoodo': [0x12e1d2], 'cr-fijo-lapras': [0x111716], 'cr-fijo-gyarados': [0x124f52], 'cr-fijo-trampa-voltorb': [0x114709], 'cr-fijo-trampa-geodude': [0x11471c], 'cr-fijo-trampa-koffing': [0x11472f], 'cr-fijo-electrode': [0x114dd8, 0x114e03, 0x114e2e], 'cr-fijo-hooh': [0x16e98c], 'cr-fijo-lugia': [0x11c1b5], 'cr-fijo-snorlax': [0x13d2bd], 'cr-casino-abra': [0x15e90b, 0x15e9ef], 'cr-casino-ekans': [0x15e939], 'cr-casino-dratini': [0x15e967, 0x15ea4b], 'cr-casino-mrmime': [0x179b91], 'cr-casino-eevee': [0x179bbf], 'cr-casino-porygon': [0x179bed], 'cr-inicial-1': [0x1800f5], 'cr-inicial-2': [0x180137], 'cr-inicial-3': [0x180173], 'cr-huevo-togepi': [0x15935b], 'cr-regalo-eevee': [0x15cc66], 'cr-regalo-tyrogue': [0x119f09] },
  plata: { 'cr-fijo-sudowoodo': [0x12e1d2], 'cr-fijo-lapras': [0x111716], 'cr-fijo-gyarados': [0x124f52], 'cr-fijo-trampa-voltorb': [0x114709], 'cr-fijo-trampa-geodude': [0x11471c], 'cr-fijo-trampa-koffing': [0x11472f], 'cr-fijo-electrode': [0x114dd8, 0x114e03, 0x114e2e], 'cr-fijo-hooh': [0x16e997], 'cr-fijo-lugia': [0x11c1c0], 'cr-fijo-snorlax': [0x13d2bd], 'cr-casino-abra': [0x15e90b, 0x15e9ef], 'cr-casino-sandshrew': [0x15ea1d], 'cr-casino-dratini': [0x15e967, 0x15ea4b], 'cr-casino-mrmime': [0x179b91], 'cr-casino-eevee': [0x179bbf], 'cr-casino-porygon': [0x179bed], 'cr-inicial-1': [0x1800f5], 'cr-inicial-2': [0x180137], 'cr-inicial-3': [0x180173], 'cr-huevo-togepi': [0x15935b], 'cr-regalo-eevee': [0x15cc66], 'cr-regalo-tyrogue': [0x119f09] },
};
/** Apariciones de la firma; si hay más de las esperadas, las que están en su sitio original */
export function enGuion(d, id, firma, veces = 1) {
  const h = buscarTodas(d, firma);
  if (h.length <= veces) return h;
  const p = POS[version2(d)]?.[id];
  return p?.length === veces && p.every(x => h.includes(x)) ? p : h;
}
