// Pokémon salvajes de Cristal (2.ª generación), leídos y escritos en la ROM del usuario.
// Todas las tablas se localizan por su estructura (no por posiciones fijas), así que valen para la ROM
// española y para hacks que no hayan cambiado el formato. Lo que hay en cada una (según el desensamblado
// de la comunidad, pret/pokecrystal, y comprobado en la ROM española):
//
// - Hierba (Johto, Kanto y enjambres): por mapa, 47 bytes: grupo, mapa, 3 tasas (mañana/día/noche) y
//   3 × 7 ranuras (nivel, especie). Probabilidad de las ranuras: 30, 30, 20, 10, 5, 4, 1 %.
// - Agua: por mapa, 9 bytes: grupo, mapa, tasa y 3 ranuras (nivel, especie). Probabilidad: 60, 30, 10 %.
//   Las listas van seguidas: hierba Johto, agua Johto, hierba Kanto, agua Kanto, enjambres hierba y agua,
//   cada una terminada en 0xFF.
// - Pesca: 13 grupos de 7 bytes (tasa, punteros a Caña Vieja, Buena y Súper). Cada caña: entradas de 3 bytes
//   (probabilidad acumulada sobre 255, especie, nivel); especie 0 = hueco de día/noche, cuyo «nivel» es el
//   n.º de una tabla de 4 bytes (especie y nivel de día, especie y nivel de noche).
// - Cabezazo y Golpe Roca: 8 conjuntos (punteros); cada uno, lista frecuente y lista rara de entradas
//   (probabilidad %, especie, nivel) terminadas en 0xFF. Golpe Roca es el último conjunto.
// - Nombres: cabeceras de mapa (9 bytes; el lugar en el byte 5 y el grupo de pesca en el 8) y tabla de lugares
//   (x, y, puntero al nombre).

import { esOroPlata } from './familia2.js';

const BANCO = 0x4000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const P_HIERBA = [30, 30, 20, 10, 5, 4, 1], P_AGUA = [60, 30, 10];
const FRANJAS = [['hierba_manana', 'Hierba (mañana)'], ['hierba_dia', 'Hierba (día)'], ['hierba_noche', 'Hierba (noche)']];
const PESCA_NOMBRES = ['Costa', 'Mar abierto', 'Lago', 'Estanque', 'Dratini', 'Qwilfish (enjambre)', 'Remoraid (enjambre)', 'Gyarados (Lago de la Furia)', 'Dratini (2)', 'Islas Remolino', 'Qwilfish', 'Remoraid', 'Qwilfish (sin enjambre)'];
const CANAS = [['cana_vieja', 'Caña Vieja', 3], ['cana_buena', 'Caña Buena', 4], ['supercana', 'Supercaña', 4]];

const okMapa = (d, o) => d[o] >= 1 && d[o] <= 26 && d[o + 1] >= 1 && d[o + 1] <= 120;
function hierbaOk(d, o) {
  if (!okMapa(d, o)) return false;
  for (let i = 0; i < 3; i++) if (!(d[o + 2 + i] >= 1 && d[o + 2 + i] <= 100)) return false;
  for (let k = 0; k < 21; k++) { const nv = d[o + 5 + 2 * k], e = d[o + 6 + 2 * k]; if (!(nv >= 1 && nv <= 100 && e >= 1 && e <= 251)) return false; }
  return true;
}
function aguaOk(d, o) {
  if (!okMapa(d, o) || !(d[o + 2] >= 1 && d[o + 2] <= 100)) return false;
  for (let k = 0; k < 3; k++) { const nv = d[o + 3 + 2 * k], e = d[o + 4 + 2 * k]; if (!(nv >= 1 && nv <= 100 && e >= 1 && e <= 251)) return false; }
  return true;
}
// Lista de registros válidos que acaba en 0xFF; devuelve el n.º de registros o -1
function lista(d, o, ok, tam) {
  let n = 0;
  while (o + n * tam < d.length && d[o + n * tam] !== 0xff) { if (!ok(d, o + n * tam)) return -1; n++; }
  return n;
}

