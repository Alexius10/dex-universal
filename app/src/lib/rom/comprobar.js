// v1.45: mira el archivo que elige el usuario antes de leerlo. Devuelve la ROM (sacándola del .zip si hace falta)
// o lanza un error que dice qué es ese archivo y qué hacer. Todo en el dispositivo.
const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;
const trozo = async (f, a, b) => new Uint8Array(await f.slice(a, b).arrayBuffer());
const txt = (b, a, n) => String.fromCharCode(...b.slice(a, a + n));
const MB = n => (n >= 1 << 20 ? `${(n / (1 << 20)).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const ROM = /\.(gb|gbc|gba|nds)$/i;
const JUEGOS = 'Amarillo, Oro, Plata, Cristal, Rubí, Zafiro, Esmeralda, Rojo Fuego, Verde Hoja, Diamante, Perla, Platino, HeartGold, SoulSilver, Negro, Blanco, Negro 2 y Blanco 2';
const MAXIMO = 512 * (1 << 20) + 4096; // la ROM de DS más grande

/** Lista de archivos de un .zip (directorio central). No admite cifrados ni ZIP64. */
async function listaZip(f) {
  const cola = await trozo(f, Math.max(0, f.size - 65557), f.size);
  let i = cola.length - 22;
  while (i >= 0 && u32(cola, i) !== 0x06054b50) i--;
  if (i < 0) throw new Error('El .zip está dañado o incompleto. Vuelve a copiarlo o descomprímelo y elige el archivo de dentro.');
  const n = u16(cola, i + 10), dir = await trozo(f, u32(cola, i + 16), u32(cola, i + 16) + u32(cola, i + 12)), out = [];
  for (let p = 0, k = 0; k < n && p + 46 <= dir.length && u32(dir, p) === 0x02014b50; k++) {
    const nl = u16(dir, p + 28);
    out.push({ nombre: new TextDecoder().decode(dir.slice(p + 46, p + 46 + nl)), cifrado: !!(u16(dir, p + 8) & 1), metodo: u16(dir, p + 10), comp: u32(dir, p + 20), tam: u32(dir, p + 24), pos: u32(dir, p + 42) });
    p += 46 + nl + u16(dir, p + 30) + u16(dir, p + 32);
  }
  return out;
}

/** Descomprime y para en cuanto sale más de lo que el .zip dice que ocupa (v1.66): así un .zip trucado no llena la memoria */
async function inflar(datos, tam) {
  const l = datos.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), trozos = []; let n = 0;
  for (;;) {
    const { done, value } = await l.read();
    if (done) break;
    n += value.length;
    if (n > tam) { await l.cancel().catch(() => {}); return null; }
    trozos.push(value);
  }
  return new Blob(trozos);
}

async function deZip(f, alAbrir) {
  const l = (await listaZip(f)).filter(x => ROM.test(x.nombre) && !/(^|\/)(__MACOSX\/|\._)/.test(x.nombre));
  if (!l.length) throw new Error('En este .zip no hay ningún archivo .gb, .gbc, .gba o .nds.');
  if (l.length > 1) throw new Error(`En este .zip hay ${l.length} juegos. Descomprímelo y elige solo uno.`);
  const x = l[0];
  if (x.cifrado) throw new Error('Este .zip tiene contraseña. Descomprímelo y elige el archivo de dentro.');
  if (x.tam > MAXIMO) throw new Error('El archivo de dentro del .zip es demasiado grande para ser un juego de Game Boy, GBA o DS.');
  if ((x.metodo !== 0 && x.metodo !== 8) || (x.metodo === 8 && !globalThis.DecompressionStream)) throw new Error('Este navegador no puede abrir este .zip. Descomprímelo y elige el archivo de dentro.');
  alAbrir?.();
  const cab = await trozo(f, x.pos, x.pos + 30);
  const ini = x.pos + 30 + u16(cab, 26) + u16(cab, 28), datos = f.slice(ini, ini + x.comp);
  let b;
  try { b = x.metodo === 0 ? datos : await inflar(datos, x.tam); } catch { b = null; }
  if (!b || b.size !== x.tam) throw new Error('El .zip está dañado: el juego de dentro no se puede sacar entero.');
  return new File([b], x.nombre.split('/').pop(), { type: 'application/octet-stream' });
}

/** Comprueba el archivo y devuelve la ROM lista para leer. alAbrir: se llama si hay que descomprimir. */
export async function comprobarRom(file, alAbrir) {
  if (!file.size) throw new Error('El archivo está vacío (0 KB). Vuelve a copiarlo desde donde lo tengas.');
  let c;
  try { c = await trozo(file, 0, 0x200); } catch { throw new Error('No se puede leer el archivo. Si está en la nube (Drive, iCloud…), descárgalo antes a este dispositivo.'); }
  const m4 = txt(c, 0, 4);
  if (u32(c, 0) === 0x04034b50 || u32(c, 0) === 0x06054b50) {
    const r = await deZip(file, alAbrir), m = u32(await trozo(r, 0, 4), 0);
    if (m === 0x04034b50) throw new Error('Dentro de este .zip hay otro .zip. Descomprímelo y elige el juego.'); // v1.66
    return comprobarRom(r);
  }
  if (m4 === 'Rar!' || (c[0] === 0x37 && c[1] === 0x7a && c[2] === 0xbc && c[3] === 0xaf) || (c[0] === 0x1f && c[1] === 0x8b)) throw new Error('Este archivo está comprimido en un formato que la app no abre (.rar, .7z o .gz). Descomprímelo y elige el archivo .gb, .gbc, .gba o .nds de dentro.');
  if (m4 === 'PATC' || m4 === 'BPS1' || m4 === 'UPS1' || (c[0] === 0xd6 && c[1] === 0xc3 && c[2] === 0xc4)) throw new Error('Este archivo es un parche, no un juego. Aplícalo antes sobre su ROM original y elige aquí la ROM que resulte.');
  // Game Boy: logo en la cabecera y tamaño declarado
  if (c.length >= 0x150 && c[0x104] === 0xce && c[0x105] === 0xed && c[0x106] === 0x66 && c[0x107] === 0x66) {
    const t = c[0x148] <= 8 ? 0x8000 << c[0x148] : 0;
    if (file.size < t) throw incompleta(file.size, t);
    return file;
  }
  if (c.length >= 0xc0 && c[0xb2] === 0x96) {
    const pk = /^(AXV|AXP|BPE|BPR|BPG)/.test(txt(c, 0xac, 4)) || /^POKEMON (RUBY|SAPP|EMER|FIRE|LEAF)/.test(txt(c, 0xa0, 12));
    if (!pk) throw noAdmitido(txt(c, 0xa0, 12));
    if (file.size < 0x1000000) throw incompleta(file.size, 0x1000000);
    return file;
  }
  // DS: la suma del logo de la cabecera es siempre la misma
  if (c.length >= 0x160 && (u16(c, 0x15c) === 0xcf56 || /^POKEMON/.test(txt(c, 0, 12)))) {
    const t = u32(c, 0x80);
    if (file.size < t) throw incompleta(file.size, t);
    return file;
  }
  if (/\.(sav|srm|dsv|sa[0-9]|state?|ss[0-9])$/i.test(file.name ?? '') || [0x2000, 0x8000, 0x10000, 0x20000, 0x80000].includes(file.size)) throw new Error('Este archivo parece una partida guardada, no un juego. Elige la ROM. (Las partidas de Negro y Blanco se abren en la pestaña Partida.)');
  if (/\.(3ds|cia|cxi|nsp|xci)$/i.test(file.name ?? '')) throw new Error('Los juegos de 3DS y Switch no se pueden modificar con Fragua. Funciona con Game Boy, Game Boy Color, GBA y DS.');
  throw new Error(`«${file.name}» no es una ROM de Game Boy, GBA o DS. Elige un archivo .gb, .gbc, .gba o .nds (o un .zip con uno dentro).`);
}
const incompleta = (hay, falta) => new Error(`La ROM está incompleta: ocupa ${MB(hay)} y debería ocupar ${MB(falta)}. Seguramente se cortó al copiarla. Vuelve a copiarla entera.`);
const limpiar = t => t.replace(/[^\x20-\x7e]/g, '').trim();
export const noAdmitido = t => new Error(`${limpiar(t ?? '') ? `«${limpiar(t)}» no es` : 'Este juego no es'} uno de los juegos que se pueden modificar. Juegos admitidos: ${JUEGOS}.`);

/** Idioma de la ROM según la última letra de su código (GBA y DS); null si es española o no se sabe. */
export function otroIdioma(codigo) {
  if (!codigo || codigo.length < 4) return null;
  return { E: 'inglés', O: 'inglés', P: 'inglés', F: 'francés', D: 'alemán', I: 'italiano', J: 'japonés', K: 'coreano' }[codigo[3]] ?? null;
}

/** Nombre de la edición por su código (la app agrupa las parejas: «Rubí / Zafiro»); null si no se reconoce. */
export const nombreEdicion = c => ({ AAU: 'Oro', AAX: 'Plata', AXV: 'Rubí', AXP: 'Zafiro', BPE: 'Esmeralda', BPR: 'Rojo Fuego', BPG: 'Verde Hoja', CPU: 'Platino', ADA: 'Diamante', APA: 'Perla', IPK: 'HeartGold', IPG: 'SoulSilver', IRB: 'Negro', IRA: 'Blanco', IRE: 'Negro 2', IRD: 'Blanco 2' }[(c ?? '').slice(0, 3)] ?? null);
