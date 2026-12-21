// Iniciales y regalos de Rojo Fuego (v0.99, fase 4 del paso a otros juegos). Scripts de FRLG (pret/pokefirered):
// - givemon = 0x79, especie u16 (o variable 0x40xx), nivel, objeto u16, 9 bytes más; giveegg = 0x7A, especie u16.
// - setvar = 0x16 var u16 valor u16; showmonpic = 0x75 especie u16 x y; bufferspeciesname = 0x7D búfer especie u16;
//   loadword 0 = 0x0F 0x00 puntero (texto que se enseña después).
// Iniciales: cada Poké Ball pone 0x4002 = su especie y 0x4003 = la que se lleva el rival; el givemon usa 0x4002 y el nivel es
// común a los tres. Hitmonlee/Hitmonchan: igual con 0x4001 y showmonpic; nivel común. Los textos que nombran al Pokémon
// (elección de inicial y del Dojo) se escriben de nuevo en espacio libre si cambia la especie.
// Las posiciones se guardan en una tabla («FRGL3») para poder volver a editarlos en un hack sobre otro.

const _ = null;
const PTR = 0x08000000;
const MARCA = [0x46, 0x52, 0x47, 0x4c, 0x33]; // FRGL3

function todos(d, p, desde = 0, hasta = d.length) {
  const r = [];
  fuera: for (let i = desde; i <= hasta - p.length; i++) {
    for (let j = 0; j < p.length; j++) if (p[j] != null && d[i + j] !== p[j]) continue fuera;
    r.push(i);
  }
  return r;
}
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const lo = v => v & 255, hi = v => v >> 8;
const Z9 = [0, 0, 0, 0, 0, 0, 0, 0, 0];

