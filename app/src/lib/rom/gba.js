import { buscarFirma } from './buscar.js';
// ROMs de Game Boy Advance (3.ª generación: Rojo Fuego / Verde Hoja, Esmeralda).
// En GBA no hay sistema de archivos: los datos son tablas a posiciones fijas. Aquí se localizan buscando
// datos conocidos (Bulbasaur, Destructor, la lista de MT…) y se presentan como listas, igual que los NARC
// de DS, para que el lector común (gen5.js) y el escritor los traten del mismo modo.

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const PTR = 0x08000000;
const esPtr = v => v >= PTR && v < PTR + 0x2000000;

// ---- Tabla de caracteres de 3.ª gen (versiones occidentales)
const CAR3 = new Map();
CAR3.set(0x00, ' ');
for (let i = 0; i < 10; i++) CAR3.set(0xa1 + i, String(i));
for (let i = 0; i < 26; i++) { CAR3.set(0xbb + i, String.fromCharCode(65 + i)); CAR3.set(0xd5 + i, String.fromCharCode(97 + i)); }
for (const [k, v] of Object.entries({
  0x01: 'À', 0x02: 'Á', 0x03: 'Â', 0x04: 'Ç', 0x05: 'È', 0x06: 'É', 0x07: 'Ê', 0x08: 'Ë', 0x09: 'Ì', 0x0b: 'Î', 0x0c: 'Ï', 0x0d: 'Ò', 0x0e: 'Ó', 0x0f: 'Ô',
  0x10: 'Œ', 0x11: 'Ù', 0x12: 'Ú', 0x13: 'Û', 0x14: 'Ñ', 0x15: 'ß', 0x16: 'à', 0x17: 'á', 0x19: 'ç', 0x1a: 'è', 0x1b: 'é', 0x1c: 'ê', 0x1d: 'ë', 0x1e: 'ì',
  0x20: 'î', 0x21: 'ï', 0x22: 'ò', 0x23: 'ó', 0x24: 'ô', 0x25: 'œ', 0x26: 'ù', 0x27: 'ú', 0x28: 'û', 0x29: 'ñ', 0x2a: 'º', 0x2b: 'ª', 0x2d: '&', 0x2e: '+',
  0x35: '=', 0x36: ';', 0x51: '¿', 0x52: '¡', 0x5a: 'Í', 0x5b: '%', 0x5c: '(', 0x5d: ')', 0x68: 'â', 0x6f: 'í',
  0xab: '!', 0xac: '?', 0xad: '.', 0xae: '-', 0xaf: '·', 0xb0: '…', 0xb1: '“', 0xb2: '”', 0xb3: '‘', 0xb4: '’', 0xb5: '♂', 0xb6: '♀', 0xb8: ',', 0xb9: '×', 0xba: '/',
  0xf0: ':', 0xf1: 'Ä', 0xf2: 'Ö', 0xf3: 'Ü', 0xf4: 'ä', 0xf5: 'ö', 0xf6: 'ü',
})) CAR3.set(+k, v);
const INV3 = new Map([...CAR3].map(([k, v]) => [v, k]));

/** Texto de 3.ª gen desde la posición o (hasta 0xFF). */
export function texto3(d, o, max = 400) {
  let s = '';
  for (let i = o; i < d.length && i < o + max; i++) {
    const c = d[i];
    if (c === 0xff) break;
    if (c === 0xfe || c === 0xfa || c === 0xfb) { s += '\n'; continue; }
    if (c === 0xfd) { i++; continue; }             // nombre del jugador, etc.
    if (c === 0xfc) { i += [0, 1, 1, 1, 1, 1, 3, 1, 1, 0, 0, 0, 1, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0, 0][d[i + 1]] ?? 1; i++; continue; }
    if (c === 0x53) { s += 'PK'; continue; }
    if (c === 0x54) { s += 'MN'; continue; }
    s += CAR3.get(c) ?? '';
  }
  return s;
}
const codificar = s => Uint8Array.from([...s].map(c => INV3.get(c) ?? 0));
export const codificarTexto3 = s => [...codificar(s)];

