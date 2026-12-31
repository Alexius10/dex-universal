// v1.09: Pokémon exclusivos de la otra versión (petición del usuario, 16-12-2026).
// Parejas de Pokémon salvajes que solo salen en una de las dos versiones, en el mismo orden [versión A, versión B].
// Sacadas comparando las tablas de salvajes de Rojo Fuego y Verde Hoja españolas (comprobado con las dos ROMs: 17 y 17).
import { claveJuego } from './codigoRapido.js';
import { HUECOS_DP } from './exclusivosDP.js';
import { HUECOS_HG } from './exclusivosHG.js'; // v1.76
import { HUECOS_BW } from './exclusivosBW.js'; // v1.87
import { HUECOS_B2 } from './exclusivosB2.js'; // v1.98

const PAREJAS = {
  // [Rojo Fuego, Verde Hoja]
  frlg: [
    ['ekans', 'sandshrew'], ['arbok', 'sandslash'], ['oddish', 'bellsprout'], ['gloom', 'weepinbell'],
    ['psyduck', 'slowpoke'], ['golduck', 'slowbro'], ['growlithe', 'vulpix'], ['shellder', 'staryu'],
    ['weezing', 'muk'], ['scyther', 'pinsir'], ['electabuzz', 'magmar'], ['seadra', 'kingler'],
    ['wooper', 'marill'], ['murkrow', 'misdreavus'], ['qwilfish', 'remoraid'], ['delibird', 'sneasel'],
    ['skarmory', 'mantine'],
  ],
  // v1.30: [Esmeralda, Rubí o Zafiro]. Los que salen en Rubí y Zafiro pero no en Esmeralda, en el sitio donde Esmeralda
  // los cambió por otro (comprobado con la ROM de Esmeralda y los datos de Rubí y Zafiro): Zangoose (Rubí) por Seviper en la
  // Ruta 114, Lunatone (Zafiro) por Solrock en la Cascada Meteoro, Roselia por Oddish y Surskit por Marill en la Ruta 117, y
  // Meditite y Medicham por Mawile y Sableye en la Calle Victoria. Las que llevan zona solo se cambian ahí.
  e: [
    ['seviper', 'zangoose'], ['solrock', 'lunatone'],
    ['oddish', 'roselia', /^Ruta 117\b/, 'hierba'], ['marill', 'surskit', /^Ruta 117\b/, 'surf'],
    ['mawile', 'meditite', /^Calle Victoria/], ['sableye', 'medicham', /^Calle Victoria/],
  ],
  // v1.49: [Oro, Plata]. Comparando las tablas de salvajes de las dos ROMs españolas: 14 exclusivos en cada una. Mantine (Oro,
  // nadando en la Ruta 41) y Delibird (Plata, en la Ruta Helada) no comparten sitio: van aparte, en PUNTOS.
  'oro-plata': [
    ['caterpie', 'weedle'], ['metapod', 'kakuna'], ['butterfree', 'beedrill'], ['spinarak', 'ledyba'], ['ariados', 'ledian'],
    ['sandshrew', 'ekans'], ['sandslash', 'arbok'], ['mankey', 'meowth'], ['primeape', 'persian'], ['growlithe', 'vulpix'],
    ['teddiursa', 'phanpy'], ['ursaring', 'donphan'], ['gligar', 'skarmory'],
  ],
  // v1.39: [Rubí, Zafiro]. Comparando las tablas de salvajes de las dos ROMs españolas: los 6 de cada versión salen en
  // los mismos huecos que su pareja, así que no hace falta zona. (Duskull/Shuppet, Plusle/Minun, Volbeat/Illumise y
  // Koffing/Grimer salen en las dos, solo cambia la proporción: no se tocan.)
  rs: [
    ['seedot', 'lotad'], ['nuzleaf', 'lombre'], ['zangoose', 'seviper'], ['solrock', 'lunatone'],
    ['mawile', 'sableye'], ['dusclops', 'banette'],
  ],
};
// v1.49: exclusivos con un hueco propio en la otra versión: en esas zonas y ese hueco (desde 0), `de` pasa a ser `a`; y con
// «como en la otra versión», el exclusivo de esta (`propio`) deja su sitio al que hay allí (`queda`).
const PUNTOS = {
  oro: { zona: /^Ruta Helada/, ranura: 2, de: 'zubat', a: 'delibird', propio: 'mantine', queda: 'tentacool' },
  plata: { zona: /^Ruta 41$/, ranura: 2, de: 'tentacool', a: 'mantine', propio: 'delibird', queda: 'zubat' },
};
const VERSIONES = { 'oro-plata': ['Oro', 'Plata'], frlg: ['Rojo Fuego', 'Verde Hoja'], e: ['Esmeralda', 'Rubí y Zafiro'], rs: ['Rubí', 'Zafiro'] };
const EJEMPLO = { 'oro-plata': 'en el Encinar, Caterpie y Weedle', frlg: 'en la Ruta 24, Oddish y Bellsprout', e: 'en la Ruta 114, Seviper y Zangoose', rs: 'en la Ruta 114, Zangoose y Seviper' };