/** Localiza todas las tablas. Devuelve null si no es una ROM con este formato. */
export function localizar2(d) {
  // Hierba de Johto: la primera lista larga de registros de hierba
  let ini = -1;
  for (let o = 0; o + 47 * 40 < d.length && ini < 0; o++) {
    if (!hierbaOk(d, o)) continue;
    const n = lista(d, o, hierbaOk, 47);
    if (n >= 40) ini = o; else if (n > 0) o += n * 47;
  }
  if (ini < 0) return null;
  const listas = [];
  let o = ini;
  for (const [tipo, region, ok, tam] of [['hierba', 'johto', hierbaOk, 47], ['agua', 'johto', aguaOk, 9], ['hierba', 'kanto', hierbaOk, 47], ['agua', 'kanto', aguaOk, 9], ['hierba', 'enjambre', hierbaOk, 47], ['agua', 'enjambre', aguaOk, 9]]) {
    const n = lista(d, o, ok, tam);
    if (n < 0) return null;
    listas.push({ tipo, region, o, n, tam });
    o += n * tam + 1;
  }
  // Cabeceras de mapa: 26 punteros crecientes a grupos de cabeceras de 9 bytes
  let mapas = null;
  for (let t = 0; t + 52 < d.length && !mapas; t++) {
    if (d[t + 1] >> 6 !== 1 || d[t + 3] >> 6 !== 1 || d[t + 5] >> 6 !== 1) continue; // v1.51: descarte rápido: los punteros van de 0x4000 a 0x7FFF
    const w = [...Array(26)].map((_, i) => u16(d, t + 2 * i));
    if (!w.every(x => x >= 0x4000 && x < 0x8000)) continue;
    let ok = true;
    for (let i = 0; i < 25 && ok; i++) ok = w[i + 1] > w[i] && (w[i + 1] - w[i]) % 9 === 0 && (w[i + 1] - w[i]) / 9 < 120;
    if (!ok) continue;
    const B = Math.floor(t / BANCO) * BANCO;
    if (w.every(x => d[B + x - 0x4000 + 5] < 128)) mapas = { t, B, w };
  }
  // Grupos de pesca: 13 × (tasa, 3 punteros); Caña Vieja 3 entradas, Buena y Súper 4
  let pesca = null;
  for (let t = 0; t + 7 * 13 < d.length && !pesca; t++) {
    let ok = true;
    for (let k = 0; k < 13 && ok; k++) { const e = t + k * 7, a = u16(d, e + 1), b = u16(d, e + 3), c = u16(d, e + 5); ok = a >= 0x4000 && a < 0x8000 && b - a === 9 && c - b === 12; }
    if (ok) pesca = { t, B: Math.floor(t / BANCO) * BANCO, n: 13 };
  }
  // Huecos de día/noche de la pesca: el mayor índice usado + 1 entradas de 4 bytes; empiezan donde acaban las listas de cañas
  if (pesca) {
    let fin = 0, maxT = -1;
    for (let k = 0; k < pesca.n; k++) {
      const e = pesca.t + k * 7, c = pesca.B + u16(d, e + 5) - 0x4000;
      fin = Math.max(fin, c + 12);
      for (const [p, n] of [[u16(d, e + 3), 4], [u16(d, e + 5), 4]]) for (let j = 0; j < n; j++) { const q = pesca.B + p - 0x4000 + j * 3; if (d[q + 1] === 0) maxT = Math.max(maxT, d[q + 2]); }
    }
    // La tabla de huecos está en el mismo banco, después de las cañas; se busca la primera posición con entradas válidas
    for (let o2 = fin; o2 < pesca.B + BANCO - 4 * (maxT + 1); o2++) {
      let ok = true;
      for (let k = 0; k <= maxT && ok; k++) { const q = o2 + k * 4; ok = d[q] >= 1 && d[q] <= 251 && d[q + 1] >= 1 && d[q + 1] <= 100 && d[q + 2] >= 1 && d[q + 2] <= 251 && d[q + 3] >= 1 && d[q + 3] <= 100; }
      if (ok) { pesca.hora = o2; pesca.nHora = maxT + 1; break; }
    }
  }
  // Cabezazo y Golpe Roca: 8 punteros crecientes (o iguales) a listas válidas; el último es Golpe Roca
  let arboles = null;
  const listaArbol = q => { const r = []; while (d[q] !== 0xff) { if (!(d[q] >= 1 && d[q] <= 100 && d[q + 1] >= 1 && d[q + 1] <= 251 && d[q + 2] >= 1 && d[q + 2] <= 100) || r.length > 8) return null; r.push(q); q += 3; } return { entradas: r, fin: q + 1 }; };
  // Oro y Plata: 6 conjuntos (ninguno, bosque, cañón, rocas, sin uso, ciudad); Golpe Roca es el 4.º. El 1.º, el
  // 5.º y el 6.º apuntan a la misma lista y el código del juego los descarta: en esos mapas no sale nada de los árboles.
  if (esOroPlata(d)) for (let t = 0; t + 12 < d.length && !arboles; t++) {
    if (d[t + 1] >> 6 !== 1 || d[t + 3] >> 6 !== 1 || d[t + 5] >> 6 !== 1) continue;
    const w = [...Array(6)].map((_, i) => u16(d, t + 2 * i));
    if (!w.every(x => x >= 0x4000 && x < 0x8000) || w[0] !== w[4] || w[0] !== w[5] || !(w[0] < w[1] && w[1] < w[2] && w[2] < w[3])) continue;
    const B = Math.floor(t / BANCO) * BANCO;
    if (B + w[0] - 0x4000 !== t + 12) continue;
    if (w.every(x => (listaArbol(B + x - 0x4000)?.entradas.length ?? 0) >= 2)) arboles = { t, B, w, roca: 3, sinUso: [0, 4, 5] };
  }
  else for (let t = 0; t + 16 < d.length && !arboles; t++) {
    if (d[t + 1] >> 6 !== 1 || d[t + 3] >> 6 !== 1 || d[t + 5] >> 6 !== 1) continue;
    const w = [...Array(8)].map((_, i) => u16(d, t + 2 * i));
    if (!w.every(x => x >= 0x4000 && x < 0x8000) || !w.every((x, i) => !i || x >= w[i - 1]) || w[0] === w[7]) continue;
    const B = Math.floor(t / BANCO) * BANCO;
    let ok = true;
    for (let i = 1; i < 8 && ok; i++) { const a = listaArbol(B + w[i] - 0x4000); ok = !!a && a.entradas.length >= 2; }
    if (ok) arboles = { t, B, w, roca: 7, sinUso: [] };
  }
  // Mapas con árboles y rocas: (grupo, mapa, conjunto) terminadas en 0xFF, antes de la tabla de conjuntos
  let mapasArbol = [], mapasRoca = [];
  if (arboles) {
    for (let o2 = arboles.B; o2 < arboles.t; o2++) {
      const n = lista(d, o2, (dd, q) => okMapa(dd, q) && dd[q + 2] <= 7, 3);
      if (n >= 10) {
        for (let k = 0; k < n; k++) mapasArbol.push([d[o2 + k * 3], d[o2 + k * 3 + 1], d[o2 + k * 3 + 2]]);
        const r = o2 + n * 3 + 1, m = lista(d, r, (dd, q) => okMapa(dd, q) && dd[q + 2] <= 7, 3);
        if (m > 0) for (let k = 0; k < m; k++) mapasRoca.push([d[r + k * 3], d[r + k * 3 + 1], d[r + k * 3 + 2]]);
        break;
      }
    }
  }
  return { listas, mapas, pesca, arboles, mapasArbol, mapasRoca, listaArbol };
}