const buscar = (d, patron, desde = 0, paso = 1) => buscarFirma(d, patron, Math.max(0, desde), d.length, paso); // v1.45: búsqueda rápida
const unir = (...l) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let p = 0; for (const x of l) { o.set(x, p); p += x.length; } return o; };
const u16s = (...v) => { const o = new Uint8Array(v.length * 2); v.forEach((x, i) => { o[i * 2] = x & 255; o[i * 2 + 1] = x >> 8; }); return o; };

export function esGBA(cab) { return cab.length >= 0xc0 && cab[0xb2] === 0x96; }

export function detectarGBA(titulo, codigo) {
  const t = (titulo || '').toUpperCase(), c = (codigo || '').slice(0, 3);
  if (/^POKEMON (FIRE|LEAF)/.test(t) || c === 'BPR' || c === 'BPG') return 'frlg';
  if (/^POKEMON EMER/.test(t) || c === 'BPE') return 'e';
  if (/^POKEMON (RUBY|SAPP)/.test(t) || c === 'AXV' || c === 'AXP') return 'rs'; // v1.37
  return null;
}

const N_ESP = 412, N_MOV = 355, N_HAB = 78;

// Posiciones de las tablas en las versiones comprobadas (se usan si los datos de referencia han cambiado, p. ej. en un hack
// que conserva la estructura). Se validan antes de usarlas.
const POSICIONES = {
  BPRS: { nombresEsp: 0x24164c, stats: 0x24ff4c, movs: 0x24c3cc, nombresMov: 0x242800, nombresHab: 0x24b408, tipos: 0x24a90c, objetos: 0x3d4f50, mt: 0x454c1c, evos: 0x254f1c, aprend: 0x258f7c, huevo: 0x25a6d4, entrenadores: 0x23a234, nEntrenadores: 743, tmCompat: 0x24e390 },
  BPGS: { nombresEsp: 0x241628, stats: 0x24ff28, movs: 0x24c3a8, nombresMov: 0x2427dc, nombresHab: 0x24b3e4, tipos: 0x24a8e8, objetos: 0x3d4d8c, mt: 0x4543ac, evos: 0x254efc, aprend: 0x258f5c, huevo: 0x25a6b4, entrenadores: 0x23a210, nEntrenadores: 743, tmCompat: 0x24e36c }, // v1.12: Verde Hoja
  // v1.37: Rubí y Zafiro españoles (v1.0)
  AXVS: { nombresEsp: 0x1fbe8c, stats: 0x203994, movs: 0x1ffea8, nombresMov: 0x1fd040, nombresHab: 0x1fefc4, tipos: 0x1fe590, objetos: 0x3c8ffc, mt: 0x379a9c, evos: 0x2088e4, aprend: 0x20c944, huevo: 0x20df58, entrenadores: 0x1f521c, nEntrenadores: 694, tmCompat: 0x201e6c },
  AXPS: { nombresEsp: 0x1fbe1c, stats: 0x203924, movs: 0x1ffe38, nombresMov: 0x1fcfd0, nombresHab: 0x1fef54, tipos: 0x1fe520, objetos: 0x3c8d38, mt: 0x379a2c, evos: 0x208874, aprend: 0x20c8d4, huevo: 0x20dee8, entrenadores: 0x1f51ac, nEntrenadores: 694, tmCompat: 0x201dfc },
  BPES: { nombresEsp: 0x31e82c, stats: 0x326688, movs: 0x322b54, nombresMov: 0x31f9e0, nombresHab: 0x321999, tipos: 0x32109c, objetos: 0x58639c, mt: 0x6189d4, evos: 0x32b5d8, aprend: 0x32f638, huevo: 0x331094, entrenadores: 0x316294, nEntrenadores: 855, tmCompat: 0x324b54 },
};

