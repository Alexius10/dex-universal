// Pokémon salvajes por zona. Cada zona tiene una o varias formas de encuentro (hierba, surf, pesca…)
// con sus ranuras: especie, nivel mínimo y máximo y probabilidad (fija por posición en cada juego).

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const w16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = (v >> 8) & 255; };

export const TEMPORADAS = ['primavera', 'verano', 'otoño', 'invierno'];

// ---- 5.ª generación: 7 tasas + relleno, y ranuras de 4 bytes (especie | forma << 11, nivel mín., nivel máx.)
const P12 = [20, 20, 10, 10, 10, 10, 5, 5, 4, 4, 1, 1], SURF = [60, 30, 5, 4, 1], PESCA = [40, 40, 15, 4, 1];
const M5 = [
  ['hierba', 'Hierba', P12], ['hierba_oscura', 'Hierba alta', P12], ['hierba_movida', 'Hierba que se mueve', P12],
  ['surf', 'Surf', SURF], ['surf_ondas', 'Agua con ondas', SURF], ['pesca', 'Pesca', PESCA], ['pesca_ondas', 'Pesca en ondas', PESCA],
];
const TAM5 = 232;

export function leerZona5(d) {
  const temporadas = Math.max(1, Math.floor(d.length / TAM5));
  const metodos = [];
  for (let t = 0; t < temporadas; t++) {
    const b = t * TAM5;
    let o = b + 8;
    M5.forEach(([clave, nombre, prob], k) => {
      const tasa = d[b + k];
      const ranuras = prob.map((p, j) => { const v = u16(d, o + j * 4); return { esp: v & 0x7ff, forma: v >> 11, min: d[o + j * 4 + 2], max: d[o + j * 4 + 3], prob: p }; });
      o += prob.length * 4;
      if (tasa && ranuras.some(r => r.esp)) metodos.push({ clave, nombre, temporada: temporadas > 1 ? t : null, tasa, ranuras });
    });
  }
  return { temporadas, metodos };
}

export function escribirZona5(d, metodos) {
  const out = d.slice();
  for (const m of metodos) {
    const t = m.temporada ?? 0, b = t * TAM5;
    let o = b + 8;
    for (const [clave, , prob] of M5) {
      if (clave === m.clave) {
        m.ranuras.forEach((r, j) => { w16(out, o + j * 4, (r.esp & 0x7ff) | ((r.forma ?? 0) << 11)); out[o + j * 4 + 2] = r.min; out[o + j * 4 + 3] = r.max; });
        break;
      }
      o += prob.length * 4;
    }
  }
  return out;
}

/** Nombres únicos: "Ruta 4", "Ruta 4 (2)"… */
export function nombresUnicos(lista) {
  const vistos = new Map();
  return lista.map(n => { const k = (vistos.get(n) ?? 0) + 1; vistos.set(n, k); return k === 1 ? n : `${n} (${k})`; });
}

// ---- 4.ª generación
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const w32 = (d, o, v) => { w16(d, o, v & 0xffff); w16(d, o + 2, v >>> 16); };
const ROCA = [90, 10];
// Platino: hierba (tasa u32 + 12 × (nivel u32, especie u32)); agua: tasa u32 + 5 × (máx, mín, relleno, especie u32)
const FRANJAS_PT = [['hierba_dia', 'Hierba de día (ranuras 3 y 4)', 108], ['hierba_noche', 'Hierba de noche (ranuras 3 y 4)', 116]];
// v1.56: ranuras de la hierba que se cambian con el Pokéradar, en un enjambre o con un cartucho de GBA puesto. La mayoría de las
// zonas repiten ahí lo que ya hay en la hierba: solo se enseñan las que son distintas; las iguales siguen a la hierba al escribir.
const EXTRAS_PT = [['enjambre', 'Enjambre (ranuras 1 y 2)', 100, [0, 1], 'enjambre'], ['radar', 'Pokéradar (ranuras 5, 6, 11 y 12)', 124, [4, 5, 10, 11], 'radar'],
  ...[['rubi', 'Rubí', 164], ['zafiro', 'Zafiro', 172], ['esmeralda', 'Esmeralda', 180], ['rojo_fuego', 'Rojo Fuego', 188], ['verde_hoja', 'Verde Hoja', 196]].map(([k, n, o]) => [`gba_${k}`, `Con el cartucho de ${n} (ranuras 9 y 10)`, o, [8, 9], 'gba'])];