/** Nombres de los lugares (tabla de lugares: x, y, puntero al nombre) */
export function nombresLugares(d, texto) {
  // El primer lugar es «ESPECIAL» (x = y = 0). Se busca la tabla por estructura: ≥ 90 entradas de 4 bytes con
  // punteros al mismo banco (en la versión española no van en orden) cuyos textos son nombres de lugar
  for (let t = 0; t + 4 * 90 < d.length; t++) {
    if (d[t] !== 0 || d[t + 1] !== 0) continue;
    let n = 0;
    while (n < 120 && t + n * 4 + 3 < d.length) { const p = u16(d, t + n * 4 + 2); if (p < 0x4000 || p >= 0x8000) break; n++; }
    if (n < 90) continue;
    const B = Math.floor(t / BANCO) * BANCO;
    const nombres = [...Array(n)].map((_, k) => texto(d, B + u16(d, t + k * 4 + 2) - 0x4000, 24));
    let validos = 0;
    while (validos < n && /^[A-ZÁÉÍÓÚÑÜ0-9 .\-’]{3,}$/.test(nombres[validos])) validos++;
    if (validos >= 90) return nombres.slice(0, validos);
  }
  return [];
}

/**
 * Lee los salvajes. `texto(d, o, max)` decodifica un texto del juego; `especie(n)` da el id de la especie n;
 * `propio(s)` pone mayúsculas de nombre propio.
 */