/** Localiza las tablas de datos y devuelve un objeto con la misma forma que el de ROMs de DS. */
export function abrirGBA(datos) {
  const d = datos;
  const titulo = String.fromCharCode(...d.subarray(0xa0, 0xac)).replace(/\0+$/, '');
  const codigo = String.fromCharCode(...d.subarray(0xac, 0xb0));
  const conocidas = d[0xbc] === 0 ? POSICIONES[codigo] : null;
  if (conocidas && validas(d, conocidas)) return { gba: true, titulo, codigo, datos: d, o: { ...conocidas } };
  const nombresEnIdioma = lista => { for (const n of lista) { const i = buscar(d, [...codificar(n), 0xff]); if (i >= 0) return i; } return -1; };
  const o = {};
  // Nombres de especie (11 bytes cada uno)
  let i = nombresEnIdioma(['BULBASAUR', 'BULBIZARRE', 'BISASAM']);
  o.nombresEsp = i >= 0 ? i - 11 : -1;
  // Estadísticas base (28 bytes): Bulbasaur 45/49/49/45/65/65 Planta/Veneno, captura 45
  i = buscar(d, [45, 49, 49, 45, 65, 65, 12, 3, 45], 0, 4);
  o.stats = i >= 0 ? i - 28 : -1;
  // Datos de movimientos (12 bytes): Destructor 40 Normal 100 35 y Golpe Kárate 50 Lucha 100 25
  i = buscar(d, [0, 40, 0, 100, 35, null, null, null, null, null, null, null, null, 50, 1, 100, 25], 0, 4);
  o.movs = i >= 0 ? i - 12 + 0 : -1;
  // Nombres de movimiento (13 bytes): el 33 es Placaje
  i = nombresEnIdioma(['PLACAJE', 'TACKLE', 'CHARGE', 'AZIONE']);
  o.nombresMov = i >= 0 ? i - 33 * 13 : -1;
  i = nombresEnIdioma(['HEDOR', 'STENCH', 'PUANTEUR', 'DUFTNOTE', 'TANFO']);
  o.nombresHab = i >= 0 ? i - 13 : -1;
  // Tipos (7 bytes): NORMAL seguido de LUCHA/FIGHT…
  o.tipos = -1;
  for (const s of ['LUCHA', 'FIGHT', 'COMBAT', 'KAMPF', 'LOTTA']) {
    const pat = [...codificar('NORMAL'), 0xff, ...codificar(s), 0xff];
    let k = buscar(d, pat);
    if (k >= 0) { o.tipos = k; break; }
  }
  // Objetos (44 bytes): el 1 es la Master Ball
  i = nombresEnIdioma(['MASTER BALL', 'MEISTERBALL']);
  o.objetos = i >= 0 ? i - 44 : -1;
  // Lista de MT/MO: MT01-05 (Puño Certero, Garra Dragón, Hidropulso, Paz Mental, Rugido) y las 8 MO detrás
  i = buscar(d, u16s(264, 337, 352, 347, 46), 0, 2);
  o.mt = i;
  // Evoluciones (5 × 8 bytes): Bulbasaur → Ivysaur a nivel 16
  i = buscar(d, [4, 0, 16, 0, 2, 0, 0, 0], 0, 4);
  o.evos = i >= 0 ? i - 40 : -1;
  // Movimientos por nivel: tabla de punteros; se localiza por la lista de Bulbasaur (Placaje 1, Gruñido 4, Drenadoras 7)
  i = buscar(d, u16s((1 << 9) | 33, (4 << 9) | 45, (7 << 9) | 73), 0, 2);
  o.aprend = -1;
  // (la especie 0 suele apuntar también a la lista de Bulbasaur)
  if (i >= 0) { const p = u32s(i + PTR); const k = buscar(d, p, 0, 4); if (k >= 0) o.aprend = u32(d, k + 4) === i + PTR ? k : k - 4; }
  // Movimientos huevo: "especie + 20000" seguido de movimientos
  o.huevo = -1;
  for (let k = buscar(d, u16s(20001), 0, 2); k >= 0; k = buscar(d, u16s(20001), k + 2, 2)) {
    let ok = true, otro = false;
    for (let j = 1; j < 40; j++) { const v = u16(d, k + j * 2); if (v > 20000 && v !== 0xffff) otro = true; else if (v >= N_MOV && v !== 0xffff) { ok = false; break; } }
    if (ok && otro) { o.huevo = k; break; }
  }
  // Entrenadores (40 bytes): busca una serie larga de registros coherentes
  o.entrenadores = -1; o.nEntrenadores = 0;
  const entOK = k => k + 40 <= d.length && d[k + 32] <= 6 && (esPtr(u32(d, k + 36)) || u32(d, k + 36) === 0) && u32(d, k + 24) <= 1;
  for (let k = 0x100000; k + 40 * 100 <= d.length; k += 4) {
    let n = 0;
    // (los registros reales tienen nombre: primera letra en mayúscula/minúscula de la tabla de caracteres)
    while (n < 100 && entOK(k + n * 40) && d[k + n * 40 + 32] >= 1 && d[k + n * 40 + 4] >= 0xbb && d[k + n * 40 + 4] <= 0xee) n++;
    if (n < 100) { k += n * 40; continue; }
    const conNombre = q => d[q + 4] >= 0xbb && d[q + 4] <= 0xee || (d[q + 4] <= 0x1b && d[q + 4] >= 0x01) || d[q + 4] === 0x5a;
    let ini = k;
    while (ini - 40 >= 0 && entOK(ini - 40) && (conNombre(ini - 40) || esPtr(u32(d, ini - 40 + 36)))) ini -= 40;
    if (ini - 40 >= 0 && entOK(ini - 40)) ini -= 40; // el registro 0 está vacío
    let fin = k;
    while (entOK(fin)) fin += 40;
    o.entrenadores = ini; o.nEntrenadores = (fin - ini) / 40;
    break;
  }
  // v1.45: otra revisión del mismo juego (Rubí y Zafiro tienen dos en español) con datos ya cambiados: lo que no se reconoce
  // por su contenido se sitúa por la distancia a la tabla conocida más cercana que sí se ha encontrado
  const ref = POSICIONES[codigo], T = ['nombresEsp', 'stats', 'movs', 'nombresMov', 'nombresHab', 'tipos', 'objetos', 'mt', 'evos', 'aprend', 'huevo'];
  let vistas = ref ? T.filter(k => o[k] >= 0) : [];
  if (vistas.length >= 4) {
    // las que están fuera de sitio respecto a las demás son falsas coincidencias
    const dist = vistas.map(k => o[k] - ref[k]).sort((a, b) => a - b), med = dist[dist.length >> 1];
    vistas = vistas.filter(k => Math.abs(o[k] - ref[k] - med) < 0x4000);
    // y una tabla sola desplazada unos bytes respecto a su vecina es la misma mal contada (p. ej. la de movimientos por nivel)
    const vecina = (k, l) => l.filter(x => x !== k).reduce((m, x) => (Math.abs(ref[x] - ref[k]) < Math.abs(ref[m] - ref[k]) ? x : m));
    vistas = vistas.filter(k => { const v = vecina(k, vistas), dif = Math.abs(o[k] - ref[k] - (o[v] - ref[v])); return !(dif > 0 && dif <= 64 && o[k] - ref[k] !== med); });
    const c = { ...o };
    for (const k of [...T, 'tmCompat']) if (!vistas.includes(k)) { const v = vistas.reduce((m, x) => (Math.abs(ref[x] - ref[k]) < Math.abs(ref[m] - ref[k]) ? x : m)); c[k] = ref[k] + o[v] - ref[v]; }
    if (validas(d, c)) Object.assign(o, c);
  }
  return { gba: true, titulo, codigo, datos: d, o };
}
// Comprobaciones mínimas de que las posiciones conocidas siguen siendo tablas de datos
function validas(d, o) {
  const letra = x => (x >= 0xbb && x <= 0xee) || x === 0xff || x === 0x00 || x < 0x30;
  if (![...Array(5)].every((_, k) => letra(d[o.nombresEsp + 11 + k]))) return false;           // nombre de la especie 1
  if (![...Array(58)].every((_, k) => { const v = u16(d, o.mt + k * 2); return v > 0 && v < N_MOV; })) return false;
  if (!esPtr(u32(d, o.aprend + 4)) || !esPtr(u32(d, o.aprend + 4 * 411))) return false;
  if (d[o.stats + 28 + 6] > 17 || d[o.stats + 28 + 7] > 17) return false;                          // tipos de la especie 1
  if (u16(d, o.objetos + 44 + 14) !== 1 || u16(d, o.objetos + 88 + 14) !== 2) return false;         // ids de objeto 1 y 2
  if (u16(d, o.evos + 40 + 4) >= N_ESP || u16(d, o.huevo) <= 20000) return false;
  return true;
}
const u32s = v => Uint8Array.of(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24);