/** v1.65: sin los grupos que repiten la hierba (al leer la ROM no se enseñan aparte) */
export const sinRepetidos4 = metodos => { const h = metodos?.find(m => m.clave === 'hierba'); return !h ? metodos : metodos.filter(m => { const x = EXTRAS_PT.find(y => y[0] === m.clave); return !x || m.ranuras.some((r, j) => r.especie !== h.ranuras[x[3][j]]?.especie); }); };
const AGUA_PT = [['surf', 'Surf', 204, SURF], ['cana_vieja', 'Caña Vieja', 292, [60, 30, 5, 4, 1]], ['cana_buena', 'Caña Buena', 336, PESCA], ['supercana', 'Supercaña', 380, PESCA]];
// HeartGold/SoulSilver: tasas u8; niveles de hierba comunes y especies de mañana, día y noche; agua: 5 × (mín, máx, especie u16)
const HIERBA_HG = [['hierba_manana', 'Hierba (mañana)', 20], ['hierba_dia', 'Hierba (día)', 44], ['hierba_noche', 'Hierba (noche)', 68]];
const AGUA_HG = [['surf', 'Surf', 1, 100, SURF], ['golpe_roca', 'Golpe Roca', 2, 120, ROCA], ['cana_vieja', 'Caña Vieja', 3, 128, [60, 30, 5, 4, 1]], ['cana_buena', 'Caña Buena', 4, 148, PESCA], ['supercana', 'Supercaña', 5, 168, PESCA]];

const sinnoh = fam => fam === 'pt' || fam === 'dp'; // v1.65: Diamante y Perla usan el mismo formato
export function leerZona4(d, fam) {
  const metodos = [];
  if (sinnoh(fam)) {
    const tasa = u32(d, 0);
    const ranuras = P12.map((p, j) => { const n = u32(d, 4 + j * 8); return { esp: u32(d, 8 + j * 8), forma: 0, min: n, max: n, prob: p }; });
    if (tasa && ranuras.some(r => r.esp)) metodos.push({ clave: 'hierba', nombre: 'Hierba', tasa, nivel_unico: true, ranuras });
    // De día y de noche sustituyen a las ranuras 3 y 4 de la hierba (con sus niveles)
    if (tasa) for (const [clave, nombre, o] of FRANJAS_PT) {
      const rs = [0, 1].map(j => ({ esp: u32(d, o + j * 4), forma: 0, min: ranuras[2 + j].min, max: ranuras[2 + j].max, prob: 10 }));
      if (rs.some(r => r.esp)) metodos.push({ clave, nombre, tasa, sin_nivel: true, ranuras: rs });
    }
    if (tasa) for (const [clave, nombre, o, rs0, condicion] of EXTRAS_PT) {
      const rs = rs0.map((s, j) => ({ esp: u32(d, o + j * 4), forma: 0, min: ranuras[s].min, max: ranuras[s].max, prob: P12[s] }));
      if (rs.every(r => r.esp) && rs.some((r, j) => r.esp !== ranuras[rs0[j]].esp)) metodos.push({ clave, nombre, tasa, sin_nivel: true, condicion, ranuras: rs });
    }
    for (const [clave, nombre, o, prob] of AGUA_PT) {
      const t = u32(d, o);
      const rs = prob.map((p, j) => { const b = o + 4 + j * 8; return { esp: u32(d, b + 4), forma: 0, min: d[b + 1], max: d[b], prob: p }; });
      if (t && rs.some(r => r.esp)) metodos.push({ clave, nombre, tasa: t, ranuras: rs });
    }
  } else {
    if (d[0]) for (const [clave, nombre, o] of HIERBA_HG) {
      const ranuras = P12.map((p, j) => ({ esp: u16(d, o + j * 2), forma: 0, min: d[8 + j], max: d[8 + j], prob: p }));
      if (ranuras.some(r => r.esp)) metodos.push({ clave, nombre, tasa: d[0], nivel_unico: true, grupo_niveles: 'hierba', ranuras });
    }
    for (const [clave, nombre, ti, o, prob] of AGUA_HG) {
      const rs = prob.map((p, j) => { const b = o + j * 4; return { esp: u16(d, b + 2), forma: 0, min: d[b], max: d[b + 1], prob: p }; });
      if (d[ti] && rs.some(r => r.esp)) metodos.push({ clave, nombre, tasa: d[ti], ranuras: rs });
    }
  }
  return { temporadas: 1, metodos };
}

