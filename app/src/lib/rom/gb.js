// ROMs de Game Boy / Game Boy Color (1.ª gen: Rojo/Azul/Amarillo; 2.ª gen: Oro/Plata/Cristal).
// No hay sistema de archivos ni posiciones iguales entre idiomas: las tablas se localizan buscando datos conocidos
// (Bulbasaur, Destructor, la lista de MT…). Los datos de evolución y movimientos por nivel van en un bloque por especie
// apuntado por una tabla de punteros de 16 bits dentro de su banco de 16 KB.

import { localizarVario2, leerVario2, escribirVario2, textoVario } from './variocolor.js';
import { buscarFirma as buscar } from './buscar.js';
import { leerSalvajes2, escribirSalvajes2, localizar2, nombresLugares } from './salvajes2.js';
import { leerObjetos2, escribirObjetos2, atributosObjetos2 } from './objetos2.js';
import { leerRegalos2, escribirRegalos2 } from './regalos2.js';
import { esGen2, ram2 } from './familia2.js';
import { trasladarEvo2 } from './evoluciones2.js';
import { leerEncuentros2, localizarEncuentros2, escribirEncuentros2 } from './encuentros2.js';
import { leerEntrenadores2, escribirEntrenadores2 } from './entrenadores2.js';
import { localizarCategorias2, leerCategorias2, escribirCategorias2 } from './categorias2.js';
import { localizarMochila2, escribirMochila2, localizarCorrer2, leerCorrer2, escribirCorrer2, localizarMT2, leerMT2, escribirMT2, localizarAtributos2, leerJefes2, escribirJefes2, localizarTexto2, leerTexto2, escribirTexto2, localizarObediencia2, leerObediencia2, escribirObediencia2, localizarBotiquin2, leerBotiquin2, escribirBotiquin2, localizarMO2, leerMO2, escribirMO2 } from './mejoras2.js';
import { localizarRepelente2, leerRepelente2, escribirRepelente2 } from './repelente2.js';
import { localizarRecordador2, leerRecordador2, escribirRecordador2, RECORDADOR_IDX } from './recordador2.js';
import { localizarNivelMax2, leerNivelMax2, escribirNivelMax2, carameloInfinito2 } from './nivelmax2.js';
import { calcularHitos, hitoDeRom } from '../nivelmax.js';

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const BANCO = 0x4000;

// ---- Tabla de caracteres (versiones occidentales; acentos de las versiones españolas comprobados con los nombres oficiales)
function tablaCar(gen) {
  const t = new Map([[0x7f, ' ']]);
  for (let i = 0; i < 26; i++) { t.set(0x80 + i, String.fromCharCode(65 + i)); t.set(0xa0 + i, String.fromCharCode(97 + i)); }
  for (let i = 0; i < 10; i++) t.set(0xf6 + i, String(i));
  const comun = { 0x9a: '(', 0x9b: ')', 0x9c: ':', 0x9d: ';', 0xe0: '’', 0xe3: '-', 0xe6: '?', 0xe7: '!', 0xe8: '.', 0xef: '♂', 0xf3: '/', 0xf4: ',', 0xf5: '♀',
    0xbc: 'é', 0xbf: 'Á', 0xc2: 'Ü', 0xc7: 'É', 0xc9: 'Í', 0xcc: 'Ó', 0xce: 'Ú' };
  for (const [k, v] of Object.entries(comun)) t.set(+k, v);
  if (gen === 1) { t.set(0xd1, 'Í'); t.set(0xd2, 'Ñ'); } else t.set(0xca, 'Ñ');
  return t;
}
const texto = (d, o, car, max = 30) => { let s = ''; for (let i = o; i < o + max && d[i] !== 0x50; i++) { if (d[i] === 0x54) s += 'POKé'; else s += car.get(d[i]) ?? ''; } return s; };
const BOTIQUIN_IDX = 0x19;
// Textos en castellano de Cristal (v0.97): letras, acentos y signos de la versión española. \n = línea 2, \v = sigue
const ES_TXT = new Map([[' ', 0x7f], ['á', 0xcf], ['é', 0xea], ['í', 0xd1], ['ó', 0xd4], ['ú', 0xd5], ['ñ', 0xd2], ['ü', 0xc5], ['Á', 0xbf], ['É', 0xc7], ['Í', 0xc9], ['Ó', 0xcc], ['Ú', 0xce], ['Ñ', 0xca],
  ['¿', 0xe4], ['¡', 0xe5], ['¥', 0xf0], ['.', 0xe8], [',', 0xf4], ['?', 0xe6], ['!', 0xe7], ['-', 0xe3], ['(', 0x9a], [')', 0x9b], [':', 0x9c], ['\n', 0x4f], ['\v', 0x55]]);
const textoES = s => [0x00, ...[...s].map(c => ES_TXT.get(c) ?? (/[A-Z]/.test(c) ? 0x80 + c.charCodeAt(0) - 65 : /[a-z]/.test(c) ? 0xa0 + c.charCodeAt(0) - 97 : /[0-9]/.test(c) ? 0xf6 + +c : 0x7f))];
const codificar = (s, car) => { const inv = new Map([...car].map(([k, v]) => [v, k])); return [...s].map(c => inv.get(c) ?? 0x7f); };
// Nombre para la ROM (v0.47): en mayúsculas, como los originales; error si lleva letras que el juego no tiene o es muy largo
function nombreROM(nombre, car, max) {
  const inv = new Map([...car].map(([k, v]) => [v, k]));
  const s = nombre.trim().toUpperCase();
  if (!s) throw new Error('el nombre está vacío');
  const out = [], malas = new Set();
  for (const c of s) { const b = inv.get(c); if (b == null) malas.add(c); else out.push(b); }
  if (malas.size) throw new Error(`el juego no tiene estas letras: ${[...malas].join(' ')}`);
  if (out.length > max) throw new Error(`el nombre tiene ${out.length} letras y el juego admite ${max}`);
  return out;
}

// Tabla de movimientos: registros que empiezan por su propio número (1, 2, 3…)
function tablaMovs(d, paso) {
  for (let p = 0; p + paso * 60 <= d.length; p++) {
    if (d[p] !== 1) continue;
    let ok = true;
    for (let k = 1; k < 60 && ok; k++) ok = d[p + k * paso] === k + 1 && d[p + k * paso + 3] <= 27 && d[p + k * paso + 5] <= 64;
    if (ok) return p;
  }
  return -1;
}

// Inicio de una lista de nombres a partir de varias «anclas» (v0.47): si el usuario renombra una, sirven las demás.
// anclas: [posición desde 1, nombre]; ancho = 10 para tablas de ancho fijo, null para cadenas seguidas con 0x50
function buscarLista(d, car, anclas, ancho = null) {
  for (const [k, n] of anclas) {
    const pat = [...codificar(n, car), 0x50];
    if (ancho) { const p = buscar(d, pat); if (p >= 0 && p - (k - 1) * ancho >= 0) return p - (k - 1) * ancho; continue; }
    let p = buscar(d, k > 1 ? [0x50, ...pat] : pat);
    if (p < 0) continue;
    if (k > 1) p++;
    let q = p;
    for (let j = 1; j < k; j++) { let e = q - 2; while (e >= 0 && d[e] !== 0x50) e--; q = e + 1; }
    return q;
  }
  return -1;
}
// Lista de cadenas terminadas en 0x50 a partir de o
function listaCadenas(d, o, n, car) {
  const out = [];
  for (let k = 0; k < n && o < d.length; k++) { let e = o; while (e < d.length && d[e] !== 0x50) e++; out.push(texto(d, o, car, e - o)); o = e + 1; }
  return out;
}

export function esGB(cab) { return cab.length >= 0x150 && cab[0x104] === 0xce && cab[0x105] === 0xed && cab[0x106] === 0x66 && cab[0x107] === 0x66; }

// Tipos: índice interno -> id
const TIPOS = { 0: 'normal', 1: 'fighting', 2: 'flying', 3: 'poison', 4: 'ground', 5: 'rock', 7: 'bug', 8: 'ghost', 9: 'steel', 19: 'unknown', 20: 'fire', 21: 'water', 22: 'grass', 23: 'electric', 24: 'psychic', 25: 'ice', 26: 'dragon', 27: 'dark' };
const TIPO_IDX = Object.fromEntries(Object.entries(TIPOS).map(([k, v]) => [v, +k]));
const CRECIMIENTO = ['medio', 'erratico', 'fluctuante', 'parabolico', 'rapido', 'lento'];
const GENERO2 = { 0xff: null, 0x00: 0, 0x1f: 0.125, 0x3f: 0.25, 0x7f: 0.5, 0xbf: 0.75, 0xfe: 1 };
// Efectos secundarios que el paquete oficial no recoge (bajadas y subidas de estadísticas, etc.)
const EFECTO_EXTRA = {
  acid: 'bajar_defensa', 'bubble-beam': 'bajar_velocidad', 'aurora-beam': 'bajar_ataque', 'low-kick': 'amedrentar', psychic: 'bajar_def_esp',
  constrict: 'bajar_velocidad', 'tri-attack': 'quemar_congelar_paralizar', thief: 'robar_objeto', 'mud-slap': 'bajar_precision', octazooka: 'bajar_precision',
  'icy-wind': 'bajar_velocidad', 'steel-wing': 'subir_defensa', 'iron-tail': 'bajar_defensa', 'metal-claw': 'subir_ataque', crunch: 'bajar_def_esp',
  'ancient-power': 'subir_todas', 'shadow-ball': 'bajar_def_esp', 'rock-smash': 'bajar_defensa', bubble: 'bajar_velocidad',
};
const acc = v => (v ? Math.round((v * 100) / 255) : null);

