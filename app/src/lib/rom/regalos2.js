// Pokémon iniciales y regalos de Cristal (scripts del juego, pret/pokecrystal):
// - givepoke = 0x2D, especie, nivel, objeto, entrenador (0/1); giveegg = 0x2E, especie, nivel.
// - En la elección de inicial, antes del givepoke van pokepic (0x56, especie), cry (0x84, especie u16) y
//   getmonname (0x40, especie, búfer): se cambian también para que la imagen y el grito coincidan.
// Solo se incluyen los regalos cuyo script se ha encontrado exactamente; los que da el código del juego
// (Shuckle, Huevo Raro) y el Spearow de Kenya (su recado depende de la especie) no se tocan.

const REGALOS = [
  { id: 'cr-inicial-1', nombre: 'Inicial: la Poké Ball de la izquierda (Cyndaquil)', firma: [0x2d, 0x9b, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-inicial-2', nombre: 'Inicial: la Poké Ball del centro (Totodile)', firma: [0x2d, 0x9e, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-inicial-3', nombre: 'Inicial: la Poké Ball de la derecha (Chikorita)', firma: [0x2d, 0x98, 0x05, 0xad, 0x00], inicial: true },
  { id: 'cr-huevo-togepi', nombre: 'Huevo del Sr. Pokémon (Togepi)', firma: [0x2e, 0xaf, 0x05], huevo: true },
  { id: 'cr-regalo-eevee', nombre: 'Eevee de Bill (Ciudad Trigal)', firma: [0x86, 0x2d, 0x85, 0x14, 0x00, 0x00], desp: 1 },
  { id: 'cr-regalo-tyrogue', nombre: 'Tyrogue del Rey Karateka (Mt. Mortero)', firma: [0x86, 0x2d, 0xec, 0x0a, 0x00, 0x00], desp: 1 },
  { id: 'cr-regalo-dratini', nombre: 'Dratini de la Guarida Dragón', firma: [0x86, 0x2d, 0x93, 0x0f, 0x00, 0x00], desp: 1 },
];

function buscar(d, firma) {
  const out = [];
  for (let i = 0; i + firma.length <= d.length; i++) {
    let ok = true;
    for (let k = 0; k < firma.length && ok; k++) ok = d[i + k] === firma[k];
    if (ok) out.push(i);
  }
  return out;
}

/** Posiciones de cada regalo (solo los que aparecen exactamente una vez) */
export function localizarRegalos2(d) {
  const r = [];
  for (const g of REGALOS) {
    const h = buscar(d, g.firma);
    if (h.length !== 1) continue;
    const o = h[0] + (g.desp ?? 0);
    // Referencias a la especie en la escena de elección del inicial (pokepic, cry, getmonname), hasta 80 bytes antes
    const refs = [];
    if (g.inicial) {
      const sp = d[o + 1];
      for (let i = o - 80; i < o; i++) {
        if (d[i] === 0x56 && d[i + 1] === sp) refs.push(i + 1);
        else if ((d[i] === 0x84 || d[i] === 0x40) && d[i + 1] === sp && d[i + 2] === 0x00) refs.push(i + 1);
      }
    }
    r.push({ ...g, o, refs });
  }
  return r;
}

export function leerRegalos2(d, { especie, objeto }) {
  return localizarRegalos2(d).map(g => ({
    id: g.id, nombre: g.nombre, especie: especie(d[g.o + 1]), nivel: d[g.o + 2],
    ...(g.huevo ? { huevo: true } : { objeto: d[g.o + 3] ? objeto(d[g.o + 3]) : null }),
    ...(g.inicial ? { inicial: true } : {}),
  }));
}

export function escribirRegalos2(d, poner, base, editado, { ixEsp, ixObj }) {
  const cambios = [], noAplicados = [];
  const pos = new Map(localizarRegalos2(d).map(g => [g.id, g]));
  const bR = new Map((base ?? []).map(x => [x.id, x]));
  for (const x of editado ?? []) {
    const b = bR.get(x.id), g = pos.get(x.id);
    if (!b || !g) { noAplicados.push(`${x.nombre}: no se encuentra en la ROM.`); continue; }
    if (JSON.stringify(b) === JSON.stringify(x)) continue;
    try {
      const sp = ixEsp(x.especie);
      if (!(sp >= 1 && sp <= 251)) throw new Error(`«${x.especie}» no existe en Cristal`);
      if (!(Number.isInteger(x.nivel) && x.nivel >= 1 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 1 y 100');
      poner(g.o + 1, [sp, x.nivel]);
      if (!g.huevo) { const it = x.objeto ? ixObj(x.objeto) : 0; if (it == null || it > 254) throw new Error(`el objeto «${x.objeto}» no existe en Cristal`); poner(g.o + 3, [it]); }
      for (const q of g.refs) poner(q, [sp]);
      cambios.push(`${x.nombre}: cambiado`);
    } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}
