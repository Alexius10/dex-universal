// Escritura de ROMs de Nintendo DS: reconstruir NARC, sustituir archivos de la ROM y crear parches BPS.
// Principio: lo que no se cambia queda byte a byte igual que en la ROM original.

import { u16, u32 } from './nds.js';

const w32 = (b, o, v) => { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; b[o + 2] = (v >>> 16) & 255; b[o + 3] = (v >>> 24) & 255; };
const w16 = (b, o, v) => { b[o] = v & 255; b[o + 1] = (v >>> 8) & 255; };
export { w16, w32 };

/** Reconstruye un NARC con otros archivos, conservando su tabla de nombres. */
export function construirNARC(original, archivos) {
  const btaf = u16(original, 0x0c);
  const btnf = btaf + u32(original, btaf + 4);
  const btnfTam = u32(original, btnf + 4);
  const nombres = original.subarray(btnf, btnf + btnfTam);
  const offs = [];
  let p = 0;
  for (const a of archivos) { offs.push([p, p + a.length]); p += a.length; p = (p + 3) & ~3; }
  const gmifTam = 8 + p, btafTam = 12 + archivos.length * 8;
  const total = 16 + btafTam + btnfTam + gmifTam;
  const o = new Uint8Array(total).fill(0xff);
  o.set(original.subarray(0, 16)); w32(o, 8, total);
  let q = 16;
  o.set([66, 84, 65, 70], q); w32(o, q + 4, btafTam); w16(o, q + 8, archivos.length); w16(o, q + 10, 0);
  offs.forEach(([a, b], i) => { w32(o, q + 12 + i * 8, a); w32(o, q + 16 + i * 8, b); });
  q += btafTam;
  o.set(nombres, q); q += btnfTam;
  o.set([71, 77, 73, 70], q); w32(o, q + 4, gmifTam); q += 8;
  archivos.forEach((a, i) => o.set(a, q + offs[i][0]));
  return o;
}

/**
 * ROM editable en memoria. Los archivos que caben se escriben en su sitio; los que crecen se colocan
 * al final de los datos usados (dentro del tamaño del cartucho) y se actualiza la tabla de archivos.
 */