/** Datos de la otra versión para el juego del hack, o null si no hay pareja de versión */
export function otraVersion(manifiesto) {
  if (manifiesto?.juego_base === 'dp') { // v1.67: van por hueco, porque un mismo Pokémon tiene parejas distintas según la zona
    const lado = /^APA/i.test(manifiesto.codigo_juego ?? '') ? 1 : 0;
    return { esta: ['Diamante', 'Perla'][lado], otra: ['Diamante', 'Perla'][1 - lado], ejemplo: 'en la Ruta 218, Mr. Mime y Glameow', conOtra: true, lado, huecos: HUECOS_DP,
      mapa: new Map(['murkrow misdreavus', 'stunky glameow', 'scyther pinsir', 'seel spheal'].map(x => x.split(' ')).map(x => [x[lado], x[1 - lado]])), soloOtra: SOLO_DP[1 - lado], solo: SOLO_DP[lado] };
  }
  if (manifiesto?.juego_base === 'hgss') { // v1.76
    const lado = /^IPG/i.test(manifiesto.codigo_juego ?? '') ? 1 : 0;
    return { esta: ['HeartGold', 'SoulSilver'][lado], otra: ['HeartGold', 'SoulSilver'][1 - lado], ejemplo: 'en la Ruta 48, Growlithe y Vulpix', conOtra: true, lado, huecos: HUECOS_HG,
      mapa: new Map(['growlithe vulpix', 'mankey meowth', 'gligar skarmory', 'phanpy teddiursa'].map(x => x.split(' ')).map(x => [x[lado], x[1 - lado]])), soloOtra: SOLO_HG[1 - lado], solo: SOLO_HG[lado] };
  }
  if (manifiesto?.juego_base === 'bw') { // v1.87
    const lado = /^IRA/i.test(manifiesto.codigo_juego ?? '') ? 1 : 0;
    return { esta: ['Negro', 'Blanco'][lado], otra: ['Negro', 'Blanco'][1 - lado], ejemplo: 'en la Ruta 5, Gothita y Solosis', conOtra: true, lado, huecos: HUECOS_BW,
      mapa: new Map(['cottonee petilil', 'vullaby rufflet', 'gothita solosis', 'murkrow misdreavus'].map(x => x.split(' ')).map(x => [x[lado], x[1 - lado]])), soloOtra: SOLO_BW[1 - lado], solo: SOLO_BW[lado] };
  }
  if (manifiesto?.juego_base === 'b2w2') { // v1.98
    const lado = /^IRD/i.test(manifiesto.codigo_juego ?? '') ? 1 : 0;
    return { esta: ['Negro 2', 'Blanco 2'][lado], otra: ['Negro 2', 'Blanco 2'][1 - lado], ejemplo: 'en el Bosque Azulejo, Cottonee y Petilil', conOtra: true, lado, huecos: HUECOS_B2,
      mapa: new Map(['cottonee petilil', 'vullaby rufflet', 'gothita solosis', 'buneary skitty', 'magby elekid', 'spoink numel'].map(x => x.split(' ')).map(x => [x[lado], x[1 - lado]])), soloOtra: SOLO_B2[1 - lado], solo: SOLO_B2[lado] };
  }
  const base = manifiesto?.juego_base, par = PAREJAS[base];
  if (!par) return null;
  const lado = ['vh', 'zafiro', 'plata'].includes(claveJuego(manifiesto)) ? 1 : 0; // v1.39: Zafiro
  return {
    esta: VERSIONES[base][lado], otra: VERSIONES[base][1 - lado], ejemplo: EJEMPLO[base],
    // propio → de la otra versión
    mapa: new Map(par.map(p => [p[lado], p[1 - lado]])),
    // v1.30: parejas que solo cuentan en unas zonas (Esmeralda); y si se ofrece «Como en la otra versión»
    zonas: new Map(par.filter(p => p[2]).map(p => [p[lado], p[2]])),
    metodos: new Map(par.filter(p => p[3]).map(p => [p[lado], p[3]])),
    conOtra: base !== 'e',
    punto: base === 'oro-plata' ? PUNTOS[lado ? 'plata' : 'oro'] : null,
  };
}

