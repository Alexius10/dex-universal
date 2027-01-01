import { sanearCfg } from './perfilCfg.js';
import { VARIOS } from './rom/variocolor.js';
// Código del Hack rápido (v0.77): texto corto con las opciones y la semilla para volver a crear el mismo hack.
// Formato: FR1-<juego>-<casillas en base 36>-<perfil>-<semilla en base 36>[-<perfil propio en base64url>]-<control>
// El mismo código con la misma versión de Fragua y la misma ROM base da el mismo hack (la Regulación actual depende de
// los datos de la app, que pueden cambiar entre versiones).
const CASILLAS = ['regMov', 'regEsp', 'salv', 'ent', 'reg', 'movs', 'evo'];
const MEJORAS = ['limite', 'caramelo', 'repelente', 'correr', 'mt', 'texto', 'obediencia', 'botiquin', 'mo'];
const PERFILES = ['normal', 'dificil', 'muy_dificil', 'propio'];
// v0.94: opciones nuevas, en los bits siguientes (los códigos anteriores las tienen a 0)
const EXTRA = ['libre'];
// v0.97: mejoras nuevas, detrás de las opciones nuevas
const MEJORAS2 = ['recordador'];
// v1.06: más opciones, detrás de las mejoras nuevas
const EXTRA2 = ['hab', 'habFijas'];
// v1.25: mejoras solo de Rojo Fuego / Verde Hoja
const MEJORAS3 = ['tickets', 'dobles'];
// v1.64: mejoras propias de un juego (Rojo Fuego/Verde Hoja: evonac; Platino: las demás)
const MEJORAS4 = ['evonac', 'vida', 'miel', 'feebas', 'ivev'], B4 = CASILLAS.length + MEJORAS.length + EXTRA.length + MEJORAS2.length + EXTRA2.length + MEJORAS3.length;
// v1.73: detrás de todo lo anterior. v1.80: habCada, suelo y sueloLibre; con ellos se llega a 31 bits: el siguiente ya no cabe aquí
const EXTRA3 = ['variedad', 'habCada', 'suelo', 'sueloLibre'], B5 = B4 + MEJORAS4.length;
// v1.94: Negro y Blanco no tienen estas mejoras y su sitio lo ocupan las suyas (no caben más casillas)
const PROPIAS = { negro: { miel: 'sinTriples', feebas: 'sinDobles' } }; PROPIAS.blanco = PROPIAS.negro;
// v2.00: Negro 2 y Blanco 2 no tienen objetos de evento ni «dobles solo con 2 Pokémon»: ahí van el modo Reto y el Sistema Clave
PROPIAS.negro2 = PROPIAS.blanco2 = { ...PROPIAS.negro, tickets: 'reto', dobles: 'claves' };
// v2.02: opciones nuevas por encima del bit 31 (las operaciones de bits de JavaScript no pasan de 32: van aparte, multiplicando)
const EXTRA4 = ['tiendas', 'tiendasLibre', 'tiendasTodo', 'legMen', 'legMay', 'legSin', 'mts', 'mtsLibre'], ALTO = 2 ** 31;
// v2.03: la probabilidad de variocolor, cuatro bits detrás: 0, la del juego; 1 a 13, su sitio en la lista
const VARIO = 2 ** EXTRA4.length;
const JUEGOS = { cristal: 'C', oro: 'O', plata: 'P', frlg: 'R', vh: 'V', e: 'E', rubi: 'U', zafiro: 'Z', pt: 'T', diamante: 'D', perla: 'L', heartgold: 'H', soulsilver: 'S', negro: 'N', blanco: 'B', negro2: 'G', blanco2: 'W' }; // v1.81: HeartGold y SoulSilver aparte (salvajes distintos) // v1.37: Rubí y Zafiro aparte (salvajes distintos) // v1.30: Esmeralda // v1.04: Rojo Fuego; v1.08: Verde Hoja aparte (salvajes distintos)
/** Clave del juego para el código: Verde Hoja (código de juego BPG) se distingue de Rojo Fuego */
// v1.49: Oro y Plata aparte (salvajes distintos)
export const claveJuego = m => m?.juego_base === 'b2w2' ? (/^IRD/i.test(m?.codigo_juego ?? '') || /^rom-ird/i.test(m?.id ?? '') ? 'blanco2' : 'negro2') : m?.juego_base === 'bw' ? (/^IRA/i.test(m?.codigo_juego ?? '') || /^rom-ira/i.test(m?.id ?? '') ? 'blanco' : 'negro') : m?.juego_base === 'hgss' ? (/^IPG/i.test(m?.codigo_juego ?? '') || /^rom-ipg/i.test(m?.id ?? '') ? 'soulsilver' : 'heartgold') : m?.juego_base === 'dp' ? (/^APA/i.test(m?.codigo_juego ?? '') || /^rom-apa/i.test(m?.id ?? '') ? 'perla' : 'diamante') : m?.juego_base === 'oro-plata' ? (/^AAX/i.test(m?.codigo_juego ?? '') ? 'plata' : 'oro') : m?.juego_base === 'rs' ? (/^AXP/i.test(m?.codigo_juego ?? '') || /^rom-axp/i.test(m?.id ?? '') ? 'zafiro' : 'rubi') : (m?.juego_base === 'frlg' && (/^BPG/i.test(m?.codigo_juego ?? '') || /^rom-bpg/i.test(m?.id ?? '') || m?.id === 'rom-2ca11d59') ? 'vh' : m?.juego_base);

