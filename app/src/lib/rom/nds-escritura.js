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

  function escribir(ruta, datos) {
    const id = idDeRuta(ruta);
    const [a, b] = rango(id);
    let ini = a;
    if (datos.length > b - a) {
      ini = libre;
      if (ini + datos.length > rom.length) throw new Error('No queda espacio libre en la ROM para los datos modificados.');
      libre = alinear(ini + datos.length);
    }
    marcar(ini, datos.length); marcar(fatOff + id * 8, 8); marcar(0, 0x220);
    if (ini === a && datos.length < b - a) { marcar(a, b - a); rom.fill(0xff, a + datos.length, b); }
    rom.set(datos, ini);
    w32(fat, id * 8, ini); w32(fat, id * 8 + 4, ini + datos.length);
    // Tamaño total usado (lo usan los programas que recortan ROMs): que no se corten los datos añadidos
    if (libre > fin) { if (esDSi) w32(rom, 0x210, Math.max(u32(rom, 0x210), libre)); else { w32(rom, 0x80, Math.max(u32(rom, 0x80), libre)); w16(rom, 0x15e, crc16(rom.subarray(0, 0x15e))); } }
  }

  return { rom, leer, escribir, paginas };
}

// CRC-16 de la cabecera NDS (polinomio 0xA001, inicial 0xFFFF)
export function crc16(d) {
  let c = 0xffff;
  for (const x of d) { c ^= x; for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xa001 : c >>> 1; }
  return c;
}

// ---- CRC32 y parche BPS
const TABLA = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
export function crc32(d, c = 0) {
  c = ~c >>> 0;
  for (let i = 0; i < d.length; i++) c = TABLA[(c ^ d[i]) & 255] ^ (c >>> 8);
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
export function crearBPSPaginas(rom, paginas, crcOrigen) {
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
    accion(1, finT - i);
    for (let x = i; x < finT; x++) byte(rom[x]);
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