// Los que solo salen salvajes en Diamante y los que solo salen en Perla (con el Pokéradar, el árbol de miel y sin nada)
const SOLO_DP = [['silcoon', 'murkrow', 'aron', 'stunky', 'larvitar', 'kecleon', 'mightyena', 'mr-mime', 'skuntank', 'scyther', 'seel', 'dewgong'],
  ['cascoon', 'dustox', 'misdreavus', 'slowpoke', 'stantler', 'bagon', 'sudowoodo', 'houndoom', 'glameow', 'purugly', 'pinsir', 'spheal', 'sealeo']];
// v1.76: HeartGold y SoulSilver (con la radio, los enjambres y los árboles de Golpe Cabeza)
const SOLO_HG = [['spinarak', 'growlithe', 'mantine', 'mankey', 'gligar', 'phanpy', 'donphan', 'ariados', 'baltoy', 'primeape', 'sableye'],
  ['ledyba', 'vulpix', 'meowth', 'delibird', 'teddiursa', 'skarmory', 'ursaring', 'ledian', 'gulpin', 'persian', 'mawile']];
// v1.87: Negro y Blanco. Basculin (sus dos formas), Throh y Sawk salen en los dos: solo cambia cuál es el corriente
const SOLO_BW = [['cottonee', 'whimsicott', 'vullaby', 'mandibuzz', 'volbeat', 'huntail', 'gothita', 'plusle', 'gothorita', 'gothitelle', 'houndour', 'shroomish', 'kakuna', 'beedrill', 'murkrow', 'honchkrow'],
  ['petilil', 'lilligant', 'rufflet', 'braviary', 'illumise', 'gorebyss', 'solosis', 'minun', 'duosion', 'reuniclus', 'poochyena', 'paras', 'metapod', 'butterfree', 'misdreavus', 'mismagius']];
// v1.98: Negro 2 y Blanco 2, contando los Claros Ocultos. Heracross y Pinsir, Shelmet y Karrablast, Throh y Sawk… salen en los dos
const SOLO_B2 = [['cottonee', 'buneary', 'lopunny', 'whimsicott', 'magby', 'spoink', 'grumpig', 'gothita', 'gothorita', 'volbeat', 'huntail', 'plusle', 'gothitelle', 'sudowoodo', 'ariados', 'vullaby', 'beedrill'],
  ['petilil', 'skitty', 'delcatty', 'lilligant', 'elekid', 'numel', 'camerupt', 'solosis', 'duosion', 'illumise', 'gorebyss', 'minun', 'reuniclus', 'mr-mime', 'ledian', 'rufflet', 'butterfree']];