/** Localiza las tablas. Devuelve null si no es un juego de 1.ª/2.ª gen reconocible. */
export function abrirGB(d) {
  // En Game Boy Color el título ocupa 11 bytes y le sigue el código del juego
  const titulo = String.fromCharCode(...d.subarray(0x134, d[0x143] & 0x80 ? 0x13f : 0x143)).replace(/[\0\x80\xc0]+$/g, '').replace(/\0.*$/, '').trim();
  const codigo = String.fromCharCode(...d.subarray(0x13f, 0x143)).replace(/\0+$/, '');
  // Tabla de datos de especie: registros de 28 (1.ª) o 32 bytes (2.ª) que empiezan por su n.º de Pokédex 1, 2, 3…
  // (se busca por esa estructura y no por valores concretos, para que siga funcionando si se han editado)
  const tabla = (paso, n, tipo) => { for (let p = 0; p + paso * n <= d.length; p++) { if (d[p] !== 1) continue; let ok = true; for (let k = 1; k < n && ok; k++) ok = d[p + k * paso] === k + 1 && d[p + k * paso + tipo] <= 27; if (ok) return p; } return -1; };
  const gen2 = tabla(32, 40, 7);
  const gen1 = gen2 < 0 ? tabla(28, 40, 6) : -1;
  if (gen1 < 0 && gen2 < 0) return null;
  const gen = gen2 >= 0 ? 2 : 1;
  const car = tablaCar(gen);
  const o = { stats: gen === 2 ? gen2 : gen1 };
  if (gen === 1) {
    // Orden interno de especies -> n.º de Pokédex (190 entradas): Rhydon, Kangaskhan, Nidoran♂, Clefairy…
    o.orden = buscar(d, [112, 115, 32, 35, 21, 100, 34, 80, 2]);
    // Mew: en Rojo/Azul va aparte de la tabla
    o.mew = d[o.stats + 150 * 28] === 151 ? o.stats + 150 * 28 : buscar(d, [151, 100, 100, 100, 100, 100, 24, 24, 45]);
    o.nombresEsp = buscarLista(d, car, [[1, 'RHYDON'], [3, 'NIDORAN♂'], [4, 'CLEFAIRY'], [5, 'SPEAROW'], [6, 'VOLTORB'], [7, 'NIDOKING'], [8, 'SLOWBRO']], 10);
    o.movs = tablaMovs(d, 6);
    o.mt = buscar(d, [5, 13, 14, 18, 25, 92, 32, 34]);
    // v0.96: si se cambió qué enseñan las MT, por las MO que van detrás (Corte, Vuelo, Surf, Fuerza, Destello)
    if (o.mt == null || o.mt < 0) { const h = buscar(d, [15, 19, 57, 70, 148]); if (h != null && h >= 50) o.mt = h - 50; }
  } else {
    o.nombresEsp = buscarLista(d, car, [[1, 'BULBASAUR'], [2, 'IVYSAUR'], [3, 'VENUSAUR'], [7, 'SQUIRTLE'], [8, 'WARTORTLE'], [9, 'BLASTOISE'], [10, 'CATERPIE']], 10);
    o.movs = tablaMovs(d, 7);
    o.mt = buscar(d, [223, 29, 174, 205, 46]);
    // v0.96: si se cambió qué enseñan las MT, por las MO que van detrás (Corte, Vuelo, Surf, Fuerza, Destello, Torbellino, Cascada)
    if (o.mt == null || o.mt < 0) { const h = buscar(d, [15, 19, 57, 70, 148, 250, 127]); if (h != null && h >= 50) o.mt = h - 50; }
    // Movimientos huevo de Bulbasaur (Pantalla de Luz, Cabezazo, Velo Sagrado, Viento Cortante, Danza Pétalo)
    // v1.49: en Oro y Plata, además, Encanto
    let h = buscar(d, [113, 130, 219, 13, 80, 0xff]);
    if (h < 0) h = buscar(d, [113, 130, 219, 204, 13, 80, 0xff]);
    o.huevo = -1;
    if (h >= 0) { const p = (h % BANCO) + 0x4000, b = Math.floor(h / BANCO); const k = buscar(d.subarray(b * BANCO, (b + 1) * BANCO), [p & 255, p >> 8]); if (k >= 0) o.huevo = b * BANCO + k; }
  }
  // Nombres de movimiento (lista variable) y de objeto
  o.nombresMov = buscarLista(d, car, [[1, 'DESTRUCTOR'], [2, 'GOLPE KARATE'], [3, 'DOBLEBOFETÓN'], [4, 'PUÑO COMETA'], [5, 'MEGA PUÑO'], [6, 'DÍA DE PAGO'], [7, 'PUÑO FUEGO'], [8, 'PUÑO HIELO'],
    [1, 'POUND'], [2, 'KARATE CHOP'], [3, 'DOUBLESLAP'], [4, 'COMET PUNCH'], [5, 'MEGA PUNCH'], [6, 'PAY DAY'], [7, 'FIRE PUNCH'], [8, 'ICE PUNCH']]);
  o.nombresObj = buscar(d, [...codificar('MASTER BALL', car), 0x50]);
  // Tabla de punteros de evolución + movimientos: se localiza por el bloque de Bulbasaur (evoluciona a nivel 16)
  const interno = n => (gen === 1 ? 1 + [...d.subarray(o.orden, o.orden + 190)].indexOf(n) : n);
  // Se prueba con varias especies por si alguna se ha editado; la tabla debe dar punteros válidos para todas
  o.evos = -1;
  for (const [n, nv, a] of [[1, 16, 2], [4, 16, 5], [7, 16, 8], [10, 7, 11], [13, 7, 14], [16, 18, 17], [19, 20, 20], [21, 20, 22]]) {
    for (let bloque = buscar(d, [1, nv, interno(a), 0]); bloque >= 0 && o.evos < 0; bloque = buscar(d, [1, nv, interno(a), 0], bloque + 1)) {
      const b = Math.floor(bloque / BANCO), p = (bloque % BANCO) + 0x4000;
      for (let k = buscar(d.subarray(b * BANCO, (b + 1) * BANCO), [p & 255, p >> 8]); k >= 0; k = buscar(d.subarray(b * BANCO, (b + 1) * BANCO), [p & 255, p >> 8], k + 1)) {
        const t = b * BANCO + k - (interno(n) - 1) * 2;
        const nE = gen === 1 ? 190 : 251;
        if (t >= b * BANCO && [...Array(nE)].every((_, j) => { const v = u16(d, t + j * 2); return v >= 0x4000 && v < 0x8000; })) { o.evos = t; break; }
      }
    }
    if (o.evos >= 0) break;
  }
  const falta = Object.entries(o).filter(([k, v]) => v < 0 && k !== 'huevo').map(([k]) => k);
  return { gen, titulo, codigo, car, o, falta, interno };
}

/** Familia y paquete oficial de referencia. */
export function familiaGB(g) {
  const t = g.titulo.toUpperCase();
  if (g.gen === 1) return /YEL/.test(t) ? { fam: 'amarillo', oficial: 'amarillo', nombre: 'Amarillo' } : { fam: 'rojo-azul', oficial: 'rojo-azul', nombre: 'Rojo / Azul' };
  return /CRYSTAL|BYT/.test(t + g.codigo) ? { fam: 'cristal', oficial: 'cristal', nombre: 'Cristal' } : { fam: 'oro-plata', oficial: 'oro-plata', nombre: 'Oro / Plata' };
}

/** Bloque de evoluciones y movimientos por nivel de una especie: { evos: [[tipo, ...]], nivel: [[nv, mov]], ini, fin } */
function leerBloque(d, gen, ptrTabla, idx) {
  const b = Math.floor(ptrTabla / BANCO);
  const p = u16(d, ptrTabla + idx * 2);
  let q = b * BANCO + (p - 0x4000);
  const ini = q;
  const evos = [];
  while (d[q] !== 0) {
    const t = d[q];
    const largo = gen === 1 ? (t === 2 ? 4 : 3) : (t === 5 ? 4 : 3);
    evos.push([...d.subarray(q, q + largo)]);
    q += largo;
    if (evos.length > 8) break;
  }
  q++;
  const nivel = [];
  while (d[q] !== 0 && nivel.length < 40) { nivel.push([d[q], d[q + 1]]); q += 2; }
  q++;
  return { evos, nivel, ini, fin: q };
}

/**
 * Lee la ROM y crea el paquete.
 * @param d datos de la ROM
 * @param mapa índices de objetos/movimientos de la generación
 * @param nombres tablas de nombres (para el n.º nacional)
 * @param oficial paquete oficial resuelto del juego
 */