export function leerSalvajes2(d, { texto, especie, propio }) {
  const L = localizar2(d);
  if (!L) return { zonas: [], avisos: ['No se encontraron las tablas de Pokémon salvajes de esta ROM.'] };
  const avisos = [];
  const lugares = nombresLugares(d, (dd, o, m) => texto(dd, o, m).replace(/\s+/g, ' ')).map(s => propio(s));
  // El último grupo de mapas no tiene un puntero después: su tamaño se toma del mayor mapa que usan las tablas
  const n26 = Math.max(0, ...L.listas.flatMap(l => [...Array(l.n)].map((_, k) => (d[l.o + k * l.tam] === 26 ? d[l.o + k * l.tam + 1] : 0))), ...L.mapasArbol.concat(L.mapasRoca).map(([g, m]) => (g === 26 ? m : 0)));
  const cab = (g, m) => {
    if (!L.mapas) return null;
    const { w, B } = L.mapas, n = g < 26 ? (w[g] - w[g - 1]) / 9 : n26;
    if (g < 1 || g > 26 || m < 1 || m > n) return null;
    const h = B + w[g - 1] - 0x4000 + (m - 1) * 9;
    return { lugar: d[h + 5], pesca: d[h + 8] };
  };
  const nombreMapa = (g, m) => lugares[cab(g, m)?.lugar] ?? `Mapa ${g}-${m}`;
  const esp = n => (n ? especie(n) : null);

  const porMapa = new Map();
  const zona = (clave, nombre) => { if (!porMapa.has(clave)) porMapa.set(clave, { id: clave, nombre, metodos: [] }); return porMapa.get(clave); };
  for (const l of L.listas) {
    for (let k = 0; k < l.n; k++) {
      const o = l.o + k * l.tam, g = d[o], m = d[o + 1];
      const enj = l.region === 'enjambre';
      const z = zona(`cr${enj ? '-enjambre' : ''}-${g}-${m}`, nombreMapa(g, m) + (enj ? ' (enjambre)' : ''));
      z.orden ??= o;
      if (l.tipo === 'hierba') {
        FRANJAS.forEach(([clave, nombre], f) => z.metodos.push({ clave, nombre, tasa: d[o + 2 + f], nivel_unico: true,
          ranuras: P_HIERBA.map((p, j) => { const q = o + 5 + f * 14 + j * 2; return { especie: esp(d[q + 1]), nivel_min: d[q], nivel_max: d[q], prob: p, crudo: { forma: 0 } }; }) }));
      } else {
        z.metodos.push({ clave: 'surf', nombre: 'Surf', tasa: d[o + 2], nivel_unico: true,
          ranuras: P_AGUA.map((p, j) => { const q = o + 3 + j * 2; return { especie: esp(d[q + 1]), nivel_min: d[q], nivel_max: d[q], prob: p, crudo: { forma: 0 } }; }) });
      }
    }
  }
  const zonas = [...porMapa.values()].sort((a, b) => a.orden - b.orden).map(({ orden, ...z }) => z);
  // Varios mapas con el mismo lugar (plantas de una torre, zonas de una cueva): se numeran en orden de la tabla
  const veces = new Map(), cuenta = new Map();
  for (const z of zonas) veces.set(z.nombre, (veces.get(z.nombre) ?? 0) + 1);
  for (const z of zonas) if (veces.get(z.nombre) > 1) { const n = (cuenta.get(z.nombre) ?? 0) + 1; cuenta.set(z.nombre, n); z.nombre = z.nombre.replace(/( \(enjambre\))?$/, ` (zona ${n})$1`); }
  const conAgua = new Set(L.listas.filter(l => l.tipo === 'agua' && l.region !== 'enjambre').flatMap(l => [...Array(l.n)].map((_, k) => `${d[l.o + k * 9]}-${d[l.o + k * 9 + 1]}`)));

  // Pesca. Grupos con las mismas listas (mismos punteros) se juntan en una zona; los huecos de día/noche que usa más
  // de un grupo se avisan en el nombre, porque cambiarlos afecta a todos.
  if (L.pesca) {
    const usan = new Map(), usanAgua = new Map();
    if (L.mapas) for (let g = 1; g <= 26; g++) {
      const n = g < 26 ? (L.mapas.w[g] - L.mapas.w[g - 1]) / 9 : n26;
      for (let m = 1; m <= n; m++) { const c = cab(g, m); if (!c?.pesca) continue; for (const [mp, ok] of [[usan, true], [usanAgua, conAgua.has(`${g}-${m}`)]]) if (ok) { if (!mp.has(c.pesca)) mp.set(c.pesca, new Set()); mp.get(c.pesca).add(nombreMapa(g, m)); } }
    }
    const grupos = new Map(); // punteros → { ks }
    for (let k = 0; k < L.pesca.n; k++) { const e = L.pesca.t + k * 7, clave = [...d.slice(e, e + 7)].join(','); if (!grupos.has(clave)) grupos.set(clave, []); grupos.get(clave).push(k); }
    const horaDe = new Map(); // hueco → nombres de grupo
    for (const ks of grupos.values()) {
      const e = L.pesca.t + ks[0] * 7;
      for (let i = 1; i < 3; i++) { const p = L.pesca.B + u16(d, e + 1 + i * 2) - 0x4000; for (let j = 0; j < 4; j++) if (d[p + j * 3 + 1] === 0) { const t = d[p + j * 3 + 2]; if (!horaDe.has(t)) horaDe.set(t, new Set()); horaDe.get(t).add(ks[0]); } }
    }
    const nombreGrupo = k => PESCA_NOMBRES[k] ?? `grupo ${k + 1}`;
    for (const ks of grupos.values()) {
      const k0 = ks[0], e = L.pesca.t + k0 * 7, metodos = [];
      for (const [i, [clave, nombre, n]] of CANAS.entries()) {
        const p = L.pesca.B + u16(d, e + 1 + i * 2) - 0x4000;
        let ant = 0;
        const ranuras = [], huecos = [];
        for (let j = 0; j < n; j++) {
          const q = p + j * 3, acum = d[q], prob = Math.round(((acum - ant) * 100) / 255);
          ant = acum;
          if (d[q + 1] !== 0) { ranuras.push({ especie: esp(d[q + 1]), nivel_min: d[q + 2], nivel_max: d[q + 2], prob, crudo: { forma: 0, ranura: j } }); continue; }
          // Hueco de día/noche: se edita como dos métodos aparte (de día, de noche)
          const t = d[q + 2];
          if (L.pesca.hora == null || t >= L.pesca.nHora) continue;
          const h = L.pesca.hora + t * 4;
          const otros = [...(horaDe.get(t) ?? [])].filter(x => x !== k0).map(nombreGrupo);
          for (const [cl, nm, desp] of [['dia', 'de día', 0], ['noche', 'de noche', 2]])
            huecos.push({ clave: `${clave}_${cl}_${t}`, nombre: `${nombre} (${nm})${otros.length ? ` · compartido con ${otros.join(', ')}` : ''}`, tasa: d[e], nivel_unico: true, hueco_hora: t,
              ranuras: [{ especie: esp(d[h + desp]), nivel_min: d[h + desp + 1], nivel_max: d[h + desp + 1], prob, crudo: { forma: 0 } }] });
        }
        metodos.push({ clave, nombre, tasa: d[e], nivel_unico: true, ranuras }, ...huecos);
      }
      const todos = new Set(), agua = new Set();
      for (const k of ks) { for (const x of usan.get(k + 1) ?? []) todos.add(x); for (const x of usanAgua.get(k + 1) ?? []) agua.add(x); }
      const sitios = [...(agua.size ? agua : todos)];
      zonas.push({ id: `cr-pesca-${k0 + 1}`, nombre: `Pesca: ${ks.map(nombreGrupo).join(' y ')}`,
        descripcion: sitios.length ? `Se pesca así en: ${sitios.join(', ')}.` : 'Ningún mapa lo usa de forma fija: se activa con enjambres o eventos.', metodos });
    }
  }

  // Cabezazo y Golpe Roca. Conjuntos que apuntan a la misma lista se juntan; el nombre sale de los lugares que lo usan.
  if (L.arboles) {
    const { w, B } = L.arboles;
    const vistos = new Map();
    for (let s = 0; s < w.length; s++) {
      if (L.arboles.sinUso.includes(s)) continue;
      if (vistos.has(w[s])) { vistos.get(w[s]).sets.push(s); continue; }
      const roca = s === L.arboles.roca, metodos = [];
      let q = B + w[s] - 0x4000;
      for (const [cl, nm] of roca ? [['golpe_roca', 'Golpe Roca']] : [['cabezazo', 'Cabezazo (frecuente)'], ['cabezazo_raro', 'Cabezazo (raro)']]) {
        const l = L.listaArbol(q);
        if (!l) break;
        metodos.push({ clave: cl, nombre: nm, tasa: null, nivel_unico: true, ranuras: l.entradas.map(e => ({ especie: esp(d[e + 1]), nivel_min: d[e + 2], nivel_max: d[e + 2], prob: d[e], crudo: { forma: 0 } })) });
        q = l.fin;
      }
      vistos.set(w[s], { s, sets: [s], metodos, roca });
    }
    for (const e of vistos.values()) {
      const fuente = e.roca ? L.mapasRoca : L.mapasArbol.filter(x => e.sets.includes(x[2]));
      const sitios = [...new Set(fuente.map(([g, m]) => nombreMapa(g, m)))];
      const corto = sitios.slice(0, 3).join(', ') + (sitios.length > 3 ? '…' : '');
      zonas.push({ id: `cr-arbol-${e.s}`, nombre: e.roca ? 'Golpe Roca' : `Cabezazo: ${corto || `conjunto ${e.s + 1}`}`,
        descripcion: sitios.length ? `${e.roca ? 'Rocas' : 'Árboles'} de: ${sitios.join(', ')}.` : 'Ningún mapa usa este conjunto.', metodos: e.metodos });
    }
  }
  if (!L.pesca) avisos.push('No se encontraron las tablas de pesca.');
  if (!L.arboles) avisos.push('No se encontraron las tablas de Cabezazo y Golpe Roca.');
  return { zonas, avisos };
}