/** Diamante, Perla, HeartGold, SoulSilver, Negro, Blanco y sus segundas partes: solo se tocan los huecos que siguen llevando el Pokémon de su versión */
function ponerPorHueco(zonas, ov, modo) {
  const out = new Map(), deZona = new Map(zonas.map(z => [z.id, z])), cambiables = [], turno = new Map();
  const ver = (h, i) => (out.get(h.zona) ?? deZona.get(h.zona))?.metodos.find(m => m.clave === h.metodo && (h.temporada == null || m.temporada === h.temporada))?.ranuras?.[i];
  const poner = c => { if (!out.has(c.h.zona)) out.set(c.h.zona, structuredClone(deZona.get(c.h.zona))); ver(c.h, c.i).especie = c.a; c.hecho = true; };
  const cuenta = id => { let n = 0; for (const z of deZona.values()) for (const m of (out.get(z.id) ?? z).metodos) for (const r of m.ranuras ?? []) if (r.especie === id) n++; return n; };
  const yaHay = new Set(ov.soloOtra.filter(id => cuenta(id)));
  for (const h of ov.huecos) h.ranuras.forEach((i, k) => {
    const de = h.par[ov.lado], a = h.par[1 - ov.lado];
    if (ver(h, i)?.especie === de) cambiables.push({ h, i, de, a, k, n: h.ranuras.length });
  });
  if (modo === 'otra') cambiables.forEach(poner);
  else {
    // la mitad de los huecos de cada sitio; si solo hay uno, un sitio sí y otro no. Lo que sale en las dos versiones no se toca
    const solo = new Set(ov.solo);
    for (const c of cambiables) {
      if (yaHay.has(c.a) || !ov.soloOtra.includes(c.a)) continue;
      if (c.n === 1) { const k = `${c.de} ${c.a}`, t = turno.get(k) ?? 0; turno.set(k, t + 1); if (t % 2 === 1) poner(c); } else if (c.k % 2 === 1) poner(c);
    }
    // si alguno se ha quedado fuera, se le da un hueco sin dejar sin sitio a otro
    for (const id of ov.soloOtra) if (!cuenta(id)) { const c = cambiables.find(x => !x.hecho && x.a === id && cuenta(x.de) > 1); if (c) { poner(c); continue; }
      // su único hueco lo ocupa el que solo sale aquí: se usa otro del mismo sitio, de un Pokémon que también salga en otra parte
      const p = cambiables.find(x => !x.hecho && x.a === id); if (!p) continue;
      const rs = (out.get(p.h.zona) ?? deZona.get(p.h.zona)).metodos.find(m => m.clave === p.h.metodo && (p.h.temporada == null || m.temporada === p.h.temporada)).ranuras, i = rs.findLastIndex((r, k) => k !== p.i && cuenta(r.especie) > 1 && !solo.has(r.especie) && !ov.soloOtra.includes(r.especie));
      if (i >= 0) poner({ ...p, i });
      else if (p.h.metodo === 'masiva') for (const m of (out.get(p.h.zona) ?? deZona.get(p.h.zona)).metodos.filter(q => q.clave === 'hierba')) { // v1.87: solo sale en las apariciones masivas, que son de uno: el otro va a la hierba de esa ruta (un 5 o un 10 %)
        const j = [7, 6, 5, 4, 3, 2].find(q => { const e = m.ranuras[q]?.especie; return e && cuenta(e) > 1 && !solo.has(e) && !ov.soloOtra.includes(e); });
        if (j != null) poner({ ...p, i: j, h: { ...p.h, metodo: 'hierba', temporada: m.temporada } });
      }
    }
  }
  return { zonas: [...out.values()], cambiadas: out.size, sinSitio: ov.soloOtra.filter(id => !cuenta(id)) };
}

const ranurasDe = m => m.ranuras ?? [];

/**
 * modo 'dos': los Pokémon de las dos versiones (en cada sitio, la mitad de las ranuras del exclusivo pasan a su pareja;
 * si solo tiene una ranura, se usa otra de un Pokémon repetido del mismo sitio; si no hay repetidos, se alterna entre zonas).
 * modo 'otra': cada exclusivo se cambia por el de la otra versión (el juego queda como la otra versión).
 * Devuelve { zonas (solo las que cambian), cambiadas, sinSitio: [especies de la otra versión que no se pudieron poner] }
 */