export function leerGB(g, d, { mapa, nombres, oficial, id, nombre }) {
  const { gen, o, car } = g;
  if (g.falta.length) throw new Error(`No se encontraron estas tablas en la ROM: ${g.falta.join(', ')}. Puede que sea un hack con un motor cambiado, que todavía no se admite.`);
  const avisos = [];
  const porNacional = new Map(Object.entries(nombres.nacional).map(([k, v]) => [v, k]));
  // Ids oficiales por n.º (la forma por defecto)
  const ofPorNum = new Map();
  for (const e of oficial.especies) if (!e.forma_de && !ofPorNum.has(e.numero)) ofPorNum.set(e.numero, e.id);
  const idEsp = num => ofPorNum.get(num) ?? porNacional.get(num) ?? `especie-${num}`;
  const nEsp = gen === 1 ? 190 : 251, nMov = gen === 1 ? 165 : 251;
  const nombresEsp = [...Array(nEsp)].map((_, k) => texto(d, o.nombresEsp + k * 10, car, 10));
  const nombresMov = listaCadenas(d, o.nombresMov, nMov, car);
  const nombresObj = o.nombresObj >= 0 ? listaCadenas(d, o.nombresObj, 255, car) : [];
  const ofMov = new Map(oficial.movimientos.map(m => [m.id, m]));
  const MINUS = new Set(['de', 'del', 'la', 'el', 'y', 'en', 'al', 'a', 'los', 'las']);
  const propio = s => s.trim().toLowerCase().replace(/(^|[\s.-])(\p{L}+)/gu, (m, a, w) => a + (a === ' ' && MINUS.has(w) ? w : w[0].toUpperCase() + w.slice(1)));
  const idMov = k => mapa.movimientos[k] ?? null;
  const idObj = k => mapa.objetos[k] ?? null;

  // ---- movimientos
  // Efecto secundario: el tipo, del juego oficial; en 2.ª gen, la probabilidad sale de la ROM (byte 6, sobre 255).
  // Si la ROM no da probabilidad (efecto seguro, como Onda Trueno, o sin efecto), se deja el dato oficial.
  const efectoGB = (of, b) => {
    const e = of?.efecto ? structuredClone(of.efecto) : null;
    if (!b) return e;
    return { codigo: e?.codigo ?? EFECTO_EXTRA[of?.id] ?? 'efecto_secundario', probabilidad: Math.round((b * 100) / 255) };
  };
  const movimientos = [];
  for (let k = 1; k <= nMov; k++) {
    const id = idMov(k); if (!id) continue;
    const r = o.movs + (k - 1) * (gen === 1 ? 6 : 7);
    const pot = d[r + 2], tp = TIPOS[d[r + 3]] ?? 'normal';
    const of = ofMov.get(id);
    movimientos.push({
      id, nombre: nombresMov[k - 1] ? propio(nombresMov[k - 1]) : of?.nombre ?? id, tipo: tp, categoria: of?.categoria ?? null,
      // Bomba Sónica y Furia Dragón: el valor es el daño fijo, no la potencia
      potencia: pot > 1 && k !== 49 && k !== 82 ? pot : null, precision: d[r + 4] === 255 && of && of.precision == null ? null : acc(d[r + 4]), pp: d[r + 5], prioridad: of?.prioridad ?? 0,
      efecto: efectoGB(of, gen === 2 ? d[r + 6] : null), descripcion: of?.descripcion ?? '', descripcion_de: null, descripcion_cambio: false,
    });
  }
  // División física/especial añadida por Fragua (v0.46): la categoría sale de la tabla del parche
  const reglas = structuredClone(oficial.reglas);
  const divEsp = esGen2(familiaGB(g).fam) ? leerCategorias2(d) : null;
  // Límite de nivel y Caramelo Raro infinito ya puestos por Fragua (v0.51): se leen como topes fijados a mano
  if (esGen2(familiaGB(g).fam)) {
    const jf = leerJefes2(d);
    if (jf) { reglas.jefes_cristal = jf; avisos.push(`Esta ROM ya lleva ${[jf.ia && 'la IA mejorada de los jefes', jf.curas && 'más curas para los jefes'].filter(Boolean).join(' y ')}.`); }
    const nm = leerNivelMax2(d), locN = localizarNivelMax2(d), car = carameloInfinito2(d, locN), rep = leerRepelente2(d), cor = leerCorrer2(d), mt = leerMT2(d), tx = leerTexto2(d), ob = leerObediencia2(d), bt = leerBotiquin2(d), mo = leerMO2(d);
    const gs = !!localizarMochila2(d)?.clave.ya.includes(0x73); // v0.89: GS Ball en la mochila al empezar
    const rc = leerRecordador2(d); // v0.97
    const vc = leerVario2(d); // v2.03
    if (nm || car || rep || cor || mt || tx || ob || bt || mo || gs || rc || vc) {
      const topes = {};
      for (const h of nm?.hitos ?? []) { const x = hitoDeRom(h, familiaGB(g).fam); if (x) topes[x.id] = h.tope; }
      reglas.parches_cristal = { limite: !!nm, caramelo: car, topes, ...(nm ? { final: nm.final } : {}), ...(rep ? { repelente: true } : {}), ...(cor ? { correr: true } : {}), ...(mt ? { mt: true } : {}), ...(tx ? { texto: true } : {}), ...(ob ? { obediencia: true } : {}), ...(bt ? { botiquin: true } : {}), ...(mo ? { mo: true } : {}), ...(gs ? { gsball: true } : {}), ...(rc ? { recordador: rc } : {}), ...(vc ? { variocolor: vc } : {}) };
      avisos.push(`Esta ROM ya lleva ${[nm && 'el límite de nivel', car && 'el Caramelo Raro infinito', rep && 'el Repelente infinito', cor && 'correr con B', mt && 'las MT reutilizables', tx && 'el texto rápido por defecto', ob && 'la obediencia total', bt && 'el Botiquín (Centro Pokémon portátil)', mo && 'las MO sin enseñarlas', gs && 'la GS Ball en la mochila (Celebi)', rc && 'el recordador de movimientos', vc && 'otra probabilidad de variocolor'].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1')}.`);
    }
  }
  if (divEsp) {
    reglas.categoria_dano = 'por_movimiento';
    for (const m of movimientos) if (m.categoria !== 'estado') { const k = +Object.entries(mapa.movimientos).find(([, v]) => v === m.id)?.[0]; m.categoria = divEsp.has(k) ? 'especial' : 'fisico'; }
    avisos.push('Esta ROM ya lleva la división física/especial: la categoría de cada movimiento se lee de su tabla.');
  }
  // ---- MT/MO (1.ª: 50 MT + 5 MO; 2.ª: 50 MT + 7 MO + 3 tutores de Cristal)
  const nMT = 50, nMO = gen === 1 ? 5 : 7, nTut = familiaGB(g).fam === 'cristal' ? 3 : 0; // v1.49: Oro y Plata no tienen tutor
  const listaMT = [...d.subarray(o.mt, o.mt + nMT + nMO + nTut)];
  const maquinas = listaMT.slice(0, nMT + nMO).map((m, i) => (i < nMT
    ? { id: `tm${String(i + 1).padStart(2, '0')}`, nombre: `MT${String(i + 1).padStart(2, '0')}`, movimiento: idMov(m), bit: i }
    : { id: `hm${String(i - nMT + 1).padStart(2, '0')}`, nombre: `MO${String(i - nMT + 1).padStart(2, '0')}`, movimiento: idMov(m), bit: i }));
  const tutores = listaMT.slice(nMT + nMO).map((m, i) => ({ movimiento: idMov(m), bit: nMT + nMO + i }));

  // ---- huevo (2.ª gen)
  const huevo = new Map();
  if (gen === 2 && o.huevo >= 0) {
    const b = Math.floor(o.huevo / BANCO);
    for (let n = 1; n <= 251; n++) {
      let q = b * BANCO + (u16(d, o.huevo + (n - 1) * 2) - 0x4000);
      const l = [];
      while (d[q] !== 0xff && l.length < 20) { const m = idMov(d[q]); if (m) l.push(m); q++; }
      huevo.set(n, [...new Set(l)].sort());
    }
  } else if (gen === 2) avisos.push('No se encontraron los movimientos huevo en la ROM.');

  // ---- especies
  const especies = [];
  const indicesEsp = {};
  const statsDe = num => (gen === 1 && num === 151 ? o.mew : o.stats + (num - 1) * (gen === 1 ? 28 : 32));
  const numDeInterno = i => (gen === 1 ? d[o.orden + i - 1] : i);
  for (let i = 1; i <= nEsp; i++) {
    const num = numDeInterno(i);
    if (!num || num > (gen === 1 ? 151 : 251)) continue;
    indicesEsp[i] = idEsp(num);
  }
  for (let i = 1; i <= nEsp; i++) {
    const num = numDeInterno(i);
    if (!num || num > (gen === 1 ? 151 : 251)) continue;
    const s = statsDe(num);
    if (d[s] !== num) { avisos.push(`Los datos de la especie n.º ${num} no están donde se esperaba.`); continue; }
    const id = idEsp(num);
    const bl = leerBloque(d, gen, o.evos, i - 1);
    const nivel = [];
    if (gen === 1) for (let k = 15; k < 19; k++) if (d[s + k]) { const m = idMov(d[s + k]); if (m) nivel.push([1, m]); }
    for (const [nv, mv] of bl.nivel) { const m = idMov(mv); if (m) nivel.push([nv, m]); }
    const bits = gen === 1 ? d.subarray(s + 20, s + 27) : d.subarray(s + 24, s + 32);
    const aprende = b => bits[b >> 3] & (1 << (b & 7));
    const evoluciones = bl.evos.map(ev => evo(ev, gen, x => indicesEsp[x], idObj)).filter(Boolean);
    const ent = {
      id, numero: num, nombre: propio(nombresEsp[i - 1] || id),
      tipos: [...new Set([TIPOS[d[s + (gen === 1 ? 6 : 7)]], TIPOS[d[s + (gen === 1 ? 7 : 8)]]])].filter(Boolean),
      stats: gen === 1
        ? { ps: d[s + 1], ataque: d[s + 2], defensa: d[s + 3], especial: d[s + 5], velocidad: d[s + 4] }
        : { ps: d[s + 1], ataque: d[s + 2], defensa: d[s + 3], at_esp: d[s + 5], def_esp: d[s + 6], velocidad: d[s + 4] },
      habilidades: [], crecimiento: CRECIMIENTO[d[s + (gen === 1 ? 19 : 22)]] ?? 'medio', ratio_captura: d[s + (gen === 1 ? 8 : 9)], ...(gen === 2 ? { ciclos_huevo: d[s + 15] } : {}),
      ...(gen === 2 ? { ratio_hembra: d[s + 13] in GENERO2 ? GENERO2[d[s + 13]] : Math.round((d[s + 13] / 254) * 1000) / 1000 } : {}),
      evoluciones,
      aprendizaje: {
        nivel, maquinas: maquinas.filter(m => m.movimiento && aprende(m.bit)).map(m => m.movimiento).filter((x, k, a) => a.indexOf(x) === k).sort(),
        ...(gen === 2 ? { huevo: huevo.get(num) ?? [], tutor: tutores.filter(t => t.movimiento && aprende(t.bit)).map(t => t.movimiento).sort() } : {}),
      },
      indice_juego: i, indice_personal: i,
    };
    especies.push(ent);
  }
  especies.sort((a, b) => a.numero - b.numero);

  const ofTipos = new Map((oficial.tipos ?? []).map(t => [t.id, t]));
  const usados = new Set(Object.values(TIPOS).filter(t => ofTipos.has(t)));
  const tipos = [...usados].map(t => structuredClone(ofTipos.get(t)));
  const objetos = [];
  // En Cristal: precio y bolsillo de cada objeto, y un id propio para los que no están en el mapa interno
  // (cartas y algunos objetos sin equivalente oficial), para poder usarlos en tiendas y en el suelo
  const cristal = esGen2(familiaGB(g).fam); // v1.49: también Oro y Plata
  const attrs = cristal ? atributosObjetos2(d) : null;
  const objExtra = {};
  const idObjX = k => idObj(k) ?? (cristal && nombresObj[k - 1] && nombresObj[k - 1] !== '?????' ? (objExtra[k] = `objeto-cristal-${k}`) : null);
  { const rc = reglas.parches_cristal?.recordador; if (rc?.tipo === 'objeto' && typeof rc.objeto === 'number') rc.objeto = idObjX(rc.objeto) ?? null; }
  nombresObj.forEach((n, k) => { const idO = idObjX(k + 1); if (idO && n && n !== '?????' && !objetos.some(x => x.id === idO)) objetos.push({ id: idO, nombre: propio(n), categoria: oficial.objetos?.find(x => x.id === idO)?.categoria ?? null, descripcion: oficial.objetos?.find(x => x.id === idO)?.descripcion ?? '', ...(attrs?.get(k + 1) ?? {}) }); });
  avisos.push(`${gen}.ª generación: la tabla de tipos, los efectos y las descripciones se toman del juego oficial.`);
  // Pokémon salvajes (por ahora, solo Cristal: es el único comprobado). En los nombres de lugar, 0x1F es un salto de línea.
  let zonas = [];
  if (cristal) {
    const carL = new Map(car); carL.set(0x1f, ' ');
    try { const s = leerSalvajes2(d, { texto: (dd, q, m) => texto(dd, q, carL, m), especie: idEsp, propio }); zonas = s.zonas; avisos.push(...s.avisos); }
    catch (e) { avisos.push(`No se pudieron leer los Pokémon salvajes: ${e.message}`); }
  }
  // Objetos del suelo y tiendas (por ahora, solo Cristal)
  let objetos_mapa = [], tiendas = [];
  if (cristal) {
    try {
      const L = localizar2(d), carL = new Map(car); carL.set(0x1f, ' ');
      const lugares = nombresLugares(d, (dd, q, m) => texto(dd, q, carL, m).replace(/\s+/g, ' ')).map(propio);
      const nombreMapa = (gr, m) => { const { w, B } = L.mapas; const h = B + w[gr - 1] - 0x4000 + (m - 1) * 9; return lugares[d[h + 5]] ?? `Mapa ${gr}-${m}`; };
      const r = leerObjetos2(d, { objeto: idObjX, mapas: L?.mapas, nombreMapa });
      objetos_mapa = r.objetos_mapa; tiendas = r.tiendas; avisos.push(...r.avisos);
    } catch (e) { avisos.push(`No se pudieron leer los objetos del suelo ni las tiendas: ${e.message}`); }
  }
  // Iniciales y regalos (solo Cristal)
  let regalos = [];
  if (cristal) { try { regalos = leerRegalos2(d, { especie: idEsp, objeto: idObjX }); } catch (e) { avisos.push(`No se pudieron leer los regalos: ${e.message}`); } }
  // Combates fijos, errantes, Casino, Concurso e intercambios (v0.85, solo lectura; Cristal)
  let encuentros = [];
  const nomBytes = sp => { const q = o.nombresEsp + (sp - 1) * 10, b = []; for (let k = 0; k < 10 && d[q + k] !== 0x50; k++) b.push(d[q + k]); return b; };
  if (cristal) { try { encuentros = leerEncuentros2(d, { especie: idEsp }, b => texto(b, 0, car, 11), nomBytes); } catch (e) { avisos.push(`No se pudieron leer los encuentros fijos: ${e.message}`); } }
  // Entrenadores (por ahora, solo Cristal)
  let entrenadores = [], espacioEnt = null, espacioBanco = null;
  if (cristal) {
    try { const r = leerEntrenadores2(d, { texto: (dd, q, m) => texto(dd, q, car, m), especie: idEsp, movimiento: idMov, objeto: idObjX, propio }); entrenadores = r.entrenadores; espacioEnt = r.espacio; espacioBanco = r.espacioBanco; avisos.push(...r.avisos); }
    catch (e) { avisos.push(`No se pudieron leer los entrenadores: ${e.message}`); }
  }
  // Topes leídos del límite de nivel (v0.56): si todos coinciden con los automáticos (calculados con los equipos de esta
  // ROM) se lee como modo automático; si no, como personalizado con todos los topes
  const pcl = reglas.parches_cristal;
  if (pcl?.limite && entrenadores.length) {
    const auto = calcularHitos({ entrenadores, manifiesto: { juego_base: familiaGB(g).fam } }, {});
    const leido = calcularHitos({ entrenadores, manifiesto: { juego_base: familiaGB(g).fam } }, pcl);
    if (leido.hitos.every((h, k) => h.tope === auto.hitos[k].tope) && leido.final.tope === auto.final.tope) { pcl.topes = {}; delete pcl.final; }
    else { pcl.topes = Object.fromEntries(leido.hitos.map(h => [h.id, h.tope])); pcl.final = leido.final.tope; }
  }
  return {
    paquete: {
      manifiesto: { id, nombre, version: '0.2.0', formato: '0.6', extiende: null, autor: 'Extraído de la ROM del usuario', comparar_con: familiaGB(g).oficial, juego_base: familiaGB(g).fam, ...(gen === 2 ? { codigo_juego: g.codigo } : {}), lectura: espacioEnt ? { espacio_entrenadores: espacioEnt, espacio_entrenadores_banco: espacioBanco } : {}, notas: avisos.join(' ') },
      reglas, tipos, tabla_tipos: structuredClone(oficial.tabla_tipos ?? {}),
      especies, movimientos, habilidades: [], entrenadores, naturalezas: [], objetos, zonas, objetos_mapa, tiendas, regalos, encuentros,
      maquinas: maquinas.filter(m => m.movimiento), tutores_gb: tutores,
      indices_juego: { especies: indicesEsp, movimientos: Object.fromEntries(movimientos.map(m => [Object.entries(mapa.movimientos).find(([, v]) => v === m.id)?.[0], m.id])), objetos: { ...mapa.objetos, ...objExtra } },
    },
    avisos,
  };
}