export function romEditable(buffer) {
  const rom = new Uint8Array(buffer);
  const fntOff = u32(rom, 0x40), fatOff = u32(rom, 0x48), fatLen = u32(rom, 0x4c);
  const fnt = rom.subarray(fntOff, fntOff + u32(rom, 0x44));
  const fat = rom.subarray(fatOff, fatOff + fatLen);
  const nArch = fatLen / 8;
  const rango = id => [u32(fat, id * 8), u32(fat, id * 8 + 4)];
  const esDSi = rom[0x12] & 2;
  let fin = 0;
  for (let i = 0; i < nArch; i++) fin = Math.max(fin, rango(i)[1]);
  fin = Math.max(fin, u32(rom, 0x80), esDSi ? u32(rom, 0x210) : 0);
  const alinear = x => (x + 0x1ff) & ~0x1ff;
  let libre = alinear(fin);
  // Copia de las páginas originales que se van a tocar (para el parche, sin duplicar la ROM entera)
  const PAG = 4096, paginas = new Map();
  const marcar = (off, len) => { for (let p = off >> 12; p <= (off + len - 1) >> 12; p++) if (!paginas.has(p)) paginas.set(p, rom.slice(p * PAG, (p + 1) * PAG)); };

  function idDeRuta(ruta) {
    let dir = 0;
    const partes = ruta.split('/');
    for (let k = 0; k < partes.length; k++) {
      let p = u32(fnt, dir * 8), fid = u16(fnt, dir * 8 + 4), hallado = null;
      for (;;) {
        const l = fnt[p++];
        if (!l) break;
        const n = l & 0x7f, nombre = String.fromCharCode(...fnt.subarray(p, p + n)); p += n;
        if (l & 0x80) { const sub = u16(fnt, p) & 0xfff; p += 2; if (nombre === partes[k]) { hallado = { dir: sub }; break; } }
        else { if (nombre === partes[k] && k === partes.length - 1) { hallado = { fid }; break; } fid++; }
      }
      if (!hallado) throw new Error(`No existe ${ruta} en la ROM`);
      if (hallado.fid !== undefined) return hallado.fid;
      dir = hallado.dir;
    }
    throw new Error(`${ruta} es una carpeta`);
  }

  const leer = ruta => { const [a, b] = rango(idDeRuta(ruta)); return rom.slice(a, b); };

  // v1.53: archivos que han cambiado de sitio y dónde estaban en la ROM original (para que el parche no los lleve enteros)
  const movidos = [], fatIni = fat.slice(), anotar = (id, en, lon) => { const de = u32(fatIni, id * 8); movidos.push({ en, lon, de, lonDe: u32(fatIni, id * 8 + 4) - de }); };
  const leerId = id => { const [a, b] = rango(id); return rom.slice(a, b); };
  const escribir = (ruta, datos) => escribirId(idDeRuta(ruta), datos);
  // v1.58: huecos que dejan los archivos al cambiar de sitio (también los de un hack anterior). Sin esto, hacer un hack sobre otro varias
  // veces llenaba la ROM. id: el archivo que se va a mover, cuyo sitio actual también vale
  function hueco(id, len) {
    if (esDSi) return -1;
    const h = k => u32(rom, k), oc = [[0, 0x4000], [h(0x20), h(0x20) + h(0x2c) + 12], [h(0x30), h(0x30) + h(0x3c)], [h(0x40), h(0x40) + h(0x44)], [h(0x48), h(0x48) + h(0x4c)], [h(0x50), h(0x50) + h(0x54)], [h(0x58), h(0x58) + h(0x5c)]];
    if (h(0x68)) oc.push([h(0x68), h(0x68) + 0x2400]);
    for (let i = 0; i < nArch; i++) if (i !== id) { const [a, b] = rango(i); if (b > a) oc.push([a, b]); }
    oc.sort((x, y) => x[0] - y[0]);
    let p = 0, mejor = -1, sobra = Infinity;
    for (const [a, b] of oc) { const q = alinear(p); if (a - q >= Math.max(len, 0x1000) && a - q - len < sobra) { mejor = q; sobra = a - q - len; } p = Math.max(p, b); }
    return mejor;
  }
  // v1.79: si ya no cabe nada al final, junta lo que hay en los últimos 32 MB (ahí es donde caen los archivos que han cambiado de sitio) y deja
  // al final todo el espacio que había en medio. id y len: el archivo que se va a escribir entero; su sitio actual también queda libre, pero
  // solo si con eso cabe. Devuelve si cabe
  function compactar(id, len) {
    if (esDSi) return false;
    const l = [[0x20, 0x2c], [0x30, 0x3c], [0x40, 0x44], [0x48, 0x4c], [0x58, 0x5c]].map(([x, y]) => [u32(rom, x), u32(rom, x) + u32(rom, y), -1]); // esto no se mueve
    if (u32(rom, 0x68)) l.push([u32(rom, 0x68), u32(rom, 0x68) + 0x2400, -1]);
    if (u32(rom, 0x54)) l.push([u32(rom, 0x50), u32(rom, 0x50) + u32(rom, 0x54), -2]); // la tabla de las partes del código, sí
    for (let i = 0; i < nArch; i++) if (i !== id) { const [a, b] = rango(i); if (b > a) l.push([a, b, i]); }
    l.sort((x, y) => x[0] - y[0]);
    let p = 0; const desde = rom.length - 0x2000000, mover = [];
    for (const [a, b, i] of l) {
      const q = alinear(p);
      if (i === -1 || a < desde || q >= a) p = Math.max(p, b); else { mover.push([a, b, i, q]); p = q + b - a; }
    }
    if (alinear(p) + len > rom.length) return false;
    for (const [a, b, i, q] of mover) {
      marcar(q, b - a); rom.copyWithin(q, a, b);
      for (let k = movidos.length; k--;) if (movidos[k].en < q + b - a && q < movidos[k].en + movidos[k].lon) movidos.splice(k, 1);
      if (i === -2) { marcar(0, 0x220); w32(rom, 0x50, q); } else { marcar(fatOff + i * 8, 8); w32(fat, i * 8, q); w32(fat, i * 8 + 4, q + b - a); anotar(i, q, b - a); }
    }
    libre = alinear(p); return true;
  }
  function escribirId(id, datos) {
    const [a, b] = rango(id);
    let ini = a;
    if (datos.length > b - a) {
      ini = hueco(id, datos.length);
      if (ini < 0) {
        ini = libre;
        if (ini + datos.length > rom.length && compactar(id, datos.length)) ini = libre; // v1.79
        if (ini + datos.length > rom.length) throw new Error('No queda espacio libre en la ROM para los datos modificados.');
        libre = alinear(ini + datos.length);
      }
      for (let i = movidos.length; i--;) if (movidos[i].en < ini + datos.length && ini < movidos[i].en + movidos[i].lon) movidos.splice(i, 1); // lo que había ahí ya no está
      anotar(id, ini, datos.length);
    }
    marcar(ini, datos.length); marcar(fatOff + id * 8, 8); marcar(0, 0x220);
    if (ini === a && datos.length < b - a) { marcar(a, b - a); rom.fill(0xff, a + datos.length, b); }
    rom.set(datos, ini);
    w32(fat, id * 8, ini); w32(fat, id * 8 + 4, ini + datos.length);
    ajustarTamano();
  }
  // Tamaño total usado (lo usan los programas que recortan ROMs): que no se corten los datos añadidos
  // v1.86: los cartuchos con parte de DSi (Negro, Blanco y sus segundas partes) dicen en la cabecera (0x90 y 0x92, en trozos de 512 KB) dónde
  // empieza esa parte, y el juego se niega a leer nada desde ahí: solo quedaban unos 130 KB para lo que cambia de sitio. Si se pasa, se sube al
  // final del cartucho; la parte de DSi no se usa al jugar en modo DS
  function ajustarTamano() {
    marcar(0, 0x220);
    const tope = esDSi ? u16(rom, 0x90) * 0x80000 : 0; let mas = u32(rom, 0x50) + u32(rom, 0x54) > tope;
    for (let i = 0; tope && !mas && i < nArch; i++) mas = u32(fat, i * 8 + 4) > tope;
    if (tope && mas) { for (const h of [0x90, 0x92]) w16(rom, h, Math.ceil(rom.length / 0x80000)); w16(rom, 0x15e, crc16(rom.subarray(0, 0x15e))); }
    if (libre > fin) { if (esDSi) w32(rom, 0x210, Math.max(u32(rom, 0x210), libre)); else { w32(rom, 0x80, Math.max(u32(rom, 0x80), libre)); w16(rom, 0x15e, crc16(rom.subarray(0, 0x15e))); } }
  }
  /** v1.53: arm9 nuevo. Crece en su sitio; lo que pise (tabla de overlays y archivos pequeños) pasa al final de la ROM */
  function escribirArm9(d) {
    marcar(0, 0x220);
    const o = u32(rom, 0x20), viejo = u32(rom, 0x2c), pie = rom.slice(o + viejo, o + viejo + 12), conPie = u32(pie, 0) === 0xdec00621, finNuevo = o + d.length + (conPie ? 12 : 0);
    const al = (ini, len) => { if (libre + len > rom.length) compactar(-1, len); const q = libre; if (q + len > rom.length) throw new Error('No queda espacio libre en la ROM para los datos modificados.'); libre = alinear(q + len); marcar(q, len); rom.copyWithin(q, ini, ini + len); return q; };
    if (d.length > viejo) {
      if ([0x30, 0x40, 0x48, 0x68].some(k => u32(rom, k) >= o && u32(rom, k) < finNuevo)) throw new Error('No hay sitio para ampliar el código del juego.');
      const t = u32(rom, 0x50), tl = u32(rom, 0x54);
      if (tl && t < finNuevo && t >= o) w32(rom, 0x50, al(t, tl));
      for (let i = 0; i < nArch; i++) { const [a, b] = rango(i); if (b > a && a < finNuevo && b > o) { const q = al(a, b - a); marcar(fatOff + i * 8, 8); w32(fat, i * 8, q); w32(fat, i * 8 + 4, q + b - a); anotar(i, q, b - a); } }
    }
    const lon = Math.max(finNuevo, o + viejo + (conPie ? 12 : 0)) - o;
    marcar(o, lon); rom.fill(0xff, o, o + lon); rom.set(d, o); if (conPie) rom.set(pie, o + d.length);
    ajustarTamano(); w32(rom, 0x2c, d.length); w16(rom, 0x15e, crc16(rom.subarray(0, 0x15e)));
  }

  return { rom, leer, escribir, leerId, escribirId, escribirArm9, marcar, paginas, movidos };
}