/** Funciones de acceso para el lector común. */
export function vistaGBA(g, { tmCompat, nObj }) {
  const { datos: d, o } = g;
  const falta = [];
  for (const k of ['nombresEsp', 'stats', 'movs', 'nombresMov', 'nombresHab', 'tipos', 'objetos', 'mt', 'evos', 'aprend']) if (o[k] < 0) falta.push(k);
  if (falta.length) throw new Error(`No se encontraron estas tablas en la ROM: ${falta.join(', ')}. Puede que sea un hack con un motor ampliado, que todavía no se admite.`);
  const lista = clave => {
    switch (clave) {
      case 'personal': return [...Array(N_ESP)].map((_, n) => unir(d.slice(o.stats + n * 28, o.stats + n * 28 + 28), tmCompat >= 0 ? d.slice(tmCompat + n * 8, tmCompat + n * 8 + 8) : new Uint8Array(8)));
      case 'aprend': return [...Array(N_ESP)].map((_, n) => {
        const p = u32(d, o.aprend + n * 4);
        if (!esPtr(p)) return new Uint8Array([0xff, 0xff]);
        let q = p - PTR; const ini = q;
        while (q + 1 < d.length && u16(d, q) !== 0xffff && q - ini < 200) q += 2;
        return d.slice(ini, q + 2);
      });
      // Evoluciones: se dan como en DS (6 bytes: método, parámetro, destino)
      case 'evos': return [...Array(N_ESP)].map((_, n) => {
        const r = new Uint8Array(30);
        for (let k = 0; k < 5; k++) r.set(d.subarray(o.evos + n * 40 + k * 8, o.evos + n * 40 + k * 8 + 6), k * 6);
        return r;
      });
      case 'movs': return [...Array(N_MOV)].map((_, n) => d.slice(o.movs + n * 12, o.movs + n * 12 + 12));
      case 'entrenadores': return [...Array(o.nEntrenadores)].map((_, n) => d.slice(o.entrenadores + n * 40, o.entrenadores + n * 40 + 40));
    }
    throw new Error(`Lista desconocida: ${clave}`);
  };
  const tabla = (ini, tam, n) => [...Array(n)].map((_, k) => texto3(d, ini + k * tam, tam));
  const textos = clave => {
    switch (clave) {
      case 'especies': return tabla(o.nombresEsp, 11, N_ESP);
      case 'movimientos': return tabla(o.nombresMov, 13, N_MOV);
      case 'habilidades': return tabla(o.nombresHab, 13, N_HAB);
      case 'tipos': return tabla(o.tipos, 7, 18);
      case 'objetos': return [...Array(nObj)].map((_, k) => texto3(d, o.objetos + k * 44, 14));
      case 'descObj': return [...Array(nObj)].map((_, k) => { const p = u32(d, o.objetos + k * 44 + 20); return esPtr(p) ? texto3(d, p - PTR) : ''; });
      case 'entrenadores': return [...Array(o.nEntrenadores)].map((_, k) => texto3(d, o.entrenadores + k * 40 + 4, 12));
      case 'clasesEnt': { const c = localizarClases3(d, o.entrenadores); return c ? [...Array(c.n)].map((_, k) => texto3(d, c.ini + k * 13, 13)) : []; }
      default: return [];
    }
  };
  const listaMT = () => [...Array(58)].map((_, k) => u16(d, o.mt + k * 2));
  // Bytes del equipo de un entrenador (registro de 40 bytes con el puntero en +36)
  const equipo = (rec, largo) => { const p = u32(rec, 36); return esPtr(p) ? d.slice(p - PTR, p - PTR + largo) : null; };
  return { lista, textos, listaMT, equipo, huevo: o.huevo >= 0 ? { tabla: d, ini: o.huevo } : null };
}