function evo(ev, gen, esp, obj) {
  const [t] = ev;
  const destino = esp(ev[ev.length - 1]);
  if (!destino) return null;
  if (t === 1) return { a: destino, metodo: 'subir_nivel', condiciones: { nivel_minimo: ev[1] } };
  if (gen === 1) {
    if (t === 2) return { a: destino, metodo: 'usar_objeto', condiciones: { objeto: obj(ev[1]) } };
    if (t === 3) return { a: destino, metodo: 'intercambio', condiciones: {} };
    return null;
  }
  if (t === 2) return { a: destino, metodo: 'usar_objeto', condiciones: { objeto: obj(ev[1]) } };
  if (t === 3) return { a: destino, metodo: 'intercambio', condiciones: ev[1] === 0xff ? {} : { objeto_equipado: obj(ev[1]) } };
  if (t === 4) return { a: destino, metodo: 'subir_nivel', condiciones: { amistad_minima: 220, ...(ev[1] === 2 ? { momento: 'dia' } : ev[1] === 3 ? { momento: 'noche' } : {}) } };
  if (t === 5) return { a: destino, metodo: 'subir_nivel', condiciones: { nivel_minimo: ev[1], ataque_vs_defensa: { 1: 'mayor', 2: 'menor', 3: 'igual' }[ev[2]] } };
  return null;
}

// ---------------------------------------------------------------- escritura