const b64 = t => btoa(unescape(encodeURIComponent(t))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const deb64 = t => decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/'))));
// Perfil propio compacto (v0.77): números en base 36 separados por «.» y el nombre en base64url al final
const MODOS = ['tramos', 'sencillo', 'no'], MOVS = ['logicos', 'aleatorios', 'originales'], OBJS = ['original', 'ninguno', 'bayas', 'competitivos'];
function propioCorto({ nombre, cfg }) {
  const c = sanearCfg(cfg), j = c.modo === 'tramos' ? c.jefes : null;
  const n = [c.porcentaje, +c.evolucionar, MODOS.indexOf(c.modo)];
  if (j) { n.push(MOVS.indexOf(j.movimientos), +j.mt, +j.ia, +j.curas); for (const t of j.tramos) n.push(t.pokemon, t.potMin, t.potMax, OBJS.indexOf(t.objetos)); }
  return 'P' + n.map(x => x.toString(36)).join('.') + '.' + b64(nombre);
}
function leerPropioCorto(t) {
  const p = t.slice(1).split('.'), nombre = deb64(p.pop()), n = p.map(x => parseInt(x, 36));
  if (n.some(x => !Number.isFinite(x))) throw new Error();
  const cfg = { porcentaje: n[0], evolucionar: !!n[1], modo: MODOS[n[2]] };
  if (cfg.modo === 'tramos') cfg.jefes = { movimientos: MOVS[n[3]], mt: !!n[4], ia: !!n[5], curas: !!n[6], tramos: [0, 1, 2].map(k => ({ pokemon: n[7 + k * 4], potMin: n[8 + k * 4], potMax: n[9 + k * 4], objetos: OBJS[n[10 + k * 4]] })) };
  return { n: nombre, c: cfg };
}
const control = t => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 1296, 7).toString(36).padStart(2, '0');

/** o: opciones del Hack rápido; propio: { nombre, cfg } si el perfil es propio */
export function crearCodigo(juego, o, propio = null) {
  const j = JUEGOS[juego];
  if (!j) throw new Error('El código del Hack rápido todavía no existe para este juego.');
  let bits = 0;
  CASILLAS.forEach((k, i) => { if (o[k]) bits |= 1 << i; });
  MEJORAS.forEach((k, i) => { if (o.mejoras?.[k]) bits |= 1 << (CASILLAS.length + i); });
  EXTRA.forEach((k, i) => { if (o[k]) bits |= 1 << (CASILLAS.length + MEJORAS.length + i); });
  MEJORAS2.forEach((k, i) => { if (o.mejoras?.[k]) bits |= 1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + i); });
  EXTRA2.forEach((k, i) => { if (o[k]) bits |= 1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + MEJORAS2.length + i); });
  MEJORAS3.forEach((k, i) => { if (o.mejoras?.[PROPIAS[juego]?.[k] ?? k]) bits |= 1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + MEJORAS2.length + EXTRA2.length + i); });
  MEJORAS4.forEach((k, i) => { if (o.mejoras?.[PROPIAS[juego]?.[k] ?? k]) bits |= 1 << (B4 + i); });
  EXTRA3.forEach((k, i) => { if (o[k]) bits |= 1 << (B5 + i); });
  let altos = 0; EXTRA4.forEach((k, i) => { if (o[k]) altos += 2 ** i; });
  altos += (VARIOS.indexOf(o.variocolor) + 1) * VARIO;
  const pf = o.perfil?.startsWith('propio:') ? 3 : PERFILES.indexOf(o.perfil);
  if (pf < 0) throw new Error('Perfil de dificultad desconocido.');
  const partes = ['FR1', j, ((bits >>> 0) + altos * ALTO).toString(36), String(pf), (o.semilla >>> 0).toString(36)];
  if (pf === 3) {
    if (!propio) throw new Error('Ese perfil ya no existe.');
    partes.push(propioCorto(propio));
  }
  const cuerpo = partes.join('-');
  return `${cuerpo}-${control(cuerpo)}`;
}