// Cada regalo: firma (bytes originales) y, relativo a ella: esp (posiciones de u16 de la especie), nivel, objeto, texto (puntero
// del texto a reescribir) y la clase de texto. Los iniciales se completan aparte (rival y textos).
const sp = s => [lo(s), hi(s)];
const REG = [
  { id: 'fr-inicial-1', nombre: 'Inicial: Bulbasaur (Poké Ball de la planta)', inicial: 0, firma: [0x16, 0x01, 0x40, 0, 0, 0x16, 0x02, 0x40, ...sp(1), 0x16, 0x03, 0x40, ...sp(4), 0x16, 0x04, 0x40, 7, 0], esp: [8] },
  { id: 'fr-inicial-2', nombre: 'Inicial: Squirtle (Poké Ball del agua)', inicial: 1, firma: [0x16, 0x01, 0x40, 1, 0, 0x16, 0x02, 0x40, ...sp(7), 0x16, 0x03, 0x40, ...sp(1), 0x16, 0x04, 0x40, 5, 0], esp: [8] },
  { id: 'fr-inicial-3', nombre: 'Inicial: Charmander (Poké Ball del fuego)', inicial: 2, firma: [0x16, 0x01, 0x40, 2, 0, 0x16, 0x02, 0x40, ...sp(4), 0x16, 0x03, 0x40, ...sp(7), 0x16, 0x04, 0x40, 6, 0], esp: [8] },
  { id: 'fr-regalo-magikarp', nombre: 'Magikarp del vendedor (Centro Pokémon de la Ruta 4)', firma: [0x16, 0x01, 0x40, ...sp(129), 0x79, ...sp(129), 5, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'fr-regalo-eevee', nombre: 'Eevee de la Mansión Azulona', firma: [0x16, 0x01, 0x40, ...sp(133), 0x79, ...sp(133), 25, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'fr-regalo-lapras', nombre: 'Lapras de Silph S.A.', firma: [0x16, 0x01, 0x40, ...sp(131), 0x79, ...sp(131), 25, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'fr-regalo-hitmonlee', nombre: 'Hitmonlee del Dojo Karate (Ciudad Azafrán)', dojo: true, firma: [0x75, ...sp(106), 0x0a, 0x03, 0x16, 0x01, 0x40, ...sp(106), 0x4f, 0x05, 0x00, _, _, _, _, 0x51, 0x00, 0x00, 0xc7, 0x00, 0x0f, 0x00], esp: [1, 8], texto: 24 },
  { id: 'fr-regalo-hitmonchan', nombre: 'Hitmonchan del Dojo Karate (Ciudad Azafrán)', dojo: true, firma: [0x75, ...sp(107), 0x0a, 0x03, 0x16, 0x01, 0x40, ...sp(107), 0x4f, 0x05, 0x00, _, _, _, _, 0x51, 0x00, 0x00, 0xc7, 0x00, 0x0f, 0x00], esp: [1, 8], texto: 24 },
  { id: 'fr-fosil-omanyte', nombre: 'Omanyte del Fósil Hélix (Isla Canela)', firma: [0x16, 0x01, 0x40, ...sp(138), 0x7d, 0x00, ...sp(138), 0x0f, 0x00, _, _, _, _, 0x09, 0x04, 0x79, ...sp(138), 5, 0, 0, ...Z9], esp: [3, 7, 18], nivel: 20, objeto: 21 },
  { id: 'fr-fosil-kabuto', nombre: 'Kabuto del Fósil Domo (Isla Canela)', firma: [0x16, 0x01, 0x40, ...sp(140), 0x7d, 0x00, ...sp(140), 0x0f, 0x00, _, _, _, _, 0x09, 0x04, 0x79, ...sp(140), 5, 0, 0, ...Z9], esp: [3, 7, 18], nivel: 20, objeto: 21 },
  { id: 'fr-fosil-aerodactyl', nombre: 'Aerodactyl del Ámbar Viejo (Isla Canela)', firma: [0x16, 0x01, 0x40, ...sp(142), 0x7d, 0x00, ...sp(142), 0x0f, 0x00, _, _, _, _, 0x09, 0x04, 0x79, ...sp(142), 5, 0, 0, ...Z9], esp: [3, 7, 18], nivel: 20, objeto: 21 },
  { id: 'fr-huevo-togepi', nombre: 'Huevo de Togepi (Islas Sete)', huevo: true, firma: [0x29, 0xda, 0x02, 0x7a, ...sp(175), 0xc7, 0x03], esp: [4] },
  // v1.30: Esmeralda. Iniciales: tabla sStarterMon del código (u16 × 3) y nivel común en CB2_GiveStarter (movs r1,#5)
  { id: 'e-inicial-1', nombre: 'Inicial: Treecko (bolsa del Prof. Abedul)', inicialE: 0, firma: [...sp(277), ...sp(280), ...sp(283)], esp: [0] },
  { id: 'e-inicial-2', nombre: 'Inicial: Torchic (bolsa del Prof. Abedul)', inicialE: 1, firma: [...sp(277), ...sp(280), ...sp(283)], esp: [2] },
  { id: 'e-inicial-3', nombre: 'Inicial: Mudkip (bolsa del Prof. Abedul)', inicialE: 2, firma: [...sp(277), ...sp(280), ...sp(283)], esp: [4] },
  { id: 'e-regalo-castform', nombre: 'Castform del Instituto Meteorológico (Ruta 119)', firma: [0x16, 0x01, 0x40, ...sp(385), 0x79, ...sp(385), 25, _, _, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-fosil-lileep', nombre: 'Lileep del Fósil Raíz (Devon S.A., Ciudad Férrica)', firma: [0x16, 0x01, 0x40, ...sp(388), 0x79, ...sp(388), 20, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-fosil-anorith', nombre: 'Anorith del Fósil Garra (Devon S.A., Ciudad Férrica)', firma: [0x16, 0x01, 0x40, ...sp(390), 0x79, ...sp(390), 20, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-regalo-beldum', nombre: 'Beldum de la casa de Máximo (Ciudad Algaria)', firma: [0x16, 0x01, 0x40, ...sp(398), 0x79, ...sp(398), 5, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-johto-chikorita', nombre: 'Chikorita del Prof. Abedul (tras la Pokédex de Hoenn)', firma: [0x16, 0x01, 0x40, ...sp(152), 0x79, ...sp(152), 5, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-johto-cyndaquil', nombre: 'Cyndaquil del Prof. Abedul (tras la Pokédex de Hoenn)', firma: [0x16, 0x01, 0x40, ...sp(155), 0x79, ...sp(155), 5, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-johto-totodile', nombre: 'Totodile del Prof. Abedul (tras la Pokédex de Hoenn)', firma: [0x16, 0x01, 0x40, ...sp(158), 0x79, ...sp(158), 5, 0, 0, ...Z9], esp: [3, 6], nivel: 8, objeto: 9 },
  { id: 'e-huevo-wynaut', nombre: 'Huevo de Wynaut (Pueblo Lavacalda)', huevo: true, firma: [0x7a, ...sp(360), 0x6c], esp: [1] },
  // v1.37: Rubí/Zafiro (pret/pokeruby): el givemon va sin «setvar 0x4001» delante. Se usan solo si no está el de Esmeralda
  // (su firma está dentro de la de Esmeralda).
  { id: 'rs-regalo-castform', alt: 'e-regalo-castform', nombre: 'Castform del Instituto Meteorológico (Ruta 119)', firma: [0x79, ...sp(385), 25, _, _, ...Z9], esp: [1], nivel: 3, objeto: 4 },
  { id: 'rs-fosil-lileep', alt: 'e-fosil-lileep', nombre: 'Lileep del Fósil Raíz (Devon S.A., Ciudad Férrica)', firma: [0x79, ...sp(388), 20, 0, 0, ...Z9], esp: [1], nivel: 3, objeto: 4 },
  { id: 'rs-fosil-anorith', alt: 'e-fosil-anorith', nombre: 'Anorith del Fósil Garra (Devon S.A., Ciudad Férrica)', firma: [0x79, ...sp(390), 20, 0, 0, ...Z9], esp: [1], nivel: 3, objeto: 4 },
  { id: 'rs-regalo-beldum', alt: 'e-regalo-beldum', nombre: 'Beldum de la casa de Máximo (Ciudad Algaria)', firma: [0x79, ...sp(398), 5, 0, 0, ...Z9], esp: [1], nivel: 3, objeto: 4 },
];
// Esmeralda: nivel de los iniciales tras «bl GetStarterPokemon» (lsls, lsrs, movs r1,#0, str ×2, movs r1,#nivel)
const NIVEL_INI_E = [0x00, 0x04, 0x00, 0x0c, 0x00, 0x21, 0x00, 0x91, 0x01, 0x91, _, 0x21];
// Partes comunes: nivel de los iniciales (givemon 0x4002) y del Dojo (givemon 0x4001 tras dos «waitmovement»)
const NIVEL_INI = [0x29, 0x91, 0x02, 0x79, 0x02, 0x40, _, 0, 0, ...Z9];
const NIVEL_DOJO = [0x76, 0x6c, 0x02, 0x76, 0x79, 0x01, 0x40, _, 0, 0, ...Z9];
// Confirmación del inicial: según 0x4001 (0, 1, 2) salta a un bloque que carga su texto
const CONF_INI = [0x75, 0x02, 0x40, 0x0a, 0x03, 0xc7, 0x00, 0x21, 0x01, 0x40, 0x00, 0x00, 0x06, 0x01, _, _, _, _, 0x21, 0x01, 0x40, 0x01, 0x00, 0x06, 0x01, _, _, _, _, 0x21, 0x01, 0x40, 0x02, 0x00, 0x06, 0x01, _, _, _, _];

function tablaGuardada(d) {
  const h = todos(d, MARCA);
  if (h.length !== 1) return null;
  let q = h[0] + MARCA.length;
  const n = d[q++], r = {};
  for (let k = 0; k < n; k++) {
    const g = REG[d[q++]], m = d[q++], o = {};
    if (!g) return null;
    for (let j = 0; j < m; j++) { const clave = ['esp', 'nivel', 'objeto', 'texto', 'rival'][d[q++]]; const c = d[q++], l = []; for (let t = 0; t < c; t++) { l.push(u32(d, q)); q += 4; } o[clave] = l; }
    r[g.id] = { ...g, pos: o };
  }
  return { r, sitio: h[0] };
}

/** { id: { ...regalo, pos: { esp: [], nivel: [], objeto: [], texto: [], rival: [] } } } */
export function localizarRegalos3(d) {
  const t = tablaGuardada(d);
  if (t) return t.r;
  const r = {};
  const ini = [];
  for (const g of REG) {
    if (g.alt && r[g.alt]) continue;
    const h = todos(d, g.firma);
    if (h.length !== 1) continue;
    const o = h[0], pos = { esp: g.esp.map(x => o + x) };
    if (g.nivel != null) pos.nivel = [o + g.nivel];
    if (g.objeto != null) pos.objeto = [o + g.objeto];
    if (g.texto != null) pos.texto = [o + g.texto];
    if (g.huevo) for (let i = o + 6; i < o + 64; i++) if (d[i] === 0x7d && u16(d, i + 2) === u16(d, o + 4)) pos.esp.push(i + 2);
    r[g.id] = { ...g, pos, o };
    if (g.inicial != null) ini.push(r[g.id]);
  }
  // Iniciales: nivel común, rival (0x4003 = la especie de esta Poké Ball en el script de otra) y textos de confirmación
  if (ini.length === 3) {
    const nv = todos(d, NIVEL_INI), cf = todos(d, CONF_INI);
    if (nv.length === 1) for (const g of ini) g.pos.nivel = [nv[0] + 6];
    for (const g of ini) {
      const s = u16(d, g.pos.esp[0]);
      g.pos.rival = ini.filter(x => x !== g && u16(d, x.o + 13) === s).map(x => x.o + 13);
    }
    if (cf.length === 1) {
      ini.forEach(g => {
        const p = u32(d, cf[0] + 14 + g.inicial * 11) - PTR;
        if (p > 0 && p < d.length - 6 && d[p] === 0x0f && d[p + 1] === 0x00) g.pos.texto = [p + 2];
      });
    }
  }
  // Esmeralda: los tres iniciales comparten la firma (la tabla); nivel común
  const iniE = Object.values(r).filter(g => g.inicialE != null);
  if (iniE.length === 3) { const nv = todos(d, NIVEL_INI_E, 0x80000, 0x200000); if (nv.length === 1) for (const g of iniE) g.pos.nivel = [nv[0] + 10]; }
  const dj = todos(d, NIVEL_DOJO);
  if (dj.length === 1) for (const g of Object.values(r)) if (g.dojo) g.pos.nivel = [dj[0] + 7];
  return r;
}

export function leerRegalos3(d, { especie, objeto }) {
  const L = localizarRegalos3(d);
  return REG.filter(g => L[g.id]).map(g => {
    const x = L[g.id];
    return {
      id: g.id, nombre: g.nombre, especie: especie(u16(d, x.pos.esp[0])), nivel: x.pos.nivel ? d[x.pos.nivel[0]] : 5,
      ...(g.huevo ? { huevo: true } : { objeto: x.pos.objeto && u16(d, x.pos.objeto[0]) ? objeto(u16(d, x.pos.objeto[0])) : null }),
      ...(g.inicial != null || g.inicialE != null ? { inicial: true } : {}),
      ...(g.inicialE != null ? { sin_objeto: true } : {}), // v1.30: estos iniciales no pueden llevar objeto
      ...(!x.pos.nivel ? { sin_nivel: true } : {}),
      ...(g.inicial != null || g.inicialE != null || g.dojo ? { nivel_comun: g.inicial != null || g.inicialE != null ? 'iniciales' : 'dojo' } : {}),
    };
  });
}

/** hecho: { reservar(n) → offset, codificar(texto) → bytes, nombre(id) → nombre en mayúsculas, tipo(id) → tipo en mayúsculas } */
export function escribirRegalos3(d, poner, base, editado, { ixEsp, ixObj, reservar, codificar, nombre, tipo }) {
  const cambios = [], noAplicados = [];
  const L = localizarRegalos3(d);
  const bR = new Map((base ?? []).map(x => [x.id, x]));
  const cambia = (editado ?? []).filter(x => { const b = bR.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (!cambia.length) return { cambios, noAplicados };
  // Tabla para releer (antes de cambiar nada)
  if (!tablaGuardada(d) && Object.keys(L).length) {
    const t = [...MARCA, Object.keys(L).length];
    for (const g of Object.values(L)) {
      const claves = ['esp', 'nivel', 'objeto', 'texto', 'rival'].filter(k => g.pos[k]?.length);
      t.push(REG.findIndex(x => x.id === g.id), claves.length);
      for (const k of claves) { t.push(['esp', 'nivel', 'objeto', 'texto', 'rival'].indexOf(k), g.pos[k].length); for (const v of g.pos[k]) t.push(v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24); }
    }
    try { poner(reservar(t.length), t); } catch { /* sin espacio: solo se pierde poder releerlos */ }
  }
  // Niveles comunes: si los del grupo no coinciden, gana el que se haya cambiado
  const nivelComun = {};
  for (const x of cambia) { const g = L[x.id], b = bR.get(x.id); if (g && (g.inicial != null || g.inicialE != null || g.dojo) && x.nivel !== b.nivel) nivelComun[g.inicial != null || g.inicialE != null ? 'i' : 'd'] = x.nivel; }
  for (const x of cambia) {
    const g = L[x.id], b = bR.get(x.id);
    if (!g) { noAplicados.push(`${x.nombre}: no se encuentra en la ROM.`); continue; }
    try {
      const s = ixEsp(x.especie);
      if (!(s >= 1 && s <= 411)) throw new Error(`«${x.especie}» no existe en este juego`);
      if (x.nivel !== b.nivel) {
        if (!g.pos.nivel) throw new Error('el nivel de este regalo no se puede cambiar');
        if (!(Number.isInteger(x.nivel) && x.nivel >= 1 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 1 y 100');
        const nv = g.inicial != null || g.inicialE != null ? nivelComun.i : g.dojo ? nivelComun.d : x.nivel;
        for (const q of g.pos.nivel) poner(q, [nv]);
        if (nv !== x.nivel) noAplicados.push(`${x.nombre}: comparte nivel con ${g.inicial != null || g.inicialE != null ? 'los otros iniciales' : 'el otro Pokémon del Dojo'}; se queda en ${nv}.`);
      }
      if (x.especie !== b.especie) {
        for (const q of g.pos.esp) poner(q, [lo(s), hi(s)]);
        for (const q of g.pos.rival ?? []) poner(q, [lo(s), hi(s)]);
        if (g.pos.texto?.length) {
          const N = nombre(x.especie), T = tipo(x.especie);
          const bytes = g.inicial != null
            ? [...codificar(`¡Así que ${N}!`), 0xfb, ...codificar('Bueno, '), 0xfd, 0x01, ...codificar(', entonces ¿quieres'), 0xfe, ...codificar(`el POKéMON tipo ${T} ${N}?`), 0xff]
            : [...codificar('¿Quieres a'), 0xfe, ...codificar(`${N}?`), 0xff];
          const q = reservar(bytes.length);
          poner(q, bytes);
          for (const p of g.pos.texto) poner(p, [lo(q), (q >> 8) & 255, (q >> 16) & 255, 0x08]);
        }
      }
      if (!g.huevo && (x.objeto ?? null) !== (b.objeto ?? null)) {
        if (g.inicialE != null) throw new Error('estos iniciales no pueden llevar objeto');
        if (!g.pos.objeto) throw new Error('a este regalo no se le puede poner objeto');
        const it = x.objeto ? ixObj(x.objeto) : 0;
        if (it == null) throw new Error(`el objeto «${x.objeto}» no existe en este juego`);
        poner(g.pos.objeto[0], [lo(it), hi(it)]);
      }
      cambios.push(`${x.nombre}: cambiado`);
    } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}