/** Escribe en la ROM los cambios de `editado` respecto a `base` (leído de esa misma ROM). */
export function escribirGB(buffer, base, editado) {
  const d = new Uint8Array(buffer);
  const g = abrirGB(d);
  if (!g || g.falta.length) throw new Error('No se reconocen las tablas de esta ROM.');
  const { gen, o } = g;
  const car = tablaCar(gen);
  const cambios = [], noAplicados = [];
  const paginas = new Map();
  const marcar = (off, len) => { for (let p = off >> 12; p <= (off + len - 1) >> 12; p++) if (!paginas.has(p)) paginas.set(p, d.slice(p * 4096, (p + 1) * 4096)); };
  const poner = (off, bytes) => { marcar(off, bytes.length); d.set(bytes, off); };
  const inv = m => { const r = new Map(); for (const [k, v] of Object.entries(m ?? {})) if (v && !r.has(v)) r.set(v, +k); return r; };
  const iEsp = inv(base.indices_juego.especies), iMov = inv(base.indices_juego.movimientos), iObj = inv(base.indices_juego.objetos);
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const bEsp = new Map(base.especies.map(e => [e.id, e])), bMov = new Map(base.movimientos.map(m => [m.id, m]));
  // v0.90: posiciones de los encuentros fijos, antes de cambiar nada (el menú del Casino se busca por el nombre actual)
  const nomBytes = sp => { const q = o.nombresEsp + (sp - 1) * 10, b = []; for (let k = 0; k < 10 && d[q + k] !== 0x50; k++) b.push(d[q + k]); return b; };
  const locEnc = esGen2(familiaGB(g).fam) && !igual(editado.encuentros ?? [], base.encuentros ?? []) ? localizarEncuentros2(d, nomBytes) : null;
  const ix = (m, k, que) => { const v = m.get(k); if (v == null) throw new Error(`${que} «${k}» no existe en este juego`); return v; };
  // Espacio libre por banco: el tramo final de ceros o 0xFF
  const libre = new Map(), libreIni = new Map();
  const reservar = (banco, n) => {
    if (!libre.has(banco)) { let e = (banco + 1) * BANCO; const relleno = d[e - 1]; while (e > banco * BANCO && d[e - 1] === relleno && (relleno === 0 || relleno === 0xff)) e--; libre.set(banco, e + 16); libreIni.set(banco, e + 8); }
    const p = libre.get(banco);
    if (p + n > (banco + 1) * BANCO) throw new Error('no queda espacio libre en el banco de datos de la ROM');
    libre.set(banco, p + n);
    return p;
  };

  // Evoluciones y movimientos por nivel de Cristal: si algún bloque no cabe en su sitio, se reescriben todos seguidos desde el
  // principio de la zona (así se aprovecha el hueco que dejan los que encogen y el espacio libre del final del banco)
  // v0.96: qué enseña cada MT (las MO no se tocan). La compatibilidad de cada especie se escribe con la lista nueva.
  const mtsCambian = !igual((editado.maquinas ?? []).map(m => [m.id, m.movimiento]), (base.maquinas ?? []).map(m => [m.id, m.movimiento]));
  const listaMaq = mtsCambian ? editado.maquinas : base.maquinas;
  if (mtsCambian) {
    let n = 0;
    for (const m of editado.maquinas) {
      const b0 = base.maquinas.find(x => x.id === m.id);
      if (!b0 || b0.movimiento === m.movimiento) continue;
      if (!/^tm/.test(m.id) || !(b0.bit < 50)) { noAplicados.push(`${m.nombre}: las MO no se pueden cambiar.`); continue; }
      try { poner(o.mt + b0.bit, [ix(iMov, m.movimiento, 'El movimiento')]); n++; } catch (e) { noAplicados.push(`${m.nombre}: ${e.message}.`); }
    }
    if (n) cambios.push(`MT: ${n} enseñan otro movimiento`);
  }
  const reempaquetar = gen === 2;
  const bloquesEvo = [], hechosEsp = new Map();
  for (const e of editado.especies) {
    const o0 = bEsp.get(e.id);
    if (!o0) { noAplicados.push(`${e.nombre}: es un Pokémon nuevo; no se pueden añadir especies en este juego.`); continue; }
    const i = o0.indice_juego, num = o0.numero;
    const s = gen === 1 && num === 151 ? o.mew : o.stats + (num - 1) * (gen === 1 ? 28 : 32);
    const st = d.slice(s, s + (gen === 1 ? 28 : 32));
    const hechos = [];
    try {
      if (!igual(e.stats, o0.stats)) {
        const orden = gen === 1 ? ['ps', 'ataque', 'defensa', 'velocidad', 'especial'] : ['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];
        orden.forEach((k, j) => { const v = e.stats[k]; if (!(v >= 1 && v <= 255)) throw new Error(`estadística ${k} fuera de rango (1-255)`); st[1 + j] = v; });
        hechos.push('estadísticas');
      }
      if (!igual(e.tipos, o0.tipos)) {
        const t = e.tipos.map(x => { const k = TIPO_IDX[x]; if (k == null || !base.tipos.some(y => y.id === x)) throw new Error(`el tipo ${x} no existe en este juego`); return k; });
        st[gen === 1 ? 6 : 7] = t[0]; st[gen === 1 ? 7 : 8] = t[1] ?? t[0]; hechos.push('tipos');
      }
      if (e.ratio_captura !== o0.ratio_captura) { st[gen === 1 ? 8 : 9] = e.ratio_captura; hechos.push('ratio de captura'); }
      // Ciclos para que eclosione el huevo (2.ª gen, v0.49): cada ciclo son 256 pasos
      if (gen === 2 && e.ciclos_huevo != null && e.ciclos_huevo !== o0.ciclos_huevo) {
        const v = e.ciclos_huevo; if (!(Number.isInteger(v) && v >= 1 && v <= 255)) throw new Error('ciclos de huevo fuera de rango (1-255)');
        st[15] = v; hechos.push(`ciclos de huevo (${o0.ciclos_huevo ?? '?'} → ${v})`);
      }
      if (e.crecimiento !== o0.crecimiento) { const k = CRECIMIENTO.indexOf(e.crecimiento); if (k < 0) throw new Error('crecimiento desconocido'); st[gen === 1 ? 19 : 22] = k; hechos.push('crecimiento'); }
      if (gen === 2 && e.ratio_hembra !== o0.ratio_hembra) {
        const r = e.ratio_hembra;
        st[13] = r == null ? 0xff : +(Object.entries(GENERO2).find(([, v]) => v === r)?.[0] ?? Math.min(0xfd, Math.max(1, Math.round(r * 254))));
        hechos.push('género');
      }
      if ((e.habilidades ?? []).length) noAplicados.push(`${e.nombre}: las habilidades no existen en la ${gen}.ª generación.`);
      // MT/MO y tutores
      const bits = gen === 1 ? [20, 7] : [24, 8];
      const mq = x => [...(x.aprendizaje?.maquinas ?? [])].sort().join() + '|' + [...(x.aprendizaje?.tutor ?? [])].sort().join();
      if (mq(e) !== mq(o0) || mtsCambian) {
        const quiere = new Set([...(e.aprendizaje.maquinas ?? []), ...(e.aprendizaje.tutor ?? [])]);
        const lista = [...listaMaq.map(m => ({ ...m, bit: base.maquinas.find(x => x.id === m.id)?.bit ?? m.bit })), ...(base.tutores_gb ?? [])];
        for (const m of quiere) if (!lista.some(x => x.movimiento === m)) throw new Error(`${m} no se enseña con ninguna MT, MO ni tutor de este juego`);
        for (const m of lista) { const by = bits[0] + (m.bit >> 3), bt = 1 << (m.bit & 7); if (quiere.has(m.movimiento)) st[by] |= bt; else st[by] &= ~bt; }
        if (mq(e) !== mq(o0)) hechos.push('compatibilidad con MT');
      }
      // Evoluciones y movimientos por nivel (mismo bloque)
      const nivelCambia = !igual(e.aprendizaje?.nivel ?? [], o0.aprendizaje?.nivel ?? []);
      const evoCambia = !igual(e.evoluciones ?? [], o0.evoluciones ?? []);
      if (nivelCambia || evoCambia) {
        const lista = [...(e.aprendizaje?.nivel ?? [])].sort((a, b) => a[0] - b[0]);
        for (const [nv] of lista) if (!(nv >= 1 && nv <= 100)) throw new Error(`nivel ${nv} fuera de rango`);
        let resto = lista;
        if (gen === 1) {
          // Los movimientos de nivel 1 van en los datos de la especie (4 huecos)
          const n1 = lista.filter(x => x[0] === 1).slice(0, 4);
          for (let k = 0; k < 4; k++) st[15 + k] = n1[k] ? ix(iMov, n1[k][1], 'El movimiento') : 0;
          resto = lista.filter(x => !n1.includes(x));
        }
        const evBytes = [];
        for (const v of e.evoluciones ?? []) evBytes.push(...codEvo(v, gen, x => ix(iEsp, x, 'El Pokémon'), x => ix(iObj, x, 'El objeto')));
        const bloque = Uint8Array.from([...evBytes, 0, ...resto.flatMap(([nv, m]) => [nv, ix(iMov, m, 'El movimiento')]), 0]);
        const bl = leerBloque(d, gen, o.evos, i - 1);
        const banco = Math.floor(o.evos / BANCO);
        // Cristal (v0.58): se colocan todos juntos al final, por si hay que recolocar el bloque entero
        const compartido = !reempaquetar && Object.keys(base.indices_juego.especies).some(k => +k !== i && u16(d, o.evos + (+k - 1) * 2) === u16(d, o.evos + (i - 1) * 2));
        if (reempaquetar) bloquesEvo.push({ i, bloque, nombre: e.nombre });
        else if (!compartido && bloque.length <= bl.fin - bl.ini) poner(bl.ini, bloque);
        else {
          const q = reservar(banco, bloque.length);
          poner(q, bloque);
          const p = (q % BANCO) + 0x4000;
          poner(o.evos + (i - 1) * 2, Uint8Array.of(p & 255, p >> 8));
        }
        if (nivelCambia) hechos.push('movimientos por nivel');
        if (evoCambia) hechos.push('evoluciones');
      }
      if (gen === 2 && !igual(e.aprendizaje?.huevo ?? [], o0.aprendizaje?.huevo ?? [])) noAplicados.push(`${e.nombre}: los movimientos huevo todavía no se escriben en este juego.`);
    } catch (err) { noAplicados.push(`${e.nombre}: ${err.message}.`); continue; }
    if (!igual(st, d.subarray(s, s + st.length))) poner(s, st);
    if (e.nombre !== o0.nombre) {
      // Nombre: 10 bytes fijos por especie, rellenos con 0x50
      try {
        const b = nombreROM(e.nombre, car, 10), q = o.nombresEsp + (i - 1) * 10;
        poner(q, [...b, ...Array(10 - b.length).fill(0x50)]); hechos.push(`nombre (antes ${o0.nombre})`);
      } catch (err) { noAplicados.push(`${e.nombre}: ${err.message}.`); }
    }
    if (hechos.length) { if (bloquesEvo.at(-1)?.i === i) hechosEsp.set(i, hechos); else cambios.push(`${e.nombre}: ${hechos.join(', ')}`); }
  }
  if (bloquesEvo.length) {
    const banco = Math.floor(o.evos / BANCO), n = Object.keys(base.indices_juego.especies).length;
    const ptr = k => u16(d, o.evos + (k - 1) * 2);
    const pend = new Map(bloquesEvo.map(b => [b.i, b]));
    const compartido = k => Array.from({ length: n }, (_, j) => j + 1).some(j => j !== k && ptr(j) === ptr(k));
    const cabe = bloquesEvo.every(b => { const bl = leerBloque(d, gen, o.evos, b.i - 1); return !compartido(b.i) && b.bloque.length <= bl.fin - bl.ini; });
    const ok = new Set();
    if (cabe) for (const b of bloquesEvo) { poner(leerBloque(d, gen, o.evos, b.i - 1).ini, b.bloque); ok.add(b.i); }
    else {
      const todos = [];
      let ini = Infinity;
      for (let k = 1; k <= n; k++) { const bl = leerBloque(d, gen, o.evos, k - 1); ini = Math.min(ini, bl.ini); todos.push(pend.get(k)?.bloque ?? d.slice(bl.ini, bl.fin)); }
      const total = todos.reduce((t, b) => t + b.length, 0), fin = (banco + 1) * BANCO;
      const op = familiaGB(g).fam === 'oro-plata', aparte = op && Math.floor(o.movs / BANCO) !== banco;
      let error = null;
      if (op && (aparte || ini + total > fin)) {
        // v1.49: Oro y Plata: a un banco aparte (o se reparten de nuevo si ya estaban allí)
        try { o.evos = trasladarEvo2(d, o.evos, o.movs, todos, poner); for (const b of bloquesEvo) ok.add(b.i); if (!aparte) cambios.push('Movimientos por nivel y evoluciones movidos a una zona libre de la ROM para que quepan'); }
        catch (e) { error = e.message; }
        if (error) for (const b of bloquesEvo) noAplicados.push(`${b.nombre}: movimientos por nivel y evoluciones no caben en la ROM (${error}).`);
      } else if (ini < banco * BANCO || ini + total > fin) {
        for (const b of bloquesEvo) noAplicados.push(`${b.nombre}: movimientos por nivel y evoluciones no caben en la ROM; acorta algunas listas de movimientos por nivel.`);
      } else {
        const nuevo = new Uint8Array(fin - ini);
        let q = 0;
        todos.forEach((b, j) => { nuevo.set(b, q); const a = ((ini + q) % BANCO) + 0x4000; poner(o.evos + j * 2, Uint8Array.of(a & 255, a >> 8)); q += b.length; });
        poner(ini, nuevo);
        libre.delete(banco); libreIni.delete(banco);
        for (const b of bloquesEvo) ok.add(b.i);
        cambios.push('Movimientos por nivel y evoluciones reorganizados para que quepan');
      }
    }
    for (const b of bloquesEvo) {
      const h = (hechosEsp.get(b.i) ?? []).filter(x => ok.has(b.i) || (x !== 'movimientos por nivel' && x !== 'evoluciones'));
      if (h.length) cambios.push(`${b.nombre}: ${h.join(', ')}`);
    }
  }
  // División física/especial (solo Cristal): el parche y la tabla se escriben tras los movimientos
  const division = editado.reglas?.categoria_dano === 'por_movimiento' && esGen2(familiaGB(g).fam);
  for (const m of editado.movimientos) {
    const o0 = bMov.get(m.id);
    if (!o0) { noAplicados.push(`${m.nombre}: es un movimiento nuevo; no se pueden añadir.`); continue; }
    const k = iMov.get(m.id);
    const r = o.movs + (k - 1) * (gen === 1 ? 6 : 7);
    const hechos = [];
    try {
      if (m.tipo !== o0.tipo) { const t = TIPO_IDX[m.tipo]; if (t == null || !base.tipos.some(y => y.id === m.tipo)) throw new Error(`el tipo ${m.tipo} no existe en este juego`); poner(r + 3, [t]); hechos.push('tipo'); }
      if (m.potencia !== o0.potencia) { if (m.potencia != null && !(m.potencia >= 2 && m.potencia <= 255)) throw new Error('potencia fuera de rango (2-255)'); poner(r + 2, [m.potencia ?? 0]); hechos.push('potencia'); }
      if (m.precision !== o0.precision) { if (m.precision != null && !(m.precision >= 1 && m.precision <= 100)) throw new Error('precisión fuera de rango (1-100)'); poner(r + 4, [m.precision == null ? 255 : Math.floor((m.precision * 255) / 100)]); hechos.push('precisión'); }
      if (m.pp !== o0.pp) { if (!(m.pp >= 1 && m.pp <= 40)) throw new Error('PP fuera de rango (1-40)'); poner(r + 5, [m.pp]); hechos.push('PP'); }
      const pE = m.efecto?.probabilidad ?? null, pE0 = o0.efecto?.probabilidad ?? null;
      if (pE !== pE0) {
        if (gen !== 2 || pE0 == null || !d[r + 6]) noAplicados.push(`${m.nombre}: este movimiento no tiene un efecto secundario con probabilidad (su efecto es seguro o no tiene).`);
        else { if (!(Number.isInteger(pE) && pE >= 1 && pE <= 100)) throw new Error('probabilidad del efecto fuera de rango (1-100)'); poner(r + 6, [Math.floor((pE * 255) / 100)]); hechos.push('probabilidad del efecto'); }
      }
      if ((m.efecto?.codigo ?? null) !== (o0.efecto?.codigo ?? null)) noAplicados.push(`${m.nombre}: el tipo de efecto secundario no se puede cambiar.`);
      if (m.categoria !== o0.categoria && !division) noAplicados.push(`${m.nombre}: en la ${gen}.ª generación la categoría depende del tipo; no se puede elegir (actívalo con la herramienta Físico/Especial, si el juego la tiene).`);
      if (m.prioridad !== o0.prioridad) noAplicados.push(`${m.nombre}: la prioridad va ligada al efecto en la ${gen}.ª generación; no se puede cambiar.`);
    } catch (err) { noAplicados.push(`${m.nombre}: ${err.message}.`); continue; }
    if (hechos.length) cambios.push(`${m.nombre}: ${hechos.join(', ')}`);
  }
  {
    const nMov = Math.max(...iMov.values());
    const ent = [];
    let q = o.nombresMov;
    for (let k = 0; k < nMov; k++) { let e = q; while (d[e] !== 0x50) e++; ent.push(Array.from(d.subarray(q, e))); q = e + 1; }
    const total = q - o.nombresMov, maxLen = Math.max(...ent.map(x => x.length));
    let cambia = false;
    const hechosN = [];
    for (const m of editado.movimientos) {
      const o0 = bMov.get(m.id);
      if (!o0 || m.nombre === o0.nombre) continue;
      try { ent[iMov.get(m.id) - 1] = nombreROM(m.nombre, car, maxLen); cambia = true; hechosN.push(`${o0.nombre} → ${m.nombre}`); }
      catch (err) { noAplicados.push(`${m.nombre}: ${err.message}.`); }
    }
    if (cambia) {
      const todo = ent.flatMap(x => [...x, 0x50]);
      if (todo.length <= total) { poner(o.nombresMov, [...todo, ...Array(total - todo.length).fill(0x50)]); cambios.push(`Nombres de movimientos: ${hechosN.join(', ')}`); }
      else {
        // No caben en su sitio: la lista entera se copia al hueco libre de su banco y se cambia su puntero
        // en la tabla de nombres del banco 0 (banco, dirección), que debe aparecer una sola vez
        const banco = Math.floor(o.nombresMov / BANCO), dir = (o.nombresMov % BANCO) + 0x4000;
        const refs = []; for (let i = 0; i + 2 < BANCO; i++) if (d[i] === banco && d[i + 1] === (dir & 255) && d[i + 2] === dir >> 8) refs.push(i);
        try {
          if (refs.length !== 1) throw new Error('no se encuentra su puntero');
          // Un 0x50 delante marca dónde empieza la lista (al releer, las anclas retroceden hasta él)
          const q0 = reservar(banco, todo.length + 1), q = q0 + 1, nd = (q % BANCO) + 0x4000;
          poner(q0, [0x50]);
          // La lista vieja queda sin uso: se borra para que al releer la ROM solo se encuentre la nueva
          poner(q, todo); poner(refs[0] + 1, [nd & 255, nd >> 8]); poner(o.nombresMov, Array(total).fill(0));
          cambios.push(`Nombres de movimientos: ${hechosN.join(', ')} (lista trasladada a un hueco libre)`);
        } catch (err) { noAplicados.push(`Nombres de movimientos: no caben en su sitio y no se pudieron trasladar (${err.message}); acorta alguno de los nombres nuevos.`); }
      }
    }
  }
  if (division) {
    const loc = localizarCategorias2(d);
    if (!loc) noAplicados.push('División física/especial: no se reconoce el código de combate de esta ROM (¿no es una copia limpia?).');
    else {
      const catTipo = new Map(base.tipos.map(t => [t.id, t.categoria]));
      const porK = new Map(editado.movimientos.map(m => [iMov.get(m.id), m]));
      const especial = k => { const m = porK.get(k); if (!m) return false; return (m.categoria && m.categoria !== 'estado' ? m.categoria : catTipo.get(m.tipo)) === 'especial'; };
      const antes = leerCategorias2(d);
      escribirCategorias2(d, loc, especial, poner);
      const despues = leerCategorias2(d);
      if (!antes || [...despues].join() !== [...antes].join()) {
        const n = editado.movimientos.filter(m => m.categoria !== 'estado' && especial(iMov.get(m.id))).length;
        cambios.push(`División física/especial: ${n} movimientos especiales, el resto físicos (cálculo de daño, críticos, Contraataque, Manto Espejo y su IA)`);
      }
    }
  } else if (editado.reglas?.categoria_dano === 'por_movimiento' && base.reglas?.categoria_dano !== 'por_movimiento') noAplicados.push('División física/especial: solo se puede añadir en Cristal, Oro y Plata.');
  // Límite de nivel y Caramelo Raro infinito (v0.51, solo Cristal)
  {
    const pc = editado.reglas?.parches_cristal, pb = base.reglas?.parches_cristal;
    if (pc?.repelente && !pb?.repelente) {
      const lr = esGen2(familiaGB(g).fam) ? localizarRepelente2(d) : null;
      if (!esGen2(familiaGB(g).fam)) noAplicados.push('Repelente infinito: solo en Cristal, Oro y Plata.');
      else if (!lr) noAplicados.push('Repelente infinito: no se reconoce el código del juego (¿no es una copia limpia?).');
      else if (!lr.parcheado) { escribirRepelente2(d, lr, poner, reservar); cambios.push('Repelente infinito: el Repelente pasa a objeto clave sin gasto; se activa y desactiva (también con SELECT si lo registras)'); }
    } else if (pb?.repelente && pc && !pc.repelente) noAplicados.push('Repelente infinito: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
    // Centro Pokémon portátil (v0.67): objeto 0x19 → «BOTIQUÍN»
    if (pc?.botiquin && !pb?.botiquin) {
      const lb = esGen2(familiaGB(g).fam) ? localizarBotiquin2(d) : null;
      if (!lb) noAplicados.push('Botiquín (Centro Pokémon portátil): no se reconoce el código del juego (¿no es una copia limpia?).');
      else if (!lb.parcheado) {
        // Nombre del objeto en la lista de nombres (cadenas con 0x50): se escribe en el sitio de TERU-SAMA, rellenado con
        // espacios hasta su largo, para no mover el resto de la lista
        let ok = o.nombresObj >= 0;
        if (ok) {
          let q = o.nombresObj;
          for (let k = 0; k < BOTIQUIN_IDX - 1; k++) { while (d[q] !== 0x50) q++; q++; }
          let e = q; while (d[e] !== 0x50) e++;
          const nuevo = codificar('BOTIQUÍN', car);
          if (nuevo.length <= e - q) poner(q, [...nuevo, ...Array(e - q - nuevo.length).fill(0x7f)]); else ok = false;
        }
        const txt = [0x00, ...codificar('Tu equipo se ha', car), 0x4f, ...codificar('recuperado!', car), 0x57];
        escribirBotiquin2(d, lb, poner, reservar, txt);
        cambios.push(`Botiquín (Centro Pokémon portátil): objeto clave que cura a todo el equipo fuera de combate, sin gastarse${ok ? '' : ' (no se pudo cambiar su nombre en la ROM)'}`);
      }
    } else if (pb?.botiquin && pc && !pc.botiquin) noAplicados.push('Botiquín: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
    // Recordador de movimientos (v0.97): objeto 0x2D → objeto clave «MEMORIA»; coste opcional (gratis, dinero u objeto)
    if (pc?.recordador && !pb?.recordador) {
      const lr = esGen2(familiaGB(g).fam) ? localizarRecordador2(d) : null;
      const rc = pc.recordador;
      if (!esGen2(familiaGB(g).fam)) noAplicados.push('Recordador de movimientos: solo en Cristal, Oro y Plata.');
      else if (!lr) noAplicados.push('Recordador de movimientos: no se reconoce el código del juego (¿no es una copia limpia?).');
      else {
        const tipo = rc.tipo === 'dinero' || rc.tipo === 'objeto' ? rc.tipo : 'gratis';
        const objIx = tipo === 'objeto' ? iObj.get(rc.objeto) : null;
        const nomObj = tipo === 'objeto' ? (base.objetos.find(x => x.id === rc.objeto)?.nombre ?? '').toUpperCase() : '';
        if (tipo === 'objeto' && (objIx == null || !nomObj)) noAplicados.push('Recordador de movimientos: el objeto elegido como pago no existe en este juego.');
        else {
          const cant = Math.max(1, Math.min(999999, Math.round(+rc.cantidad || 500)));
          const T = textoES;
          const nada = [0x01, ...ram2(d).textoBuffer1, ...T('\nno tiene nada que\vrecordar.'), 0x58];
          const desc = [...T('Vuelve a enseñar\vun movimiento.').slice(1).map(x => (x === 0x55 ? 0x4e : x)), 0x50];
          const que = [...T('¿Qué movimiento\nquieres recordar?'), 0x57];
          const coste = tipo === 'dinero' ? [...T(`Recordar un\nmovimiento cuesta\v${cant}¥.`), 0x58] : [...T(`Recordar un\nmovimiento cuesta\v1 ${nomObj}.`), 0x58];
          const falta = tipo === 'dinero' ? [...T('No tienes dinero\nsuficiente.'), 0x58] : [...T(`No tienes\n${nomObj}.`), 0x58];
          // nombre del objeto en la lista de nombres (sitio de TERU-SAMA, rellenado con espacios)
          let ok = o.nombresObj >= 0;
          if (ok) {
            let q = o.nombresObj;
            for (let k = 0; k < RECORDADOR_IDX - 1; k++) { while (d[q] !== 0x50) q++; q++; }
            let e = q; while (d[e] !== 0x50) e++;
            const nuevo = codificar('MEMORIA', car);
            if (nuevo.length <= e - q) poner(q, [...nuevo, ...Array(e - q - nuevo.length).fill(0x7f)]); else ok = false;
          }
          try {
            escribirRecordador2(d, lr, tipo === 'dinero' ? { tipo, cantidad: cant } : tipo === 'objeto' ? { tipo, objeto: objIx } : { tipo }, { nada, que, coste, falta, desc }, poner, reservar);
            cambios.push(`Recordador de movimientos: objeto clave «MEMORIA» que enseña de nuevo un movimiento por nivel (${tipo === 'dinero' ? `${cant} ¥ cada vez` : tipo === 'objeto' ? `cuesta 1 ${base.objetos.find(x => x.id === rc.objeto)?.nombre}` : 'gratis'})${ok ? '' : ' (no se pudo cambiar su nombre en la ROM)'}`);
          } catch (e) { noAplicados.push(`Recordador de movimientos: ${e.message}.`); }
        }
      }
    } else if (pb?.recordador && pc && !pc.recordador) noAplicados.push('Recordador de movimientos: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
    else if (pb?.recordador && pc?.recordador && JSON.stringify(pb.recordador) !== JSON.stringify(pc.recordador)) noAplicados.push('Recordador de movimientos: la ROM base ya lo lleva con otro coste y no se puede cambiar.');
    // v0.82: el Repelente infinito y el Botiquín, en el bolsillo de objetos clave al empezar partida nueva;
    // v0.84: el Caramelo Raro infinito, en el bolsillo de objetos (1 basta: no se gasta)
    if (esGen2(familiaGB(g).fam) && (pc?.repelente || pc?.botiquin || pc?.caramelo || pc?.gsball || pc?.recordador)) {
      const lm = localizarMochila2(d);
      const quiero = { clave: [...(pc.repelente ? [0x14] : []), ...(pc.botiquin ? [BOTIQUIN_IDX] : []), ...(pc.gsball && familiaGB(g).fam === 'cristal' ? [0x73] : []), ...(pc.recordador && (localizarRecordador2(d)?.parcheado) ? [RECORDADOR_IDX] : [])], objetos: pc.caramelo ? [[0x20, 1]] : [] };
      const NOM = { 0x14: 'Repelente', [BOTIQUIN_IDX]: 'Botiquín', 0x20: 'Caramelo Raro', 0x73: 'GS Ball', [RECORDADOR_IDX]: 'Memoria (recordador)' };
      if (!lm) noAplicados.push('Objetos en la mochila al empezar: no se reconoce el código de partida nueva (¿no es una copia limpia?). Tendrás que conseguirlos en el juego.');
      else { const n = escribirMochila2(d, lm, quiero, poner, reservar); if (n.length) cambios.push(`Partida nueva: ${n.map(x => NOM[x]).join(', ').replace(/, ([^,]*)$/, ' y $1')} ya en la mochila (hay que empezar partida nueva)`); }
    }
    // IA y curas de los jefes (v0.60)
    {
      const jc = editado.reglas?.jefes_cristal ?? {}, jb = base.reglas?.jefes_cristal ?? {};
      const poner2 = { ia: jc.ia && !jb.ia, curas: jc.curas && !jb.curas };
      if (poner2.ia || poner2.curas) {
        const l = esGen2(familiaGB(g).fam) ? localizarAtributos2(d) : null;
        if (!l) noAplicados.push('IA y curas de los jefes: no se reconoce el código del juego (¿no es una copia limpia?).');
        else {
          escribirJefes2(d, l, poner2, poner);
          if (poner2.ia) cambios.push('Jefes: IA más lista (tiene en cuenta los tipos y no usa movimientos de estado con pocos PS)');
          if (poner2.curas) cambios.push('Jefes: más curas en combate (Superpoción; Hiperpoción y Cura Total; Restaurar Todo y Máxima Poción, según el tramo)');
        }
      }
      if ((jb.ia && !jc.ia) || (jb.curas && !jc.curas)) noAplicados.push('IA y curas de los jefes: la ROM base ya las lleva y no se pueden quitar; se mantienen.');
    }
    // Mejoras sencillas (v0.53): se activan y no se pueden quitar de una ROM que ya las lleva
    for (const [clave, nombre, loc, leer, escribir, texto] of [
      ['correr', 'Correr con B', localizarCorrer2, leerCorrer2, escribirCorrer2, 'Correr con B: con B pulsado se anda a la velocidad de la bici'],
      ['mt', 'MT reutilizables', localizarMT2, leerMT2, escribirMT2, 'MT reutilizables: enseñar una MT ya no la gasta'],
      ['texto', 'Texto rápido por defecto', localizarTexto2, leerTexto2, escribirTexto2, 'Texto rápido por defecto: las partidas nuevas empiezan con la velocidad de texto en Rápido'],
      ['obediencia', 'Obediencia total', localizarObediencia2, leerObediencia2, escribirObediencia2, 'Obediencia total: los Pokémon intercambiados obedecen siempre'],
      ['mo', 'MO sin enseñarlas', localizarMO2, leerMO2, escribirMO2, 'MO sin enseñarlas: Corte, Surf, Fuerza, Remolino, Cascada, Golpe Roca y Golpe Cabeza se usan en el mapa si un Pokémon del equipo puede aprenderlos (con su medalla)'],
    ]) {
      if (pc?.[clave] && !pb?.[clave]) {
        const l = esGen2(familiaGB(g).fam) ? loc(d) : null;
        if (!esGen2(familiaGB(g).fam)) noAplicados.push(`${nombre}: solo en Cristal, Oro y Plata.`);
        else if (!l) noAplicados.push(`${nombre}: no se reconoce el código del juego (¿no es una copia limpia?).`);
        else if (!leer(d)) { escribir(d, l, poner, reservar); cambios.push(texto); }
      } else if (pb?.[clave] && pc && !pc[clave]) noAplicados.push(`${nombre}: la ROM base ya lo lleva y no se puede quitar; se mantiene.`);
    }
    // v2.03: probabilidad de variocolor; esta sí se puede cambiar o quitar después
    if ((pc?.variocolor ?? null) !== (pb?.variocolor ?? null)) {
      const l = esGen2(familiaGB(g).fam) ? localizarVario2(d) : null;
      if (!l) noAplicados.push('Probabilidad de variocolor: no se reconoce el código del juego (¿no es una copia limpia?).');
      else try { escribirVario2(d, l, pc?.variocolor, poner, reservar); cambios.push(pc?.variocolor ? `Variocolor: ${textoVario(pc.variocolor)}` : 'Variocolor: vuelve la probabilidad del juego'); } catch (e) { noAplicados.push(`Probabilidad de variocolor: ${e.message}.`); }
    }
    if (pc && (pc.limite || pc.caramelo || (pb && (pb.limite || pb.caramelo)))) {
      if (!esGen2(familiaGB(g).fam)) noAplicados.push('Límite de nivel y Caramelo Raro infinito: solo en Cristal, Oro y Plata.');
      else {
        if (pb?.limite && !pc.limite) noAplicados.push('Límite de nivel: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
        if (pb?.caramelo && !pc.caramelo) noAplicados.push('Caramelo Raro infinito: la ROM base ya lo lleva y no se puede quitar.');
        const loc = localizarNivelMax2(d);
        if (!loc) noAplicados.push('Límite de nivel y Caramelo Raro infinito: no se reconoce el código del juego (¿no es una copia limpia?).');
        else {
          const limite = pc.limite || !!pb?.limite;
          const r = calcularHitos({ ...editado, manifiesto: { ...editado.manifiesto, juego_base: familiaGB(g).fam } }, pc);
          if (limite && loc.viejo) cambios.push('Límite de nivel: corregido el de esta ROM (con Fragua v0.51-v1.49 el tope saltaba al del Alto Mando desde el principio)');
          escribirNivelMax2(d, loc, { conLimite: limite, hitos: r.hitos.map(h => ({ tipo: h.tipo, numero: h.numero, tope: h.tope })), final: r.final.tope, infinito: pc.caramelo }, poner);
          if (JSON.stringify(pc) !== JSON.stringify(pb ?? null) || limite) {
            if (limite) cambios.push(`Límite de nivel: ${r.hitos.length} hitos (de nivel ${r.hitos[0].tope} a ${r.hitos.at(-1).tope}; después, ${r.final.tope})`);
            if (pc.caramelo && !pb?.caramelo) cambios.push('Caramelo Raro infinito: no se gasta al usarlo');
          }
        }
      }
    }
  }
  // Entrenadores
  if (!igual(editado.entrenadores ?? [], base.entrenadores ?? [])) {
    if (!esGen2(familiaGB(g).fam)) noAplicados.push('Los entrenadores de este juego todavía no se escriben en la ROM.');
    else {
      const r = escribirEntrenadores2(d, poner, base.entrenadores ?? [], editado.entrenadores ?? [], {
        ixEsp: id => bEsp.get(id)?.numero, ixMov: id => iMov.get(id), ixObj: id => iObj.get(id),
        // Si en ese banco ya se ha reservado espacio libre para otra cosa, los entrenadores no pueden pasar de ahí
        limite: banco => (libre.has(banco) ? libreIni.get(banco) : null), reservar,
      });
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    }
  }
  // Iniciales y regalos
  if (!igual(editado.regalos ?? [], base.regalos ?? [])) {
    if (!esGen2(familiaGB(g).fam)) noAplicados.push('Los regalos de este juego todavía no se escriben en la ROM.');
    else { const r = escribirRegalos2(d, poner, base.regalos, editado.regalos, { ixEsp: id => bEsp.get(id)?.numero, ixObj: id => iObj.get(id), reservar }); cambios.push(...r.cambios); noAplicados.push(...r.noAplicados); }
  }
  // Combates fijos, errantes, Casino e intercambios (v0.90)
  if (locEnc) {
    const r = escribirEncuentros2(d, poner, base.encuentros, editado.encuentros, { lista: locEnc, ixEsp: id => bEsp.get(id)?.numero, reservar, nombreBytes: nomBytes, hembras: n => { const e = (editado.especies ?? base.especies).find(x => x.numero === n); return e?.ratio_hembra ?? null; } });
    cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
  } else if (!igual(editado.encuentros ?? [], base.encuentros ?? [])) noAplicados.push('Los encuentros fijos de este juego todavía no se escriben en la ROM.');
  // Objetos del suelo y tiendas
  if (!igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []) || !igual(editado.tiendas ?? [], base.tiendas ?? [])) {
    if (!esGen2(familiaGB(g).fam)) noAplicados.push('Los objetos del suelo y las tiendas de este juego todavía no se escriben en la ROM.');
    else { const r = escribirObjetos2(d, poner, base, editado, { ixObj: id => iObj.get(id), reservar }); cambios.push(...r.cambios); noAplicados.push(...r.noAplicados); }
  }
  // Pokémon salvajes
  if (!igual(editado.zonas ?? [], base.zonas ?? [])) {
    if (!esGen2(familiaGB(g).fam)) noAplicados.push('Los Pokémon salvajes de este juego todavía no se escriben en la ROM.');
    else {
      const numDe = id => bEsp.get(id)?.numero;
      const r = escribirSalvajes2(d, poner, base.zonas ?? [], editado.zonas ?? [], numDe);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    }
  }
  if (!igual(editado.tabla_tipos, base.tabla_tipos)) noAplicados.push('Los cambios en la tabla de tipos todavía no se escriben en la ROM.');
  // Suma de comprobación global de la cabecera (algunos emuladores la comprueban)
  if (paginas.size) {
    let suma = 0;
    for (let k = 0; k < d.length; k++) if (k !== 0x14e && k !== 0x14f) suma += d[k];
    poner(0x14e, Uint8Array.of((suma >> 8) & 255, suma & 255));
  }
  return { rom: d, paginas, cambios, noAplicados };
}

function codEvo(v, gen, esp, obj) {
  const c = v.condiciones ?? {};
  const dst = esp(v.a);
  if (v.metodo === 'subir_nivel' && c.amistad_minima && gen === 2) return [4, c.momento === 'dia' ? 2 : c.momento === 'noche' ? 3 : 1, dst];
  if (v.metodo === 'subir_nivel' && c.ataque_vs_defensa && gen === 2) return [5, c.nivel_minimo ?? 1, { mayor: 1, menor: 2, igual: 3 }[c.ataque_vs_defensa], dst];
  if (v.metodo === 'subir_nivel' && c.nivel_minimo && Object.keys(c).every(k => k === 'nivel_minimo')) return [1, c.nivel_minimo, dst];
  if (v.metodo === 'usar_objeto' && c.objeto && Object.keys(c).length === 1) return gen === 1 ? [2, obj(c.objeto), 1, dst] : [2, obj(c.objeto), dst];
  if (v.metodo === 'intercambio' && !c.intercambio_por) return gen === 1 ? [3, 1, dst] : [3, c.objeto_equipado ? obj(c.objeto_equipado) : 0xff, dst];
  throw new Error(`esa forma de evolucionar no existe en la ${gen}.ª generación`);
}