/**
 * Escribe en la ROM los salvajes editados. `poner(off, bytes)`; `indice(id)` da el n.º de especie (1-251).
 * Las ranuras no se pueden vaciar ni añadir: el formato del juego es fijo.
 */
export function escribirSalvajes2(d, poner, zonasBase, zonasEd, indice) {
  const L = localizar2(d);
  if (!L) throw new Error('no se encontraron las tablas de Pokémon salvajes');
  const cambios = [], noAplicados = [];
  const base = new Map(zonasBase.map(z => [z.id, z]));
  const horas = new Map(); // hueco → { valor, zona }
  const ok = (r, z, m) => {
    if (!r.especie) throw new Error(`${m.nombre}: todas las ranuras necesitan un Pokémon`);
    const n = indice(r.especie);
    if (!(n >= 1 && n <= 251)) throw new Error(`${m.nombre}: «${r.especie}» no existe en este juego`);
    if (!(r.nivel_min >= 1 && r.nivel_min <= 100) || r.nivel_min !== r.nivel_max) throw new Error(`${m.nombre}: cada ranura tiene un solo nivel, entre 1 y 100`);
    return n;
  };
  for (const z of zonasEd) {
    const b = base.get(z.id);
    if (!b) { noAplicados.push(`${z.nombre}: no se pueden añadir zonas nuevas.`); continue; }
    if (JSON.stringify(b.metodos) === JSON.stringify(z.metodos)) continue;
    try {
      for (const met of z.metodos) { const bm = b.metodos.find(x => x.clave === met.clave); if (!bm || bm.ranuras.length !== met.ranuras.length) throw new Error(`${met.nombre}: no se pueden añadir ni quitar ranuras ni formas de encuentro`); }
      const mm = /^cr(-enjambre)?-(\d+)-(\d+)$/.exec(z.id);
      if (mm) {
        const enj = !!mm[1], g = +mm[2], m = +mm[3];
        for (const l of L.listas.filter(x => (x.region === 'enjambre') === enj)) for (let k = 0; k < l.n; k++) {
          const o = l.o + k * l.tam;
          if (d[o] !== g || d[o + 1] !== m) continue;
          if (l.tipo === 'hierba') FRANJAS.forEach(([clave], f) => { const met = z.metodos.find(x => x.clave === clave); if (met) met.ranuras.forEach((r, j) => { const n = ok(r, z, met); poner(o + 5 + f * 14 + j * 2, [r.nivel_min, n]); }); });
          else { const met = z.metodos.find(x => x.clave === 'surf'); if (met) met.ranuras.forEach((r, j) => { const n = ok(r, z, met); poner(o + 3 + j * 2, [r.nivel_min, n]); }); }
        }
      } else if (z.id.startsWith('cr-pesca-')) {
        const k = +z.id.slice(9) - 1, e = L.pesca.t + k * 7;
        for (const [i, [clave]] of CANAS.entries()) {
          const met = z.metodos.find(x => x.clave === clave);
          const p = L.pesca.B + u16(d, e + 1 + i * 2) - 0x4000;
          const bm = b.metodos.find(x => x.clave === clave);
          if (!met || !bm) continue;
          if (met.ranuras.length !== bm.ranuras.length) throw new Error(`${met.nombre}: no se pueden añadir ni quitar ranuras`);
          // La posición de cada ranura en la lista del juego se toma de la lectura original (el editor no la conserva)
          met.ranuras.forEach((r, j) => { const n = ok(r, z, met); const q = p + bm.ranuras[j].crudo.ranura * 3; poner(q + 1, [n, r.nivel_min]); });
        }
        for (const met of z.metodos.filter(x => x.hueco_hora != null)) {
          const bm = b.metodos.find(x => x.clave === met.clave);
          if (JSON.stringify(bm) === JSON.stringify(met)) continue;
          const r = met.ranuras[0], n = ok(r, z, met), desp = met.clave.includes('_noche_') ? 2 : 0;
          const clave = `${met.hueco_hora}-${desp}`, valor = `${n}-${r.nivel_min}`;
          if (horas.has(clave) && horas.get(clave).valor !== valor) throw new Error(`el hueco de ${desp ? 'noche' : 'día'} lo comparte con «${horas.get(clave).zona}» y tiene valores distintos; pon el mismo Pokémon y nivel en ambos`);
          horas.set(clave, { valor, zona: z.nombre });
          poner(L.pesca.hora + met.hueco_hora * 4 + desp, [n, r.nivel_min]);
        }
      } else if (z.id.startsWith('cr-arbol-')) {
        const s = +z.id.slice(9);
        let q = L.arboles.B + L.arboles.w[s] - 0x4000;
        for (const met of z.metodos) {
          const l = L.listaArbol(q);
          if (!l || l.entradas.length !== met.ranuras.length) throw new Error('la lista del juego no coincide');
          met.ranuras.forEach((r, j) => { const n = ok(r, z, met); poner(l.entradas[j] + 1, [n, r.nivel_min]); });
          q = l.fin;
        }
      } else { noAplicados.push(`${z.nombre}: zona desconocida.`); continue; }
      cambios.push(`${z.nombre}: Pokémon salvajes`);
    } catch (err) { noAplicados.push(`${z.nombre}: ${err.message}.`); }
  }
  return { cambios, noAplicados };
}