// CRC-16 de la cabecera NDS (polinomio 0xA001, inicial 0xFFFF)
export function crc16(d) {
  let c = 0xffff;
  for (const x of d) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1; }
  return c;
}

// ---- CRC32 y parche BPS
const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
// v1.53: de 8 en 8 bytes (una ROM de DS tarda la mitad o menos)
const TABLAS = (() => { const T = new Uint32Array(8 * 256); T.set(TABLA); for (let k = 1; k < 8; k++) for (let n = 0; n < 256; n++) { const v = T[(k - 1) * 256 + n]; T[k * 256 + n] = TABLA[v & 255] ^ (v >>> 8); } return T; })();
export function crc32(d, c = 0) {
  c = ~c;
  const T = TABLAS, fin = d.length - (d.length % 8);
  let i = 0;
  for (; i < fin; i += 8) {
    c ^= d[i] | (d[i + 1] << 8) | (d[i + 2] << 16) | (d[i + 3] << 24);
    c = T[1792 + (c & 255)] ^ T[1536 + ((c >>> 8) & 255)] ^ T[1280 + ((c >>> 16) & 255)] ^ T[1024 + (c >>> 24)] ^ T[768 + d[i + 4]] ^ T[512 + d[i + 5]] ^ T[256 + d[i + 6]] ^ T[d[i + 7]];
  }
  for (; i < d.length; i++) c = TABLA[(c ^ d[i]) & 255] ^ (c >>> 8);
  return ~c >>> 0;
}

