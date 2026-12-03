// Formato común de sprites (v2) para todas las generaciones.
// Cada sprite: paleta normal y variocolor (16 colores RGB) y uno o más fotogramas de w×h índices
// (255 = transparente). Opcionalmente una animación: lista de [fotograma, duración en 1/60 s].
// Los sprites salen de la ROM del usuario y solo se guardan en su navegador.

export const TRANSPARENTE = 255;

export function nuevoConjunto() {
  const partes = [], indice = {}, anims = {};
  let tam = 0;
  return {
    /** paletas: arrays de 16 [r,g,b]; fotogramas: Uint8Array(w*h) cada uno */
    añadir(id, w, h, fotogramas, palN, palS, anim = null) {
      if (!fotogramas.length || indice[id]) return;
      const bloque = new Uint8Array(96 + fotogramas.length * w * h);
      for (let k = 0; k < 16; k++) for (let c = 0; c < 3; c++) { bloque[k * 3 + c] = palN[k]?.[c] ?? 0; bloque[48 + k * 3 + c] = (palS ?? palN)[k]?.[c] ?? 0; }
      fotogramas.forEach((f, i) => bloque.set(f, 96 + i * w * h));
      indice[id] = [tam, w, h, fotogramas.length];
      if (anim?.length) anims[id] = anim;
      partes.push(bloque); tam += bloque.length;
    },
    get n() { return partes.length; },
    fin() {
      if (!partes.length) return null;
      const datos = new Uint8Array(tam);
      let o = 0;
      for (const p of partes) { datos.set(p, o); o += p.length; }
      return { formato: 2, indice, datos, anims };
    },
  };
}

/** Color de 15 bits (GBA/DS/GBC) a [r,g,b] */
export const rgb15 = v => [((v & 31) * 255 / 31) | 0, (((v >> 5) & 31) * 255 / 31) | 0, (((v >> 10) & 31) * 255 / 31) | 0];

/** Teselas 4 bpp (8×8, fila a fila) a índices; el 0 pasa a transparente */
export function teselas4(t, w, h, desde = 0) {
  const o = new Uint8Array(w * h), tw = w / 8;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const tile = (y >> 3) * tw + (x >> 3), b = t[desde + tile * 32 + (y & 7) * 4 + ((x & 7) >> 1)];
    const v = x & 1 ? b >> 4 : b & 15;
    o[y * w + x] = v ? v : TRANSPARENTE;
  }
  return o;
}

/** Game Boy: el blanco (índice 0) conectado con el borde es fondo transparente; el del interior se queda blanco */
export function fondoTransparente(f, w, h) {
  const o = f.slice(), pila = [];
  for (let x = 0; x < w; x++) pila.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) pila.push(y * w, y * w + w - 1);
  while (pila.length) {
    const p = pila.pop();
    if (o[p] !== 0) continue;
    o[p] = TRANSPARENTE;
    const x = p % w;
    if (x > 0) pila.push(p - 1);
    if (x < w - 1) pila.push(p + 1);
    if (p >= w) pila.push(p - w);
    if (p + w < w * h) pila.push(p + w);
  }
  return o;
}

/** LZ77 de GBA/DS (tipo 0x10) */
export function lz10(d, o = 0) {
  if (d[o] !== 0x10) throw new Error('No es LZ77');
  const n = d[o + 1] | (d[o + 2] << 8) | (d[o + 3] << 16);
  if (!n || n > 0x40000) throw new Error('LZ77: tamaño raro');
  const out = new Uint8Array(n);
  let i = o + 4, p = 0;
  while (p < n) {
    if (i >= d.length) throw new Error('LZ77 truncado');
    const f = d[i++];
    for (let b = 0; b < 8 && p < n; b++) {
      if (!(f & (0x80 >> b))) { out[p++] = d[i++]; continue; }
      const len = (d[i] >> 4) + 3, disp = (((d[i] & 15) << 8) | d[i + 1]) + 1;
      i += 2;
      if (disp > p) throw new Error('LZ77 corrupto');
      for (let k = 0; k < len && p < n; k++, p++) out[p] = out[p - disp];
    }
  }
  return out;
}