/** Tabla de compatibilidad con MT/MO (8 bytes por especie): se localiza con los datos oficiales de varias especies. */
export function buscarTMCompat(d, patrones, conocida) {
  // Posición conocida: la especie 0 no aprende ninguna MT
  if (conocida != null && d.subarray(conocida, conocida + 8).every(x => x === 0)) return conocida;
  // Si no, se buscan parejas de especies seguidas (16 bytes) con sus MT oficiales
  for (let k = 0; k + 1 < patrones.length; k++) {
    const [n, a] = patrones[k], [m, b] = patrones[k + 1];
    if (m !== n + 1) continue;
    const i = buscar(d, [...a, ...b], 0, 4);
    if (i >= 0) return i - n * 8;
  }
  return -1;
}

/**
 * Almacén para el escritor: mismas listas que vistaGBA y escritura de vuelta a sus tablas.
 * Los movimientos por nivel que crecen (o que comparte otra especie) se copian a espacio libre del final de la ROM
 * y se actualiza su puntero. `paginas`: páginas originales tocadas (para el parche).
 */
export function almacenGBA(g, tmCompat) {
  const { datos: d, o } = g;
  const v = vistaGBA(g, { tmCompat, nObj: 1 });
  const orig = {};
  const paginas = new Map();
  const marcar = (off, len) => { for (let p = off >> 12; p <= (off + len - 1) >> 12; p++) if (!paginas.has(p)) paginas.set(p, d.slice(p * 4096, (p + 1) * 4096)); };
  const poner = (off, bytes) => { marcar(off, bytes.length); d.set(bytes, off); };
  const igual = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  // Espacio libre: el tramo final de 0xFF de la ROM
  let libre = d.length;
  while (libre > 0 && d[libre - 1] === 0xff) libre--;
  libre = (libre + 0x100 + 3) & ~3;
  const reservar = n => { const p = libre; if (p + n > d.length) throw new Error('No queda espacio libre en la ROM.'); libre = (p + n + 3) & ~3; return p; };
  const pw = (off, v32) => poner(off, u32s(v32));
  return {
    lista: clave => { const l = v.lista(clave); orig[clave] = l.map(x => x.slice()); return l; },
    guardar: (clave, l) => {
      const O = orig[clave];
      l.forEach((x, n) => {
        if (igual(x, O[n])) return;
        switch (clave) {
          case 'personal':
            if (!igual(x.subarray(0, 28), O[n].subarray(0, 28))) poner(o.stats + n * 28, x.subarray(0, 28));
            if (!igual(x.subarray(28, 36), O[n].subarray(28, 36))) {
              if (tmCompat < 0) throw new Error('No se encontró la tabla de compatibilidad con MT de esta ROM.');
              poner(tmCompat + n * 8, x.subarray(28, 36));
            }
            break;
          case 'aprend': {
            const p = u32(d, o.aprend + n * 4);
            const compartido = [...Array(N_ESP)].some((_, k) => k !== n && k !== 0 && u32(d, o.aprend + k * 4) === p);
            if (esPtr(p) && !compartido && x.length <= O[n].length) poner(p - PTR, x);
            else { const q = reservar(x.length); poner(q, x); pw(o.aprend + n * 4, q + PTR); }
            break;
          }
          case 'evos':
            for (let k = 0; k < 5; k++) poner(o.evos + n * 40 + k * 8, x.subarray(k * 6, k * 6 + 6));
            break;
          case 'movs': poner(o.movs + n * 12, x); break;
          case 'entrenadores': poner(o.entrenadores + n * 40, x); break;
        }
      });
    },
    // Coloca unos bytes donde estaban (si caben) o en espacio libre; devuelve el puntero (dirección GBA)
    ubicar: (ptr, largoViejo, bytes) => {
      if (esPtr(ptr) && bytes.length <= largoViejo) { poner(ptr - PTR, bytes); return ptr; }
      const q = reservar(bytes.length); poner(q, bytes); return q + PTR;
    },
    reservar,
    resultado: () => ({ rom: d, paginas }),
    datos: d,
    poner,
  };
}

