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
const AGUA_PT = [['surf', 'Surf', 204, SURF], ['cana_vieja', 'Caña Vieja', 292, [60, 30, 5, 4, 1]], ['cana_buena', 'Caña Buena', 336, PESCA], ['supercana', 'Supercaña', 380, PESCA]];
// HeartGold/SoulSilver: tasas u8; niveles de hierba comunes y especies de mañana, día y noche; agua: 5 × (mín, máx, especie u16)
const HIERBA_HG = [['hierba_manana', 'Hierba (mañana)', 20], ['hierba_dia', 'Hierba (día)', 44], ['hierba_noche', 'Hierba (noche)', 68]];
const AGUA_HG = [['surf', 'Surf', 1, 100, SURF], ['golpe_roca', 'Golpe Roca', 2, 120, ROCA], ['cana_vieja', 'Caña Vieja', 3, 128, [60, 30, 5, 4, 1]], ['cana_buena', 'Caña Buena', 4, 148, PESCA], ['supercana', 'Supercaña', 5, 168, PESCA]];

export function leerZona4(d, fam) {
  const metodos = [];
  if (fam === 'pt') {
    const tasa = u32(d, 0);
    const ranuras = P12.map((p, j) => { const n = u32(d, 4 + j * 8); return { esp: u32(d, 8 + j * 8), forma: 0, min: n, max: n, prob: p }; });
    if (tasa && ranuras.some(r => r.esp)) metodos.push({ clave: 'hierba', nombre: 'Hierba', tasa, nivel_unico: true, ranuras });
    // De día y de noche sustituyen a las ranuras 3 y 4 de la hierba (con sus niveles)
    if (tasa) for (const [clave, nombre, o] of FRANJAS_PT) {
      const rs = [0, 1].map(j => ({ esp: u32(d, o + j * 4), forma: 0, min: ranuras[2 + j].min, max: ranuras[2 + j].max, prob: 10 }));
      if (rs.some(r => r.esp)) metodos.push({ clave, nombre, tasa, sin_nivel: true, ranuras: rs });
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
    if (fam === 'pt') {
      const fr = FRANJAS_PT.find(x => x[0] === m.clave);
      if (fr) { m.ranuras.forEach((r, j) => w32(out, fr[2] + j * 4, r.esp)); continue; }
      if (m.clave === 'hierba') { m.ranuras.forEach((r, j) => { if (r.min !== r.max) throw new Error(`${m.nombre}: cada ranura de hierba tiene un solo nivel`); w32(out, 4 + j * 8, r.min); w32(out, 8 + j * 8, r.esp); }); continue; }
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
  if (fam !== 'pt') {
    const hs = metodos.filter(m => m.grupo_niveles === 'hierba');
    for (const m of hs) m.ranuras.forEach((r, j) => { if (out[8 + j] !== r.min) throw new Error('los niveles de la hierba deben ser iguales en mañana, día y noche'); });
  }
  return out;
}

/** Tabla de cabeceras de mapa de la 4.ª generación en el arm9: registros de 24 bytes con la zona de
 *  encuentros (HG/SS: u8 en 0; Platino: u16 en 14) y el nombre de lugar (u8 en 18). */
export function cabecerasMapa4(a9, fam, nEnc, nLug, todas = false) { // v1.54: todas = también los mapas sin salvajes, con sus eventos
  const pt = fam === 'pt', NADA = pt ? 0xffff : 0xff;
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