/** Parche BPS de `origen` a `destino` (pensado para ROMs casi iguales). */
export function crearBPS(origen, destino) {
  const out = [];
  let buf = new Uint8Array(1 << 16), n = 0;
  const byte = x => { if (n === buf.length) { out.push(buf); buf = new Uint8Array(1 << 16); n = 0; } buf[n++] = x; };
  const num = v => { for (;;) { const x = v % 128; v = Math.floor(v / 128); if (v === 0) { byte(0x80 | x); break; } byte(x); v -= 1; } };
  const accion = (tipo, len) => num((len - 1) * 4 + tipo);
  for (const c of 'BPS1') byte(c.charCodeAt(0));
  num(origen.length); num(destino.length); num(0);
  const L = destino.length;
  let i = 0;
  while (i < L) {
    // tramo igual a la misma posición del origen
    let j = i;
    while (j < L && j < origen.length && origen[j] === destino[j]) j++;
    if (j > i) { accion(0, j - i); i = j; continue; }
    // tramo distinto: hasta encontrar 16 bytes seguidos iguales
    let k = i, iguales = 0;
    while (k < L && iguales < 16) { if (k < origen.length && origen[k] === destino[k]) iguales++; else iguales = 0; k++; }
    const finT = iguales >= 16 ? k - iguales : k;
    accion(1, finT - i);
    for (let x = i; x < finT; x++) byte(destino[x]);
    i = finT;
  }
  const cs = crc32(origen), ct = crc32(destino);
  for (const v of [cs, ct]) { byte(v & 255); byte((v >>> 8) & 255); byte((v >>> 16) & 255); byte(v >>> 24); }
  out.push(buf.subarray(0, n));
  let tam = 0; for (const b of out) tam += b.length;
  const p = new Uint8Array(tam + 4);
  let q = 0; for (const b of out) { p.set(b, q); q += b.length; }
  const cp = crc32(p.subarray(0, tam));
  w32(p, tam, cp);
  return { parche: p, crcOrigen: cs, crcDestino: ct };
}

/**
 * Parche BPS sin tener la ROM original entera en memoria: `paginas` son las páginas originales (4 KB)
 * de las zonas modificadas; el resto de `rom` es igual que el original. `crcOrigen` se calcula al cargar.
 */
