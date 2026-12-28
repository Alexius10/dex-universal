// v1.86: textos de 5.ª generación, para cambiar líneas sueltas: cada línea se abre como lista de códigos (con su 0xFFFF final); las que no se tocan
// quedan igual, y un banco sin cambios vuelve a salir byte a byte.
import { u16, u32 } from './nds.js';

const CLAVE = i => (0x7c89 + i * 0x2983) & 0xffff, rota = k => ((k << 3) | (k >> 13)) & 0xffff;
export function abrirTextos5(d) {
  const n = u16(d, 2), s = u32(d, 12);
  if (u16(d, 0) !== 1 || s !== 16) throw new Error('el formato de los textos no es el esperado');
  const l = Array.from({ length: n }, (_, i) => {
    const o = s + u32(d, s + 4 + i * 8), ln = u16(d, s + 8 + i * 8); let k = CLAVE(i); const c = [];
    for (let j = 0; j < ln; j++) { c.push(u16(d, o + j * 2) ^ k); k = rota(k); }
    c.marca = u16(d, s + 10 + i * 8); return c;
  });
  l.relleno = d[15 + d[16] + d[17] * 256 + d[18] * 65536] ?? 0; // el último byte, por si hay que rellenar
  return l;
}
export function cerrarTextos5(l) {
  const datos = 4 + l.length * 8, tam = datos + l.reduce((t, c) => t + c.length * 2, 0), sec = (tam + 3) & ~3, o = new Uint8Array(16 + sec);
  const p16 = (q, v) => { o[q] = v & 255; o[q + 1] = (v >> 8) & 255; }, p32 = (q, v) => { p16(q, v & 0xffff); p16(q + 2, v >>> 16); };
  p16(0, 1); p16(2, l.length); p32(4, sec); p32(12, 16); p32(16, sec);
  let q = datos;
  l.forEach((c, i) => {
    p32(20 + i * 8, q); p16(24 + i * 8, c.length); p16(26 + i * 8, c.marca ?? 0); let k = CLAVE(i);
    for (const v of c) { p16(16 + q, v ^ k); q += 2; k = rota(k); }
  });
  o.fill(l.relleno ?? 0, 16 + tam);
  return o;
}
const FIN = 0xffff, NL = 0xfffe;
/** Texto corriente → códigos (sin el final) */
export const codificar5 = s => Array.from(s, c => (c === '\n' ? NL : c === '♂' ? 0x246d : c === '♀' ? 0x246e : c.charCodeAt(0)));
/** Lo que dice una línea; las órdenes (0xF000, nombres de jugador, pausas…) salen como «\u0001» para poder buscar en ella */
export function plano5(c) {
  let s = ''; const pos = [];
  for (let j = 0; j < c.length && c[j] !== FIN; j++) {
    pos.push(j);
    if (c[j] === 0xf000) { s += '\u0001'; j += 2 + (c[j + 2] ?? 0); } else s += c[j] === NL ? '\n' : c[j] === 0x246d ? '♂' : c[j] === 0x246e ? '♀' : String.fromCharCode(c[j]);
  }
  pos.push(c.length - 1);
  return { s, pos };
}
/** Cambia en la línea el trozo que encaja con la expresión (sin órdenes dentro) por otro texto. Devuelve la línea nueva o null si no encaja */
export function cambiarTrozo5(c, re, nuevo) {
  const { s, pos } = plano5(c), m = re.exec(s);
  if (!m || m[0].includes('\u0001')) return null;
  const r = [...c.slice(0, pos[m.index]), ...codificar5(typeof nuevo === 'function' ? nuevo(m) : nuevo), ...c.slice(pos[m.index + m[0].length])];
  r.marca = c.marca; return r;
}

/** Anchura de cada letra (letra del juego, formato NFTR: cada dibujo lleva delante tres bytes, el último es lo que avanza) */
export function anchos5(f) {
  const cg = u32(f, 0x20), tam = u16(f, cg + 2), m = new Map();
  for (let o = u32(f, 0x28), n = 0; o && o + 12 <= f.length && n < 99; o = u32(f, o + 8), n++) {
    const a = u16(f, o), b = u16(f, o + 2), t = u16(f, o + 4);
    if (t === 0) for (let c = a; c <= b; c++) m.set(c, u16(f, o + 12) + c - a);
    else if (t === 1) for (let c = a; c <= b; c++) { const g = u16(f, o + 12 + 2 * (c - a)); if (g !== 0xffff) m.set(c, g); }
    else for (let k = 0; k < u16(f, o + 12); k++) m.set(u16(f, o + 14 + 4 * k), u16(f, o + 16 + 4 * k));
  }
  return Object.assign(c => (m.has(c) ? f[cg + 8 + m.get(c) * tam + 2] : 12), { tiene: c => m.has(c) }); // tiene: si el juego sabe dibujar esa letra
}
const PAGINA = 0xbe01, SUBE = 0xbe00; // órdenes del texto: página nueva y subir una línea
/** sube: false para los cuadros que enseñan todas las líneas a la vez (la Pokédex). Si alguna línea se sale del cuadro (224 puntos), reparte de nuevo las palabras de esa página; las demás no se tocan */
export function ajustar5(c, ancho, max = 224, sube = true) {
  const fichas = [];
  for (let i = 0; i < c.length && c[i] !== FIN;) { const n = c[i] === 0xf000 ? 3 + (c[i + 2] ?? 0) : 1; fichas.push(c.slice(i, i + n)); i += n; }
  const w = f => (f[0] === NL ? 0 : f[0] === 0xf000 ? (f[1] >> 8 === 1 ? 60 : 0) : ancho(f[0])), W = l => l.reduce((t, f) => t + w(f), 0); // una orden 1xx es un nombre
  const orden = (f, k) => f[0] === 0xf000 && f[1] === k, partir = (l, es) => l.reduce((r, f) => { if (es(f)) r.push([]); else r.at(-1).push(f); return r; }, [[]]);
  const pags = []; let p = [];
  for (const f of fichas) { p.push(f); if (orden(f, PAGINA)) { pags.push(p); p = []; } }
  pags.push(p);
  const res = pags.flatMap(q => {
    if (partir(q, f => f[0] === NL).every(l => W(l) <= max)) return q;
    const ini = q[0]?.[0] === NL ? [q[0]] : [], fin = orden(q.at(-1), PAGINA) ? [q.at(-1)] : [], medio = q.slice(ini.length, q.length - fin.length).filter(f => !orden(f, SUBE)), lineas = [];
    for (const pal of partir(medio, f => f[0] === NL || f[0] === 0x20)) { const u = lineas.at(-1); if (u && W(u) + ancho(0x20) + W(pal) <= max) u.push([0x20], ...pal); else lineas.push(pal); }
    return [...ini, ...lineas.flatMap((l, i) => [...(i > 1 && sube ? [[0xf000, SUBE, 0]] : []), ...(i ? [[NL]] : []), ...l]), ...fin];
  });
  const r = [...res.flat(), FIN]; r.marca = c.marca; return r;
}