// ---- Pokémon salvajes de 3.ª gen (v0.79) ----------------------------------------------------------------
// gWildMonHeaders: registros de 20 bytes (grupo, mapa, 2 de relleno y 4 punteros: hierba, agua, golpe roca, pesca),
// terminados en grupo 0xFF. Cada puntero lleva a {tasa, 3 de relleno, puntero a las ranuras}; ranura = nivel mín.,
// nivel máx., especie (u16). Se localiza por su forma, así que vale también para hacks que la hayan movido.
const RANURAS3 = [
  [12, [['hierba', 'Hierba', [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1], 0]]],
  [5, [['surf', 'Surf', [60, 30, 5, 4, 1], 0]]],
  [5, [['golpe_roca', 'Golpe Roca', [60, 30, 5, 4, 1], 0]]],
  [10, [['cana_vieja', 'Caña Vieja', [70, 30], 0], ['cana_buena', 'Caña Buena', [60, 20, 20], 2], ['supercana', 'Supercaña', [40, 40, 15, 4, 1], 5]]],
];
export function localizarSalvajes3(d, nEsp = 440) {
  const esP = v => v >= PTR && v < PTR + d.length;
  const info = (p, n) => {
    if (p === 0) return true;
    if (!esP(p)) return false;
    const o = p - PTR;
    if (d[o] === 0 || d[o] > 100 || d[o + 1] || d[o + 2] || d[o + 3]) return false;
    const m = u32(d, o + 4);
    if (!esP(m)) return false;
    for (let k = 0, q = m - PTR; k < n; k++, q += 4) { const a = d[q], b = d[q + 1], s = u16(d, q + 2); if (!(a >= 1 && a <= b && b <= 100 && s >= 1 && s <= nEsp)) return false; }
    return true;
  };
  for (let o = 0; o + 20 <= d.length; o += 4) {
    let n = 0, x = o;
    while (x + 20 <= d.length && !(d[x] === 0xff && d[x + 1] === 0xff)) {
      if (d[x + 2] || d[x + 3]) { n = -1; break; }
      const ps = [0, 1, 2, 3].map(k => u32(d, x + 4 + k * 4));
      if (!ps.some(Boolean) || !ps.every((p, k) => info(p, RANURAS3[k][0]))) { n = -1; break; }
      n++; x += 20;
    }
    if (n >= 30) return o;
  }
  return -1;
}
export function leerSalvajes3(d, ini) {
  const out = [];
  for (let x = ini, i = 0; !(d[x] === 0xff && d[x + 1] === 0xff); x += 20, i++) {
    const metodos = [];
    RANURAS3.forEach(([n, partes], k) => {
      const p = u32(d, x + 4 + k * 4);
      if (!p) return;
      const o = p - PTR, tasa = d[o], m = u32(d, o + 4) - PTR;
      for (const [clave, nombre, prob, desde] of partes)
        metodos.push({ clave, nombre, tasa, mons: m, desde, ranuras: prob.map((pr, j) => { const q = m + (desde + j) * 4; return { esp: u16(d, q + 2), min: d[q], max: d[q + 1], prob: pr }; }) });
    });
    out.push({ indice: i, grupo: d[x], mapa: d[x + 1], metodos });
  }
  return out;
}
/** Escribe las ranuras de una forma de encuentro (mons y desde vienen de leerSalvajes3) */
export function ranurasSalvajes3(m) {
  const b = new Uint8Array(m.ranuras.length * 4);
  m.ranuras.forEach((r, j) => { b[j * 4] = r.min; b[j * 4 + 1] = r.max; b[j * 4 + 2] = r.esp & 255; b[j * 4 + 3] = r.esp >> 8; });
  return b;
}