/** Devuelve { juego, o, propio } o lanza un error con un mensaje para el usuario */
export function leerCodigo(texto) {
  const t = (texto ?? '').trim().replace(/\s+/g, '');
  const p = t.split('-');
  // el perfil propio en base64url puede llevar guiones: todo lo que hay entre la semilla y el control
  if (p.length < 6 || p[0].toUpperCase() !== 'FR1') throw new Error('No parece un código del Hack rápido (empiezan por FR1-).');
  const ctl = p.at(-1), cuerpo = t.slice(0, t.length - ctl.length - 1);
  if (control(cuerpo) !== ctl.toLowerCase()) throw new Error('El código está incompleto o tiene algún carácter cambiado.');
  const juego = Object.keys(JUEGOS).find(k => JUEGOS[k] === p[1].toUpperCase());
  if (!juego) throw new Error('El código es de un juego que esta versión no conoce.');
  const todo = parseInt(p[2], 36), bits = todo % ALTO, altos = Math.floor(todo / ALTO), pf = Number(p[3]), semilla = parseInt(p[4], 36);
  if (!Number.isFinite(todo) || todo >= ALTO * 2 ** 20 || !(pf >= 0 && pf <= 3) || !Number.isFinite(semilla)) throw new Error('El código tiene un formato que no se entiende.');
  const o = { perfil: PERFILES[pf], semilla, mejoras: {} };
  CASILLAS.forEach((k, i) => { o[k] = !!(bits & (1 << i)); });
  MEJORAS.forEach((k, i) => { o.mejoras[k] = !!(bits & (1 << (CASILLAS.length + i))); });
  EXTRA.forEach((k, i) => { o[k] = !!(bits & (1 << (CASILLAS.length + MEJORAS.length + i))); });
  MEJORAS2.forEach((k, i) => { o.mejoras[k] = !!(bits & (1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + i))); });
  EXTRA2.forEach((k, i) => { o[k] = !!(bits & (1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + MEJORAS2.length + i))); });
  MEJORAS3.forEach((k, i) => { o.mejoras[PROPIAS[juego]?.[k] ?? k] = !!(bits & (1 << (CASILLAS.length + MEJORAS.length + EXTRA.length + MEJORAS2.length + EXTRA2.length + i))); });
  MEJORAS4.forEach((k, i) => { o.mejoras[PROPIAS[juego]?.[k] ?? k] = !!(bits & (1 << (B4 + i))); });
  EXTRA3.forEach((k, i) => { o[k] = !!(bits & (1 << (B5 + i))); });
  EXTRA4.forEach((k, i) => { o[k] = Math.floor(altos / 2 ** i) % 2 === 1; });
  { const v = VARIOS[Math.floor(altos / VARIO) % 16 - 1]; if (v) o.variocolor = v; else o.variocolor = null; }
  let propio = null;
  if (pf === 3) {
    try { const t = p.slice(5, -1).join('-'); const x = t.startsWith('P') ? leerPropioCorto(t) : JSON.parse(deb64(t)); propio = { nombre: String(x.n).slice(0, 30), cfg: x.c }; }
    catch { throw new Error('El perfil de dificultad del código no se puede leer.'); }
    propio.cfg = sanearCfg(propio.cfg);
    if (!propio.cfg) throw new Error('El perfil de dificultad del código no se puede leer.');
    if (!propio.nombre.trim()) propio.nombre = 'Perfil del código';
  }
  return { juego, o, propio };
}