export function ponerExclusivos(zonas, ov, modo = 'dos') {
  if (ov.huecos) return ponerPorHueco(zonas, ov, modo);
  // Las parejas que ya tienen el Pokémon de la otra versión en algún sitio se dan por hechas (aplicarlo dos veces no cambia nada)
  const yaHay = new Set(zonas.flatMap(z => z.metodos.flatMap(m => ranurasDe(m).map(x => x.especie))));
  const out = [], puestos = new Set(), turno = new Map(); // turno: sitios de una sola ranura sin repetidos, se alternan entre zonas
  const pt = ov.punto;
  const conPunto = (z, m) => {
    if (!pt) return m;
    const r = ranurasDe(m);
    if (pt.zona.test(z.nombre ?? '') && r.length > pt.ranura && r[pt.ranura].especie === pt.de && !yaHay.has(pt.a)) { puestos.add(pt.a); return { ...m, ranuras: r.map((x, i) => (i === pt.ranura ? { ...x, especie: pt.a } : x)) }; }
    if (modo === 'otra' && r.some(x => x.especie === pt.propio)) return { ...m, ranuras: r.map(x => (x.especie === pt.propio ? { ...x, especie: pt.queda } : x)) };
    return m;
  };
  if (pt && yaHay.has(pt.a)) puestos.add(pt.a);
  for (const z of zonas) {
    let tocada = false;
    const metodos = z.metodos.map(m0 => {
      const m = conPunto(z, m0);
      if (m !== m0) tocada = true;
      const r = ranurasDe(m).map(x => ({ ...x }));
      if (!r.length) return m;
      // especies propias exclusivas en este método, en orden de aparición
      const propias = [...new Set(r.map(x => x.especie).filter(e => ov.mapa.has(e) && (!ov.zonas?.get(e) || ov.zonas.get(e).test(z.nombre ?? '')) && (!ov.metodos?.get(e) || ov.metodos.get(e) === m.clave)))];
      if (!propias.length) return m;
      for (const e of propias) {
        const y = ov.mapa.get(e), idx = r.map((x, i) => (x.especie === e ? i : -1)).filter(i => i >= 0);
        if (modo === 'dos' && yaHay.has(y)) { puestos.add(y); continue; }
        if (modo === 'otra') { for (const i of idx) r[i].especie = y; puestos.add(y); continue; }
        if (idx.length >= 2) { idx.forEach((i, k) => { if (k % 2 === 1) r[i].especie = y; }); puestos.add(y); continue; }
        // Una sola ranura: se usa la última ranura de un Pokémon que tenga varias en este sitio (que no sea exclusivo)
        const cuenta = new Map();
        r.forEach((x, i) => { if (!ov.mapa.has(x.especie) && ![...ov.mapa.values()].includes(x.especie)) cuenta.set(x.especie, [...(cuenta.get(x.especie) ?? []), i]); });
        const rep = [...cuenta.values()].filter(v => v.length >= 2).sort((a, b) => b.length - a.length)[0];
        if (rep) { const i = rep.at(-1); r[i] = { ...r[i], especie: y, nivel_min: r[idx[0]].nivel_min, nivel_max: r[idx[0]].nivel_max }; puestos.add(y); continue; }
        // Sin repetidos (p. ej. la supercaña, con 5 ranuras distintas): un sitio sí y otro no, entre todas las zonas
        const t = turno.get(e) ?? 0; turno.set(e, t + 1);
        if (t % 2 === 1) { r[idx[0]].especie = y; puestos.add(y); }
      }
      if (JSON.stringify(r) === JSON.stringify(ranurasDe(m))) return m;
      tocada = true;
      return { ...m, ranuras: r };
    });
    if (tocada) out.push({ ...z, metodos });
  }
  const sinSitio = [...ov.mapa.values(), ...(pt ? [pt.a] : [])].filter(y => !puestos.has(y));
  return { zonas: out, cambiadas: out.length, sinSitio };
}