// Nombres de los lugares: sección del mapa (byte 0x14 de su cabecera, por gMapGroups) → texto.
// Rojo Fuego/Verde Hoja: tabla de punteros desde la sección 0x58 (Kanto); Rubí/Zafiro/Esmeralda: registros de 8 bytes
// (x, y, ancho, alto, puntero) desde la sección 0.
export function nombresMapas3(d) {
  const esP = v => v >= PTR && v < PTR + d.length;
  const cab = p => { if (!esP(p)) return false; const o = p - PTR; return esP(u32(d, o)) && esP(u32(d, o + 4)) && esP(u32(d, o + 8)) && (!u32(d, o + 12) || esP(u32(d, o + 12))) && d[o + 0x14] < 0xd5; };
  let grupos = -1;
  for (let o = 0; o + 120 <= d.length && grupos < 0; o += 4) {
    let k = 0;
    while (k < 30 && esP(u32(d, o + k * 4)) && cab(u32(d, u32(d, o + k * 4) - PTR))) k++;
    if (k === 30) grupos = o;
  }
  if (grupos < 0) return null;
  let tabla = -1, base = 0, paso = 4, desp = 0;
  for (const [s, idx, b, ps, dp] of [['RUTA 1', 13, 0x58, 4, 0], ['ROUTE 1', 13, 0x58, 4, 0], ['RUTA 101', 16, 0, 8, 4], ['ROUTE 101', 16, 0, 8, 4]]) {
    const t = buscar(d, [...codificar(s), 0xff]);
    if (t < 0) continue;
    const pt = u32s(t + PTR);
    for (let q = buscar(d, pt, 0, 4); q >= 0; q = buscar(d, pt, q + 4, 4)) {
      const ini = q - dp - idx * ps;
      if (ini >= 0 && [0, 1, 2].every(k => esP(u32(d, ini + dp + k * ps)))) { tabla = ini; base = b; paso = ps; desp = dp; break; }
    }
    if (tabla >= 0) break;
  }
  if (tabla < 0) return null;
  const seccion = (g, m) => { const pg = u32(d, grupos + g * 4); if (!esP(pg)) return null; const ph = u32(d, pg - PTR + m * 4); return cab(ph) ? d[ph - PTR + 0x14] : null; };
  const nombre = sec => {
    if (sec == null || sec < base) return null;
    const p = u32(d, tabla + desp + (sec - base) * paso);
    return esP(p) ? texto3(d, p - PTR, 40) : null;
  };
  return (g, m) => nombre(seccion(g, m));
}

// Nombres de las clases de entrenador (v0.80): textos de 13 bytes justo antes de la tabla de entrenadores, que empiezan
// por dos «ENTRENADOR» (o «PKMN TRAINER») seguidos. Rojo Fuego ES: 107 clases en 0x239CC4; Esmeralda ES: 66.
export function localizarClases3(d, T) {
  if (!(T > 0)) return null;
  for (const s of ['ENTRENADOR', 'PKMN TRAINER', 'ENTRENADORA']) {
    const e = [...codificar(s), 0xff];
    for (let i = buscar(d, e, Math.max(0, T - 13 * 400)); i >= 0 && i < T; i = buscar(d, e, i + 1)) {
      if (e.every((x, k) => d[i + 13 + k] === x) && T - i >= 13 * 20) return { ini: i, n: Math.floor((T - i) / 13) };
    }
  }
  return null;
}
