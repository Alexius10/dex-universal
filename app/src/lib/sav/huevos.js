// v2.05: «Llenar cajas de huevos». Cada Huevo sale con la especie, la habilidad, la naturaleza, el sexo y los IV al azar, y con los ciclos de
// eclosión al mínimo. Los datos de las especies son los del juego o el hack cargado.
// Lo que lleva un Huevo de verdad (comprobado con uno creado por Pokémon Negro): marca de Huevo y de mote en la palabra de los IV, mote
// «Huevo», ciclos en el byte de la amistad, nivel 1 sin experiencia, fecha y lugar en que se recibió, y nada en los de la captura.
import { LEGENDARIOS, entraLeg } from '../dificultad.js';
import { generarPID, umbralGenero, expParaNivel, wr16, wr32 } from './pk5.js';
import { numEn } from './pk3.js';

const IV = 6, LUGAR_GUARDERIA5 = 60002;
// Especies con varios aspectos que no cambian más que por cómo nacen: índice de las formas que pueden tocar
const ASPECTOS = { 201: 28, 412: 3, 422: 2, 550: 2 };
const MOTE = { 1: 'タマゴ', 3: 'Œuf', 4: 'Uovo', 5: 'Ei', 8: '알' }; // español e inglés (muchas ROM en español son la inglesa traducida): «Huevo»

/** Especies que pueden salir. base: el juego oficial, que es quien dice cuáles son la primera etapa (un hack puede traer evoluciones al azar) */
export function especiesHuevo(p, base, { leg = [], evolucionados = false, max = 649, gen } = {}) {
  const deOtra = new Set(base.especies.flatMap(e => (e.evoluciones ?? []).map(v => v.a)));
  return p.especies.filter(e => { const n = numEn(e, gen); return !e.forma_de && n >= 1 && n <= max && e.stats && (evolucionados || !deOtra.has(e.id)) && entraLeg(e.numero, leg); });
}
const alReves = o => new Map(Object.entries(o).map(([k, v]) => [v, Number(k)]));

/**
 * Lista de cajas; cada caja, una lista de 30 Huevos { especie, forma, habilidad, habOculta, bitHab, naturaleza, genero, iv, movimientos, pp, variocolor }.
 * hab: 'azar' (cualquiera del juego), 'propia' (una de las suyas) o, v2.08, 'ausente' (Ausente hasta que evolucionen; con finalPropia, los que no evolucionan llevan una de las suyas). vario: un variocolor, y solo uno, en cada caja.
 */
export function sortearHuevos({ p, base, mapa, cajas, porCaja = 30, leg = [], evolucionados = false, hab = 'azar', finalPropia = false, vario = true, gen, azar = Math.random }) {
  const pool = especiesHuevo(p, base, { leg, evolucionados, gen }), nvHuevo = gen === 3 ? 5 : 1; // en 3.ª nacen a nivel 5
  if (!pool.length) throw new Error('No hay ningún Pokémon que pueda salir con lo que has marcado.');
  const de = n => Math.floor(azar() * n), movs = alReves(mapa.movimientos), habs = alReves(mapa.habilidades), ppDe = new Map(p.movimientos.map(m => [m.id, m.pp ?? 0]));
  const todas = p.habilidades.map(h => habs.get(h.id)).filter(Boolean);
  // No se repite especie hasta que han salido todas
  let bolsa = []; const saca = () => { if (!bolsa.length) { bolsa = [...pool]; for (let i = bolsa.length - 1; i > 0; i--) { const j = de(i + 1); [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]]; } } return bolsa.pop(); };
  return Array.from({ length: cajas }, () => {
    const brillo = vario ? de(porCaja) : -1;
    return Array.from({ length: porCaja }, (_, i) => {
      const e = saca(), nv1 = [];
      for (const [lv, id] of e.aprendizaje?.nivel ?? []) if (lv <= nvHuevo && movs.has(id) && !nv1.includes(id)) nv1.push(id);
      if (!nv1.length) { const x = (e.aprendizaje?.nivel ?? []).find(m => movs.has(m[1])); if (x) nv1.push(x[1]); } // un hack puede no darle ninguno al nivel 1
      const mv = nv1.slice(-4), umbral = umbralGenero(e.ratio_hembra);
      const genero = umbral === 255 ? null : umbral === 254 ? 'hembra' : umbral === 0 ? 'macho' : de(256) < umbral ? 'hembra' : 'macho';
      const suyas = (e.habilidades ?? []).filter(h => habs.has(h.id)), normales = suyas.filter(h => !h.oculta), ausente = hab === 'ausente' && !(finalPropia && !e.evoluciones?.length) ? habs.get('truant') : 0, s = !ausente && (hab !== 'azar' || !todas.length) ? suyas[de(suyas.length)] : null;
      return { especie: numEn(e, gen), id: e.id, exp5: expParaNivel(e.crecimiento, 5), dosHabs: normales.length > 1, forma: ASPECTOS[e.numero] ? de(ASPECTOS[e.numero]) : 0, umbral, genero, naturaleza: de(25), iv: Array.from({ length: IV }, () => de(32)),
        habilidad: ausente || (s ? habs.get(s.id) : todas.length ? todas[de(todas.length)] : 0), habOculta: !!s?.oculta, bitHab: s && !s.oculta ? Math.max(0, normales.indexOf(s)) & 1 : de(2),
        movimientos: mv.map(id => movs.get(id)), pp: mv.map(id => ppDe.get(id) ?? 0), variocolor: i === brillo };
    });
  });
}

/** Huevo de 5.ª generación, descifrado (136 bytes). ent: { tid, sid, idioma, version, chica, nombreCrudo } de la partida */
export function huevoPK5(h, ent, fecha = new Date()) {
  const d = new Uint8Array(136);
  wr32(d, 0, generarPID({ tid: ent.tid, sid: ent.sid, variocolor: h.variocolor, umbral: h.umbral, genero: h.genero, bitHab: h.bitHab }));
  wr16(d, 0x08, h.especie); wr16(d, 0x0c, ent.tid); wr16(d, 0x0e, ent.sid);
  d[0x14] = 1; d[0x15] = h.habilidad; d[0x17] = ent.idioma; // 0x14: ciclos que le quedan
  h.movimientos.forEach((m, i) => { wr16(d, 0x28 + i * 2, m); d[0x30 + i] = h.pp[i]; });
  let w = 0; h.iv.forEach((v, i) => { w |= v << (5 * i); }); wr32(d, 0x38, (w | 0xc0000000) >>> 0);
  d[0x40] = (h.genero === 'hembra' ? 2 : 0) | (h.genero == null ? 4 : 0) | (h.forma << 3); d[0x41] = h.naturaleza; d[0x42] = h.habOculta ? 1 : 0;
  const t = [...(MOTE[ent.idioma] ?? 'Huevo')].map(c => c.charCodeAt(0)); for (let i = 0; i < 11; i++) wr16(d, 0x48 + i * 2, t[i] ?? 0xffff);
  d[0x5f] = ent.version; d.set(ent.nombreCrudo.subarray(0, 16), 0x68);
  d[0x78] = Math.max(0, Math.min(99, fecha.getFullYear() - 2000)); d[0x79] = fecha.getMonth() + 1; d[0x7a] = fecha.getDate();
  wr16(d, 0x7e, LUGAR_GUARDERIA5); d[0x83] = 4; d[0x84] = 1 | (ent.chica ? 0x80 : 0);
  return d;
}
export const hayLegendarios = (p, ids) => p.especies.some(e => LEGENDARIOS.has(e.numero) && ids.has(e.numero));
