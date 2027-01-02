// Estructura PK5 (Pokémon de Gen 5): cifrado, barajado de bloques y campos.
const ORDENES = ['ABCD','ABDC','ACBD','ACDB','ADBC','ADCB','BACD','BADC','BCAD','BCDA','BDAC','BDCA',
  'CABD','CADB','CBAD','CBDA','CDAB','CDBA','DABC','DACB','DBAC','DBCA','DCAB','DCBA'];

function xorLCG(datos, semilla) {
  const out = new Uint8Array(datos.length);
  let s = semilla >>> 0;
  for (let i = 0; i < datos.length; i += 2) {
    s = (Math.imul(s, 0x41c64e6d) + 0x6073) >>> 0;
    const k = s >>> 16;
    out[i] = datos[i] ^ (k & 0xff);
    out[i + 1] = datos[i + 1] ^ (k >>> 8);
  }
  return out;
}
const rd16 = (b, o) => b[o] | (b[o + 1] << 8);
const rd32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const wr16 = (b, o, v) => { b[o] = v & 0xff; b[o + 1] = (v >>> 8) & 0xff; };
const wr32 = (b, o, v) => { for (let i = 0; i < 4; i++) b[o + i] = (v >>> (8 * i)) & 0xff; };
export { rd16, rd32, wr16, wr32 };

export function sumaPK(plano) {
  let s = 0;
  for (let i = 8; i < 136; i += 2) s = (s + rd16(plano, i)) & 0xffff;
  return s;
}

export function descifrar(pk) {
  const pid = rd32(pk, 0), chk = rd16(pk, 6);
  const cuerpo = xorLCG(pk.subarray(8, 136), chk);
  const orden = ORDENES[((pid >>> 13) & 31) % 24];
  const plano = new Uint8Array(pk.length);
  plano.set(pk.subarray(0, 8));
  for (let i = 0; i < 4; i++) plano.set(cuerpo.subarray(i * 32, (i + 1) * 32), 8 + 'ABCD'.indexOf(orden[i]) * 32);
  if (pk.length > 136) plano.set(xorLCG(pk.subarray(136), pid), 136);
  return plano;
}

export function cifrar(plano) {
  const pid = rd32(plano, 0);
  const p = new Uint8Array(plano);
  wr16(p, 6, sumaPK(p));
  const orden = ORDENES[((pid >>> 13) & 31) % 24];
  const cuerpo = new Uint8Array(128);
  for (let i = 0; i < 4; i++) { const k = 'ABCD'.indexOf(orden[i]); cuerpo.set(p.subarray(8 + k * 32, 8 + (k + 1) * 32), i * 32); }
  const out = new Uint8Array(p.length);
  out.set(p.subarray(0, 8));
  out.set(xorLCG(cuerpo, rd16(p, 6)), 8);
  if (p.length > 136) out.set(xorLCG(p.subarray(136), pid), 136);
  return out;
}

/** Letra para el juego: los signos de macho y hembra tienen los suyos */
export const aJuego = ch => (ch === '♂' ? 0x246d : ch === '♀' ? 0x246e : ch.charCodeAt(0));
export function textoUTF16(b, o, max) {
  let s = '';
  for (let i = 0; i < max; i++) {
    const c = rd16(b, o + i * 2);
    if (c === 0xffff || c === 0) break;
    s += c === 0x246d ? '♂' : c === 0x246e ? '♀' : String.fromCharCode(c);
  }
  return s;
}

