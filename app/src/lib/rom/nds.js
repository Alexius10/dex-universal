// Lectura de ROMs de Nintendo DS sin cargar el archivo entero.
// `leer(offset, longitud)` -> Promise<Uint8Array>

export function lectorDeArchivo(file) {
  return async (off, len) => new Uint8Array(await file.slice(off, off + len).arrayBuffer());
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
export { u16, u32 };

// v1.66: ningún código de estos juegos pasa de unos pocos MB; un tamaño mayor es un archivo dañado o preparado para bloquear el navegador
const MAX_CODIGO = 32 << 20;

export async function abrirNDS(leer) {
  const cab = await leer(0, 0x200);
  const titulo = String.fromCharCode(...cab.slice(0, 12)).replace(/\0+$/, '').trim();
  const codigo = String.fromCharCode(...cab.slice(12, 16));
  const fntOff = u32(cab, 0x40), fntLen = u32(cab, 0x44), fatOff = u32(cab, 0x48), fatLen = u32(cab, 0x4C);
  const fnt = await leer(fntOff, fntLen), fat = await leer(fatOff, fatLen);
  const rango = id => [u32(fat, id * 8), u32(fat, id * 8 + 4)];
  function idDeRuta(ruta) {
    let dir = 0;
    const partes = ruta.split('/');
    for (let k = 0; k < partes.length; k++) {
      let p = u32(fnt, dir * 8), fid = u16(fnt, dir * 8 + 4);
      let encontrado = null;
      for (;;) {
        const l = fnt[p++];
        if (!l) break; // v1.66: también si la tabla se acaba (ROM dañada); antes no terminaba nunca
        const esDir = l & 0x80, n = l & 0x7f;
        const nombre = String.fromCharCode(...fnt.slice(p, p + n)); p += n;
        if (esDir) {
          const sub = u16(fnt, p) & 0x0fff; p += 2;
          if (nombre === partes[k]) { encontrado = { dir: sub }; break; }
        } else {
          if (nombre === partes[k] && k === partes.length - 1) { encontrado = { fid }; break; }
          fid++;
        }
      }
      if (!encontrado) throw new Error(`A la ROM le falta un archivo interno (${ruta}). Puede que esté dañada o que sea un hack que Fragua no puede leer.`);
      if (encontrado.fid !== undefined) return encontrado.fid;
      dir = encontrado.dir;
    }
    throw new Error(`${ruta} es una carpeta`);
  }
  async function archivo(ruta) {
    const [a, b] = rango(idDeRuta(ruta));
    return leer(a, b - a);
  }
  const arm9 = async () => descomprimirCodigo(await leer(u32(cab, 0x20), u32(cab, 0x2c)));
  /** Lista de overlays del ARM9: [{ id, archivo, comprimido }]. */
  async function overlays() {
    const tabla = await leer(u32(cab, 0x50), u32(cab, 0x54));
    const out = [];
    for (let i = 0; i + 32 <= tabla.length; i += 32) out.push({ id: u32(tabla, i), ram: u32(tabla, i + 4), fid: u32(tabla, i + 0x18), comprimido: !!((u32(tabla, i + 0x1c) >>> 24) & 1) });
    return out;
  }
  async function overlay(ov) {
    const [a, b] = rango(ov.fid);
    const d = await leer(a, b - a);
    if (!ov.comprimido) return d;
    try { return descomprimirCodigo(d); } catch { return d; }
  }
  return { titulo, codigo, archivo, arm9, overlays, overlay };
}

// Archivo NARC -> lista de Uint8Array
export function narc(d) {
  if (String.fromCharCode(...d.slice(0, 4)) !== 'NARC') throw new Error('La ROM está dañada: no se puede leer uno de sus archivos internos. Vuelve a copiarla entera.');
  let p = u16(d, 0x0c);
  const btafTam = u32(d, p + 4), n = u16(d, p + 8);
  const entradas = [];
  for (let i = 0; i < n; i++) entradas.push([u32(d, p + 12 + i * 8), u32(d, p + 16 + i * 8)]);
  p += btafTam;
  p += u32(d, p + 4); // BTNF
  const datos = p + 8; // GMIF
  return entradas.map(([a, b]) => d.subarray(datos + a, datos + b));
}

// Texto cifrado de Gen 5 -> lista de cadenas
export function textosGen5(d) {
  const nent = u16(d, 2), offSec = u32(d, 12);
  const out = [];
  for (let i = 0; i < nent; i++) {
    const off = u32(d, offSec + 4 + i * 8), ln = u16(d, offSec + 8 + i * 8);
    const base = offSec + off;
    const cods = new Array(ln);
    for (let j = 0; j < ln; j++) cods[j] = u16(d, base + j * 2);
    let clave = cods[ln - 1] ^ 0xffff;
    const dec = new Array(ln);
    for (let j = ln - 1; j >= 0; j--) {
      dec[j] = cods[j] ^ clave;
      clave = ((clave >> 3) | (clave << 13)) & 0xffff;
    }
    let s = '', lista = dec;
    // Cadenas comprimidas (nombres de entrenador): 0xF100 y caracteres de 9 bits
    if (dec[0] === 0xf100) {
      lista = [];
      let acc = 0, bits = 0;
      for (let j = 1; j < dec.length; j++) {
        acc |= dec[j] << bits; bits += 16;
        while (bits >= 9) { const c = acc & 0x1ff; acc >>>= 9; bits -= 9; if (c === 0x1ff) { bits = -999; break; } lista.push(c); }
        if (bits < 0) break;
      }
    }
    for (const c of lista) {
      if (c === 0xffff) break;
      if (c === 0xfffe) s += '\n';
      else if (c >= 0xf000) s += '';
      else if (c === 0x246d) s += '♂';
      else if (c === 0x246e) s += '♀';
      else s += String.fromCharCode(c);
    }
    out.push(s);
  }
  return out;
}

// ---- Texto de 4.ª generación (Diamante/Perla/Platino/HeartGold/SoulSilver): cifrado propio y tabla de caracteres
const CAR4 = (() => {
  const t = new Map();
  for (let i = 0; i < 10; i++) t.set(0x121 + i, String(i));
  for (let i = 0; i < 26; i++) { t.set(0x12b + i, String.fromCharCode(65 + i)); t.set(0x145 + i, String.fromCharCode(97 + i)); }
  // 0x15F en adelante: letras acentuadas y signos (comprobado con los nombres oficiales en español)
  const resto = 'ÀÁÂÃÄÅÆÇÈÉÊËÌÍÎÏÐÑÒÓÔÕÖ×ØÙÚÛÜÝÞßàáâãäåæçèéêëìíîïðñòóôõö÷øùúûüýþÿŒœŞşªº';
  [...resto].forEach((c, i) => t.set(0x15f + i, c));
  const signos = { 0x1a9: '¡', 0x1aa: '¿', 0x1ab: '!', 0x1ac: '?', 0x1ad: ',', 0x1ae: '.', 0x1af: '…', 0x1b0: '·', 0x1b1: '/', 0x1b2: '‘', 0x1b3: '’', 0x1b4: '“', 0x1b5: '”', 0x1b6: '„', 0x1b7: '«', 0x1b8: '»', 0x1b9: '(', 0x1ba: ')', 0x1bb: '♂', 0x1bc: '♀', 0x1bd: '+', 0x1be: '-', 0x1bf: '*', 0x1c0: '#', 0x1c1: '=', 0x1c2: '&', 0x1c3: '~', 0x1c4: ':', 0x1c5: ';', 0x1de: ' ', 0x1e2: ' ' };
  for (const [k, v] of Object.entries(signos)) t.set(+k, v);
  return t;
})();

/** v1.58: nombre → códigos del juego, o null si alguna letra no existe */
export function codificar4(s) {
  INV4 ??= new Map([...CAR4].map(([k, c]) => [c, k]).reverse());
  const r = [...s].map(c => INV4.get(c));
  return r.includes(undefined) ? null : r;
}
let INV4 = null;
/** v2.07: letra de un código, o undefined */
export const letra4 = c => CAR4.get(c);

/** Texto cifrado de Gen 4 -> lista de cadenas. */
export function textosGen4(d) {
  const n = u16(d, 0), semilla = u16(d, 2);
  const clave = (semilla * 0x2fd) & 0xffff;
  const out = [];
  for (let i = 0; i < n; i++) {
    const k2 = (clave * (i + 1)) & 0xffff, rk = (k2 | (k2 << 16)) >>> 0;
    const off = (u32(d, 4 + i * 8) ^ rk) >>> 0, ln = (u32(d, 8 + i * 8) ^ rk) >>> 0;
    let k = (0x91bd3 * (i + 1)) & 0xffff;
    const cs = [];
    for (let j = 0; j < ln && off + j * 2 + 1 < d.length; j++) { cs.push(u16(d, off + j * 2) ^ k); k = (k + 0x493d) & 0xffff; }
    let lista = cs;
    if (cs[0] === 0xf100) {
      lista = [];
      let acc = 0, bits = 0, fin = false;
      // En 4.ª gen cada palabra aporta 15 bits (en 5.ª, 16)
      for (let j = 1; j < cs.length && !fin && cs[j] !== 0xffff; j++) {
        acc |= (cs[j] & 0x7fff) << bits; bits += 15;
        while (bits >= 9) { const c = acc & 0x1ff; acc >>>= 9; bits -= 9; if (c === 0x1ff) { fin = true; break; } lista.push(c); }
      }
    }
    let s = '';
    for (let j = 0; j < lista.length; j++) {
      const c = lista[j];
      if (c === 0xffff) break;
      if (c === 0xe000 || c === 0x25bc || c === 0x25bd) { s += '\n'; continue; }
      if (c === 0xfffe) { j += 2 + (lista[j + 2] ?? 0); continue; } // variable del juego: se omite
      s += CAR4.get(c) ?? '';
    }
    out.push(s);
  }
  return out;
}

/** Descomprime código ARM9 con la compresión "LZ inversa" de Nintendo (implementación propia a partir del formato). */
export function descomprimirCodigo(datos) {
  for (const anexo of [0, 12]) {
    const d = datos.subarray(0, datos.length - anexo), n = d.length;
    if (n < 8) continue;
    const extra = u32(d, n - 4);
    if (extra === 0) continue;
    const cab = d[n - 5], comp = Math.min(u32(d, n - 8) & 0xffffff, n);
    // Algunas herramientas de hacks no rellenan la cabecera con 0xFF: solo se comprueban los tamaños
    if (cab < 8 || cab > 0x20 || comp > n || comp < cab) continue;
    if (extra > MAX_CODIGO) continue;
    const pase = n - comp;
    const fuente = d.subarray(pase, pase + comp - cab);
    const salida = new Uint8Array(n + extra - pase);
    let escrito = 0, leido = 0, bandera = 0, mascara = 1;
    const L = salida.length, F = fuente.length;
    while (escrito < L) {
      if (mascara === 1) { bandera = fuente[F - 1 - leido++]; mascara = 0x80; } else mascara >>= 1;
      if (bandera & mascara) {
        const b1 = fuente[F - 1 - leido++], b2 = fuente[F - 1 - leido++];
        const largo = (b1 >> 4) + 3;
        let disp = (((b1 & 0x0f) << 8) | b2) + 3;
        if (disp > escrito) disp = 2;
        let idx = escrito - disp;
        for (let i = 0; i < largo && escrito < L; i++) { salida[L - 1 - escrito] = salida[L - 1 - idx]; idx++; escrito++; }
      } else salida[L - 1 - escrito++] = fuente[F - 1 - leido++];
    }
    const out = new Uint8Array(pase + L + anexo);
    out.set(d.subarray(0, pase)); out.set(salida, pase); out.set(datos.subarray(datos.length - anexo), pase + L);
    return out;
  }
  return datos;
}