export function escribirZona4(d, metodos, fam) {
  const out = d.slice();
  for (const m of metodos) {
    if (sinnoh(fam)) {
      const fr = FRANJAS_PT.find(x => x[0] === m.clave) ?? EXTRAS_PT.find(x => x[0] === m.clave);
      if (fr) { m.ranuras.forEach((r, j) => w32(out, fr[2] + j * 4, r.esp)); continue; }
      if (m.clave === 'hierba') { m.ranuras.forEach((r, j) => { if (r.min !== r.max) throw new Error(`${m.nombre}: cada ranura de hierba tiene un solo nivel`); w32(out, 4 + j * 8, r.min); w32(out, 8 + j * 8, r.esp); });
        for (const [, , o, rs0] of EXTRAS_PT) if (rs0.every((s, j) => u32(d, o + j * 4) === u32(d, 8 + s * 8))) rs0.forEach((s, j) => w32(out, o + j * 4, m.ranuras[s].esp)); // iguales que la hierba: la siguen
        continue; }
      const a = AGUA_PT.find(x => x[0] === m.clave);
      if (!a) throw new Error(`${m.nombre}: forma de encuentro desconocida`);
      m.ranuras.forEach((r, j) => { const b = a[2] + 4 + j * 8; out[b] = r.max; out[b + 1] = r.min; w32(out, b + 4, r.esp); });
    } else {
      const h = HIERBA_HG.find(x => x[0] === m.clave);
      if (h) {
        m.ranuras.forEach((r, j) => { if (r.min !== r.max) throw new Error(`${m.nombre}: cada ranura de hierba tiene un solo nivel`); out[8 + j] = r.min; w16(out, h[2] + j * 2, r.esp); });
        continue;
      }
      const a = AGUA_HG.find(x => x[0] === m.clave);
      if (!a) throw new Error(`${m.nombre}: forma de encuentro desconocida`);
      m.ranuras.forEach((r, j) => { const b = a[3] + j * 4; out[b] = r.min; out[b + 1] = r.max; w16(out, b + 2, r.esp); });
    }
  }
  // Los niveles de hierba de HG/SS son comunes: las tres franjas deben coincidir
  if (!sinnoh(fam)) {
    const hs = metodos.filter(m => m.grupo_niveles === 'hierba');
    for (const m of hs) m.ranuras.forEach((r, j) => { if (out[8 + j] !== r.min) throw new Error('los niveles de la hierba deben ser iguales en mañana, día y noche'); });
  }
  return out;
}

