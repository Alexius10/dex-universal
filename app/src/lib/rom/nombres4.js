// Nombres de Pokémon y movimientos de Platino (v1.58). Referencia: pret/pokeplatinum. Van en varios bancos de textos:
// - Pokémon: 412 (nombres), 413 (con el artículo de otros idiomas) y 712, 715 y 716 (listas de la Pokédex, «001  BULBASAUR»).
// - Movimientos: 647, 648 (en mayúsculas) y 0 («¡X usó Lanzallamas!», tres frases por movimiento).
// Las casas de los regalos e intercambios y la elección del inicial llevan nombres escritos en sus frases: también se cambian.
import { abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { ajustarLineas } from './regalos4.js';
import { codificar4 } from './nds.js';

// v1.67: Diamante y Perla (la lista de la Pokédex usa allí los nombres normales)
const BANCOS = {
  pt: { ESP: 412, ESP_LISTAS: [413, 712, 715, 716], CASAS: [360, 126, 159, 74, 97, 180, 643, 370], MOTES: 370, MOV: 647, MOV_MAY: 648 },
  dp: { ESP: 362, ESP_LISTAS: [363], CASAS: [320, 118, 67, 89, 171, 584, 326], MOTES: 326, MOV: 588, MOV_MAY: 589 },
  // v1.76: HeartGold y SoulSilver. Frases del Prof. Elm, Oak, Máximo, Casinos, intercambios, préstamos y combates fijos
  hgss: { ESP: 237, ESP_LISTAS: [238, 817, 820, 821], CASAS: [190, 451, 603, 509, 537, 562, 596, 608, 634, 606, 344, 345, 463, 535, 47, 388, 576, 200, 57, 58, 60, 61, 113, 124, 125, 130, 148, 149, 150, 341, 346, 347, 348, 351, 363, 399, 460, 464, 483, 572, 615, 625, 626, 628], MOTES: 200, MOV: 750, MOV_MAY: 751, FRASES: 3 },
};
const  LARGO_ESP = 10, LARGO_MOV = 12, ANCHO_MOV = 72;
const sinFin = c => (c.at(-1) === 0xffff ? c.slice(0, -1) : c);
const letra = c => (c >= 0x12b && c <= 0x15e) || (c >= 0x15f && c <= 0x19e);
/** Cambia un nombre entero (no un trozo de otra palabra). Dentro de las frases, un espacio del nombre puede ser un salto de línea */
function cambiar(c, de, a) {
  const r = []; let hay = false;
  for (let i = 0; i < c.length;) {
    if (de.every((v, k) => c[i + k] === v || (v === 0x1de && c[i + k] === 0xe000)) && !letra(c[i - 1] ?? 0) && !letra(c[i + de.length] ?? 0)) { r.push(...a); i += de.length; hay = true; } else r.push(c[i++]);
  }
  return hay ? r : null;
}
function codigo(nombre, largo) {
  const n = nombre.trim();
  if (!n || [...n].length > largo) throw new Error(`el nombre debe tener entre 1 y ${largo} letras`);
  const c = codificar4(n);
  if (!c) throw new Error('el nombre tiene letras que el juego no puede escribir');
  return c;
}

/** especies y movimientos: [{ n (número en el juego), antes, nombre }]. textos: { banco, poner, ancho } */
export function escribirNombres4(textos, especies, movimientos, juego = 'pt') {
  const { ESP, ESP_LISTAS, CASAS, MOTES, MOV, MOV_MAY, FRASES = 0 } = BANCOS[juego];
  const cambios = [], noAplicados = [], abiertos = new Map();
  const banco = k => { if (!abiertos.has(k)) abiertos.set(k, abrirTextos4(textos.banco(k))); return abiertos.get(k).l; };
  const pares = [];
  for (const x of especies) try {
    const viejo = sinFin(banco(ESP)[x.n]), nuevo = codigo(x.nombre.toUpperCase(), LARGO_ESP);
    banco(ESP)[x.n] = [...nuevo, 0xffff];
    for (const k of ESP_LISTAS) { const l = banco(k); if (l[x.n]) l[x.n] = cambiar(l[x.n], viejo, nuevo) ?? l[x.n]; }
    pares.push([viejo, nuevo]); cambios.push(`${x.antes} → ${x.nombre}: nombre`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  if (pares.length) {
    // Todos a la vez, para que intercambiar dos nombres salga bien
    for (const k of CASAS) {
      const l = banco(k);
      l.forEach((c, i) => {
        let r = c, marcas = [], hay = false;
        pares.forEach(([de, a], j) => { const y = cambiar(r, de, [0xd000 + j]); if (y) { r = y; marcas[j] = a; hay = true; } });
        if (hay) { r = r.flatMap(v => (v >= 0xd000 && v < 0xd000 + pares.length ? marcas[v - 0xd000] : [v])); l[i] = k === MOTES ? r : ajustarLineas(r, textos.ancho); }
      });
    }
  }
  for (const x of movimientos) try {
    const viejo = sinFin(banco(MOV)[x.n]), nuevo = codigo(x.nombre, LARGO_MOV), may = codigo(x.nombre.toUpperCase(), LARGO_MOV);
    if (nuevo.reduce((t, c) => t + textos.ancho(c), 0) > ANCHO_MOV + 6) throw new Error('el nombre es demasiado ancho para las pantallas del juego');
    banco(MOV)[x.n] = [...nuevo, 0xffff]; banco(MOV_MAY)[x.n] = [...may, 0xffff];
    const f = banco(FRASES);
    for (let v = 0; v < 3; v++) { const i = 3 * x.n + v; if (f[i]) f[i] = cambiar(f[i], viejo, nuevo) ?? f[i]; }
    cambios.push(`${x.antes} → ${x.nombre}: nombre`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  for (const [k, t] of abiertos) textos.poner(k, cerrarTextos4(t));
  return { cambios, noAplicados };
}