const ORDEN_STATS = ['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];

/** Campos legibles de un PK5 descifrado. */
export function leerCampos(d) {
  const ivw = rd32(d, 0x38);
  const iv = {}, ev = {};
  ORDEN_STATS.forEach((s, i) => { iv[s] = (ivw >>> (5 * i)) & 31; ev[s] = d[0x18 + i]; });
  const pid = rd32(d, 0), tid = rd16(d, 0x0c), sid = rd16(d, 0x0e);
  const c = {
    pid, especie: rd16(d, 0x08), objeto: rd16(d, 0x0a), tid, sid, exp: rd32(d, 0x10), amistad: d[0x14], habilidad: d[0x15],
    idioma: d[0x17], ev, movimientos: [0, 1, 2, 3].map(i => rd16(d, 0x28 + i * 2)), pp: [0, 1, 2, 3].map(i => d[0x30 + i]),
    ppMas: [0, 1, 2, 3].map(i => d[0x34 + i]), iv, huevo: !!(ivw & 0x40000000), conMote: !!(ivw & 0x80000000),
    fateful: !!(d[0x40] & 1), hembra: !!(d[0x40] & 2), sinGenero: !!(d[0x40] & 4), forma: d[0x40] >> 3,
    naturaleza: d[0x41], habOculta: !!(d[0x42] & 1), mote: textoUTF16(d, 0x48, 11), entrenador: textoUTF16(d, 0x68, 8),
    ball: d[0x83], version: d[0x5f], nivelEncuentro: d[0x84] & 0x7f, chicaEO: !!(d[0x84] & 0x80), pokerus: d[0x82],
    variocolor: ((tid ^ sid ^ (pid >>> 16) ^ (pid & 0xffff)) >>> 0) < 8,
    sumaOk: sumaPK(d) === rd16(d, 6),
  };
  if (d.length > 136) {
    c.nivel = d[0x8c];
    c.psActual = rd16(d, 0x8e);
    c.statsGuardados = { ps: rd16(d, 0x90), ataque: rd16(d, 0x92), defensa: rd16(d, 0x94), velocidad: rd16(d, 0x96), at_esp: rd16(d, 0x98), def_esp: rd16(d, 0x9a) };
  }
  return c;
}

// ---------- experiencia y estadísticas (fórmulas oficiales de Gen 3+)
export function expParaNivel(crec, n) {
  const n3 = n ** 3;
  switch (crec) {
    case 'rapido': return Math.floor(4 * n3 / 5);
    case 'medio': return n3;
    case 'parabolico': return Math.max(0, Math.floor(6 * n3 / 5 - 15 * n * n + 100 * n - 140));
    case 'lento': return Math.floor(5 * n3 / 4);
    case 'erratico':
      if (n <= 50) return Math.floor(n3 * (100 - n) / 50);
      if (n <= 68) return Math.floor(n3 * (150 - n) / 100);
      if (n <= 98) return Math.floor(n3 * Math.floor((1911 - 10 * n) / 3) / 500);
      return Math.floor(n3 * (160 - n) / 100);
    case 'fluctuante':
      if (n <= 15) return Math.floor(n3 * (Math.floor((n + 1) / 3) + 24) / 50);
      if (n <= 36) return Math.floor(n3 * (n + 14) / 50);
      return Math.floor(n3 * (Math.floor(n / 2) + 32) / 50);
    default: return n3;
  }
}
export function nivelDeExp(crec, exp) {
  let n = 1;
  while (n < 100 && expParaNivel(crec, n + 1) <= exp) n++;
  return n;
}

// Naturalezas por índice interno: sube = floor(i/5), baja = i%5 sobre [ataque, defensa, velocidad, at_esp, def_esp]
const NAT_STATS = ['ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];
export function efectoNaturaleza(i) {
  const sube = NAT_STATS[Math.floor(i / 5)], baja = NAT_STATS[i % 5];
  return sube === baja ? { sube: null, baja: null } : { sube, baja };
}
export function calcularStats(base, iv, ev, nivel, naturaleza) {
  const { sube, baja } = efectoNaturaleza(naturaleza);
  const out = {};
  for (const s of ORDEN_STATS) {
    const b = base[s] ?? 0, x = Math.floor((2 * b + iv[s] + Math.floor(ev[s] / 4)) * nivel / 100);
    if (s === 'ps') out[s] = b === 1 ? 1 : x + nivel + 10;
    else out[s] = Math.floor((x + 5) * (s === sube ? 1.1 : s === baja ? 0.9 : 1));
  }
  return out;
}

/**
 * Aplica cambios a un PK5 descifrado. Devuelve una copia nueva (descifrada).
 * cambios: { nivel, exp, naturaleza, habilidad, habOculta, objeto, movimientos[4], pp[4], iv{}, ev{}, mote, conMote, stats{}, ps }
 */
export function aplicarCambios(plano, c) {
  const d = new Uint8Array(plano);
  if (c.exp != null) wr32(d, 0x10, c.exp);
  if (c.naturaleza != null) d[0x41] = c.naturaleza;
  if (c.habilidad != null) d[0x15] = c.habilidad;
  if (c.habOculta != null) d[0x42] = (d[0x42] & ~1) | (c.habOculta ? 1 : 0);
  if (c.objeto != null) wr16(d, 0x0a, c.objeto);
  if (c.movimientos) c.movimientos.forEach((m, i) => wr16(d, 0x28 + i * 2, m));
  if (c.pp) c.pp.forEach((v, i) => { d[0x30 + i] = v; });
  if (c.ev) ORDEN_STATS.forEach((s, i) => { d[0x18 + i] = c.ev[s]; });
  if (c.iv || c.conMote != null) {
    let w = rd32(d, 0x38);
    if (c.iv) { w &= 0xc0000000; ORDEN_STATS.forEach((s, i) => { w |= (c.iv[s] & 31) << (5 * i); }); }
    if (c.conMote != null) w = c.conMote ? (w | 0x80000000) : (w & 0x7fffffff);
    wr32(d, 0x38, w >>> 0);
  }
  if (c.mote != null) {
    const t = [...c.mote].slice(0, 10).map(aJuego);
    for (let i = 0; i < 11; i++) wr16(d, 0x48 + i * 2, i < t.length ? t[i] : 0xffff);
  }
  // v2.06
  if (c.ball != null) d[0x83] = c.ball;
  if (c.amistad != null) d[0x14] = c.amistad;
  if (c.ppMas) c.ppMas.forEach((v, i) => { d[0x34 + i] = v; });
  if (c.pokerus != null) d[0x82] = c.pokerus;
  if (c.eo) {
    wr16(d, 0x0c, c.eo.tid); wr16(d, 0x0e, c.eo.sid); d[0x84] = (d[0x84] & 0x7f) | (c.eo.chica ? 0x80 : 0);
    if (c.eo.nombre !== textoUTF16(d, 0x68, 8)) { const t = [...c.eo.nombre].slice(0, 7).map(aJuego); for (let i = 0; i < 8; i++) wr16(d, 0x68 + i * 2, t[i] ?? 0xffff); }
  }
  if (d.length > 136) {
    if (c.nivel != null) d[0x8c] = c.nivel;
    if (c.stats) {
      wr16(d, 0x90, c.stats.ps); wr16(d, 0x92, c.stats.ataque); wr16(d, 0x94, c.stats.defensa);
      wr16(d, 0x96, c.stats.velocidad); wr16(d, 0x98, c.stats.at_esp); wr16(d, 0x9a, c.stats.def_esp);
    }
    if (c.ps != null) wr16(d, 0x8e, c.ps);
  }
  return d;
}

// ---------- PID, género, variocolor (Gen 5)
const UMBRAL = { 0: 0, 0.125: 31, 0.25: 63, 0.5: 127, 0.75: 191, 0.875: 225, 1: 254 };
/** Umbral de género del juego a partir de ratio_hembra del paquete (null = sin género). */
export function umbralGenero(ratio) {
  if (ratio == null) return 255;
  return UMBRAL[ratio] ?? Math.round(ratio * 254);
}
export function generoDePID(pid, umbral) {
  if (umbral === 255) return null;
  if (umbral === 254) return 'hembra';
  if (umbral === 0) return 'macho';
  return (pid & 0xff) < umbral ? 'hembra' : 'macho';
}
const rnd16 = () => Math.floor(Math.random() * 0x10000);

/**
 * Genera un PID que cumple: género pedido (si la especie lo permite), bit de habilidad (bit 16) y variocolor.
 * La naturaleza en Gen 5 va aparte (no depende del PID).
 */
export function generarPID({ tid, sid, variocolor, umbral, genero, bitHab }) {
  for (let intento = 0; intento < 100000; intento++) {
    let low = rnd16();
    if (umbral !== 255 && umbral !== 0 && umbral !== 254 && genero) {
      const b = genero === 'hembra' ? Math.floor(Math.random() * umbral) : umbral + Math.floor(Math.random() * (256 - umbral));
      low = (low & 0xff00) | b;
    }
    let high;
    if (variocolor) high = ((tid ^ sid ^ low) & ~1) | (bitHab & 1);
    else {
      high = (rnd16() & ~1) | (bitHab & 1);
      if (((tid ^ sid ^ low ^ high) >>> 0) < 8) continue;
    }
    return ((high << 16) | low) >>> 0;
  }
  throw new Error('No se pudo generar un PID válido.');
}

/** Escribe PID, especie, forma y banderas de género en un PK5 descifrado (copia). */
export function aplicarIdentidad(plano, { pid, especie, forma = 0, genero }) {
  const d = new Uint8Array(plano);
  if (pid != null) wr32(d, 0, pid);
  if (especie != null) wr16(d, 0x08, especie);
  let f = d[0x40] & 1; // conserva "encuentro fatídico"
  if (genero === 'hembra') f |= 2;
  if (genero == null) f |= 4;
  f |= (forma & 31) << 3;
  d[0x40] = f;
  return d;
}

/** Prepara un PK5 nuevo a partir de una plantilla (un Pokémon del propio entrenador): conserva entrenador, idioma, juego y lugar de captura; limpia el resto. */
export function plantillaNueva(tmpl, nivel) {
  const d = new Uint8Array(136);
  d.set(tmpl.subarray(0, 136));
  const cero = (a, b) => d.fill(0, a, b);
  cero(0x0a, 0x0c); d[0x14] = 70; d[0x16] = 0; cero(0x18, 0x28); cero(0x34, 0x38); cero(0x3c, 0x40); d[0x42] = 0;
  cero(0x60, 0x68); cero(0x78, 0x7b); cero(0x7e, 0x80); d[0x82] = 0; d[0x83] = 4; d[0x84] = (d[0x84] & 0x80) | (nivel & 0x7f);
  return d;
}

// ---------- v2.06
/** Índice de las formas que se guardan en la partida (para los datos oficiales; los leídos de una ROM ya lo traen). Las que solo existen en combate no están */
const FORMAS5 = { 'deoxys-attack': 1, 'deoxys-defense': 2, 'deoxys-speed': 3, 'wormadam-sandy': 1, 'wormadam-trash': 2, 'rotom-heat': 1, 'rotom-wash': 2, 'rotom-frost': 3, 'rotom-fan': 4, 'rotom-mow': 5, 'giratina-origin': 1,
  'shaymin-sky': 1, 'basculin-blue-striped': 1, 'tornadus-therian': 1, 'thundurus-therian': 1, 'landorus-therian': 1, 'kyurem-white': 1, 'kyurem-black': 2, 'keldeo-resolute': 1 };
/** Especies con aspectos que no están como formas en los datos: Unown, Burmy, Shellos, Gastrodon, Arceus, Basculin, Deerling, Sawsbuck y Genesect */
export const FORMAS_LIBRES = new Set([201, 412, 422, 423, 493, 550, 585, 586, 649]);
export const indiceForma = e => e.indice_forma ?? (e.forma_de ? FORMAS5[e.id] : undefined) ?? 0;
// Un .pk4 mide lo mismo: se distingue por el mote, que en 4.ª lleva la tabla propia del juego (letras desde 0x121)
const deCuarta = d => { const t = []; for (let o = 0x48; o < 0x5e && rd16(d, o) !== 0xffff; o += 2) t.push(rd16(d, o)); return t.length > 0 && t.every(c => c >= 0x121 && c <= 0x1e8); };
/** Lee un archivo .pk5 (136 bytes de caja o 220 de equipo), sin cifrar como los de PKHeX o cifrado (.ek5). Devuelve los 136 bytes sin cifrar */
export function leerArchivoPK5(b) {
  const NO = () => { throw new Error('no es un Pokémon de Negro, Blanco, Negro 2 o Blanco 2 (archivo .pk5)'); };
  if (b.length !== 136 && b.length !== 220) NO();
  for (const d of [new Uint8Array(b), descifrar(new Uint8Array(b))]) { const e = rd16(d, 0x08), v = d[0x5f]; if (sumaPK(d) === rd16(d, 6) && !rd16(d, 4) && e >= 1 && e <= 649 && d[0x41] < 25 && v >= 1 && v <= 23 && !deCuarta(d)) return d.slice(0, 136); }
  return NO();
}
/** De caja (136) a equipo (220): nivel, PS y estadísticas calculados; el resto, como lo deja el juego */
export function completarPK5(d, e) {
  const c = leerCampos(d), nivel = c.huevo ? 1 : nivelDeExp(e.crecimiento, c.exp), st = calcularStats(e.stats, c.iv, c.ev, nivel, c.naturaleza), o = new Uint8Array(220);
  o.set(d.subarray(0, 136)); return aplicarCambios(o, { nivel, stats: st, ps: st.ps });
}
/** Nombre de la Ball de un Pokémon. Las de bonguri (17 a 24) y la Ensueño Ball (25) no llevan el mismo número que su objeto */
export const nombreBall = (b, nombre) => nombre(b === 25 ? 576 : b > 16 ? b + 475 : b) ?? (b > 16 && b < 25 ? 'Ball de HeartGold y SoulSilver' : '—');