// v1.56: listas sueltas de Platino (encdata_ex.narc): cada archivo, una lista de especies (u32). Los niveles los pone el código del
// juego (miel y Feebas) o la hierba de la zona (Jardín Trofeo y Gran Pantano)
export const RUTA_SUELTOS4 = 'arc/encdata_ex.narc', SUELTOS4 = 1000;
const MIEL = [40, 20, 20, 10, 5, 5], REPARTO = n => Array(n).fill(Math.round(1000 / n) / 10);
const S4 = [
  { nombre: 'Árboles de miel', descripcion: 'Los 21 árboles de Sinnoh. Los niveles (del 5 al 15) los pone el juego. En la mayoría sale el grupo común el 70 % de las veces, el poco común el 20 % y nada el 10 %; en cuatro de ellos, distintos en cada partida, puede salir también el raro (1 %).',
    m: [[2, 'miel_comun', 'Común', MIEL, 5, 15, 'miel'], [3, 'miel_poco', 'Poco común', MIEL, 5, 15, 'miel'], [4, 'miel_raro', 'Raro (cuatro árboles, 1 %)', MIEL, 5, 15, 'miel']] },
  { nombre: 'Monte Corona: baldosas de Feebas', descripcion: 'El Pokémon que solo pica en cuatro casillas del agua, distintas cada día. Los niveles (del 10 al 20) los pone el juego.', m: [[0, 'feebas', 'Pesca en las casillas especiales', [100], 10, 20, 'feebas']] },
  { nombre: 'Jardín Trofeo: Pokémon del día', descripcion: 'El dueño de la mansión anuncia uno cada día, al azar, con la Pokédex Nacional. Ese y el del día anterior ocupan las ranuras 7 y 8 de la hierba del jardín, con sus niveles.', m: [[8, 'trofeo', 'Uno al azar cada día', REPARTO(16), 22, 22, 'dia']] },
  { nombre: 'Gran Pantano: Pokémon del día', descripcion: 'Cada día, cada área del pantano tiene uno al azar de la lista, en las ranuras 7 y 8 de la hierba y con sus niveles.', m: [[10, 'pantano', 'Antes de la Pokédex Nacional', REPARTO(32), 27, 30, 'dia'], [9, 'pantano_nacional', 'Con la Pokédex Nacional', REPARTO(32), 27, 30, 'dia']] },
];
// v1.65: en Perla los árboles de miel usan las listas 5, 6 y 7
const mielDe = (f, perla) => (perla && f >= 2 && f <= 4 ? f + 3 : f);
export const leerSueltos4 = (fs0, perla = false) => { const fs = perla ? fs0.map((x, k) => fs0[mielDe(k, true)]) : fs0; return S4.map((z, k) => ({ indice: SUELTOS4 + k, nombre: z.nombre, descripcion: z.descripcion, temporadas: 1,
  metodos: z.m.filter(([f, , , p]) => fs[f]?.length >= p.length * 4).map(([f, clave, nombre, p, min, max, condicion]) => ({ clave, nombre, temporada: null, tasa: null, sin_nivel: true, nivel_fijo: true, condicion, ranuras: p.map((prob, j) => ({ esp: u32(fs[f], j * 4), forma: 0, min, max, prob })) })) })).filter(z => z.metodos.length && z.metodos.every(m => m.ranuras.every(r => r.esp > 0 && r.esp < 2048))); };
export function escribirSueltos4(fs, indice, metodos, perla = false) {
  for (const m of metodos) { const x = S4[indice - SUELTOS4].m.find(y => y[1] === m.clave); const f = mielDe(x[0], perla); fs[f] = fs[f].slice(); m.ranuras.forEach((r, j) => w32(fs[f], j * 4, r.esp)); }
}

/** Tabla de cabeceras de mapa de la 4.ª generación en el arm9: registros de 24 bytes con la zona de
 *  encuentros (HG/SS: u8 en 0; Platino: u16 en 14) y el nombre de lugar (u8 en 18). */
export function cabecerasMapa4(a9, fam, nEnc, nLug, todas = false) { // v1.54: todas = también los mapas sin salvajes, con sus eventos
  const pt = sinnoh(fam), NADA = pt ? 0xffff : 0xff;
  let mejor = null;
  for (let ini = 0; ini + 24 * 300 <= a9.length; ini += 4) {
    let n = 0;
    while (ini + (n + 1) * 24 <= a9.length) {
      const b = ini + n * 24, w = pt ? u16(a9, b + 14) : a9[b];
      if (!((w < nEnc || w === NADA) && a9[b + 18] < nLug)) break;
      n++;
    }
    if (n > 300 && (!mejor || n > mejor.n)) mejor = { ini, n };
    if (n > 300) ini += n * 24 - 4;
  }
  if (!mejor) return [];
  const r = [];
  for (let k = 0; k < mejor.n; k++) { const b = mejor.ini + k * 24, w = pt ? u16(a9, b + 14) : a9[b]; if (w !== NADA || todas) r.push({ zona: w, lugar: a9[b + 18], ...(todas ? { eventos: u16(a9, b + 16) } : {}) }); }
  return r;
}
