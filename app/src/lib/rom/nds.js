// Lectura de ROMs de Nintendo DS sin cargar el archivo entero.
// `leer(offset, longitud)` -> Promise<Uint8Array>

export function lectorDeArchivo(file) {
  return async (off, len) => new Uint8Array(await file.slice(off, off + len).arrayBuffer());
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
export { u16, u32 };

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
        if (l === 0) break;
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
      if (!encontrado) throw new Error(`No existe ${ruta} en la ROM`);
      if (encontrado.fid !== undefined) return encontrado.fid;
      dir = encontrado.dir;
    }
    throw new Error(`${ruta} es una carpeta`);
  }
  async function archivo(ruta) {
    const [a, b] = rango(idDeRuta(ruta));
    return leer(a, b - a);
  }
  return { titulo, codigo, archivo };
}

// Archivo NARC -> lista de Uint8Array
export function narc(d) {
  if (String.fromCharCode(...d.slice(0, 4)) !== 'NARC') throw new Error('No es un NARC');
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
    let s = '';
    for (const c of dec) {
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