export function crearBPSPaginas(rom, paginas, crcOrigen, movidos = []) {
  const src = i => { const p = paginas.get(i >> 12); return p ? p[i & 4095] : rom[i]; };
  const tocadas = [...paginas.keys()].sort((a, b) => a - b);
  const sigTocada = i => { const p = i >> 12; for (const t of tocadas) if (t >= p) return t * 4096; return rom.length; };
  const out = [];
  let buf = new Uint8Array(1 << 16), n = 0;
  const byte = x => { if (n === buf.length) { out.push(buf); buf = new Uint8Array(1 << 16); n = 0; } buf[n++] = x; };
  const num = v => { for (;;) { const x = v % 128; v = Math.floor(v / 128); if (v === 0) { byte(0x80 | x); break; } byte(x); v -= 1; } };
  const accion = (tipo, len) => num((len - 1) * 4 + tipo);
  for (const c of 'BPS1') byte(c.charCodeAt(0));
  num(rom.length); num(rom.length); num(0);
  const literal = (a, b) => { if (b <= a) return; accion(1, b - a); for (let x = a; x < b; x++) byte(rom[x]); };
  // v1.53: lo que solo ha cambiado de sitio se copia de la ROM original (SourceCopy): el parche no lleva datos del juego que no hayan cambiado
  let posOrigen = 0;
  const s32 = o => (src(o) | (src(o + 1) << 8) | (src(o + 2) << 16) | (src(o + 3) << 24)) >>> 0, clave = (a, b) => a * 2 ** 21 + (b >>> 11);
  function nuevo(ini, fin) {
    const m = fin - ini >= 64 ? movidos.findLast(x => x.en < fin && x.en + x.lon > ini && x.lonDe >= 16) : null;
    if (!m) return literal(ini, fin);
    if (!m.ix) { m.ix = new Map(); for (let o = m.de; o + 8 <= m.de + m.lonDe; o += 4) { const c = clave(s32(o), s32(o + 4)); if (!m.ix.has(c)) m.ix.set(c, o); } }
    const finDe = m.de + m.lonDe, largo = (o, i) => { let n = 0; while (o + n < finDe && i + n < fin && src(o + n) === rom[i + n]) n++; return n; };
    let i = ini, lit = ini, salto = m.de - m.en;
    while (i < fin) {
      let o = i + salto, l = o >= m.de && o < finDe ? largo(o, i) : 0;
      if (l < 16 && i + 8 <= fin) { const c = m.ix.get(clave(u32(rom, i), u32(rom, i + 4))); if (c != null) { const l2 = largo(c, i); if (l2 > l) { o = c; l = l2; } } }
      if (l < 16) { i++; continue; }
      literal(lit, i);
      accion(2, l); const d = o - posOrigen; num(Math.abs(d) * 2 + (d < 0 ? 1 : 0)); posOrigen = o + l;
      salto = o - i; i += l; lit = i;
    }
    literal(lit, fin);
  }
  const L = rom.length;
  let i = 0;
  while (i < L) {
    let j = i;
    while (j < L) {
      if (!paginas.has(j >> 12)) { j = Math.min(L, Math.max(j + 1, sigTocada(j))); continue; }
      if (src(j) !== rom[j]) break;
      j++;
    }
    if (j > i) { accion(0, j - i); i = j; continue; }
    let k = i, iguales = 0;
    while (k < L && iguales < 16) { if (src(k) === rom[k]) iguales++; else iguales = 0; k++; }
    const finT = iguales >= 16 ? k - iguales : k;
    nuevo(i, finT);
    i = finT;
  }
  const ct = crc32(rom);
  for (const v of [crcOrigen, ct]) { byte(v & 255); byte((v >>> 8) & 255); byte((v >>> 16) & 255); byte(v >>> 24); }
  out.push(buf.subarray(0, n));
  let tam = 0; for (const b of out) tam += b.length;
  const p = new Uint8Array(tam + 4);
  let q = 0; for (const b of out) { p.set(b, q); q += b.length; }
  w32(p, tam, crc32(p.subarray(0, tam)));
  return p;
}

/** CRC32 de un archivo grande por trozos (sin cargarlo entero dos veces). */
export async function crc32Archivo(file, alProgresar) {
  let c = 0;
  const T = 8 << 20;
  for (let o = 0; o < file.size; o += T) {
    c = crc32(new Uint8Array(await file.slice(o, o + T).arrayBuffer()), c);
    alProgresar?.(Math.min(1, (o + T) / file.size));
  }
  return c;
}
