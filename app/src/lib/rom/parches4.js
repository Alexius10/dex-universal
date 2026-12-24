// v1.59: mejoras del juego de Platino (regla parches_gba, la misma que en 3.ª generación; pret/pokeplatinum).
// - texto: la velocidad del texto con la que empieza la partida. - mt: enseñar una MT ya no la quita de la mochila.
// - obediencia: el juego deja de mirar las medallas. - caramelo: usar el Caramelo Raro no lo gasta (venderlo o darlo, sí).
// - repelente: el Repelente pasa a objeto clave y se enciende y se apaga. El contador de pasos admite de 0 a 255 y el mayor del
//   juego es 250: 255 queda como «encendido» y ya no baja.
// - Los objetos que hacen falta están ya en la mochila al empezar (mochila4.js). Todo se localiza por su forma, no por posición.
import { u16, u32, codificar4 } from './nds.js';
import { w16 } from './nds-escritura.js';
import { blThumb, aOffset9, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { darAlEmpezar4 } from './mochila4.js';

export const OV_REPEL = 6, OV_COMBATE = 16, OV_MOCHILA = 84;
const REPELENTE = 0x4f, CARAMELO = 0x32, BANCO_MOCHILA = 7, BANCO_DESC = 391;
const SUPER_ENCENDIDO = 0xff;
export const NOMBRES4 = { texto: 'Texto rápido', mt: 'MT reutilizables', obediencia: 'Obediencia total', caramelo: 'Caramelo Raro infinito', repelente: 'Repelente infinito' };

// patrón: pares hex; «..» vale cualquiera
const patron = s => s.trim().split(/\s+/).flatMap(p => p.match(/../g)).map(x => (x === '..' ? -1 : parseInt(x, 16)));
function unico(d, s) {
  const p = patron(s); let r = -1;
  for (let i = 0; i + p.length <= d.length; i += 2) { let k = 0; while (k < p.length && (p[k] < 0 || d[i + k] === p[k])) k++; if (k === p.length) { if (r >= 0) return -1; r = i; } }
  return r;
}
const destino = (d, o, ram) => {
  const a = u16(d, o), b = u16(d, o + 2);
  if (a >> 11 !== 0x1e || b >> 11 !== 0x1f) throw new Error('el código no es el esperado');
  let v = ((a & 0x7ff) << 12) | ((b & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000;
  return ram + o + 4 + v;
};
const propio = dir => dir >= 0x1ff8000 && dir < 0x2000000; // código añadido por Fragua (ITCM)

const P = {
  texto: ['0021 0222 .... .... 2188 0f20 8143 ..20 0843 2080 2188 3020 8143', 14], // Options_Init: 1 media, 2 rápida
  mt: ['.... .... 0028 07.. 0848 0122 2958 0c23 4868 898c .... ....', 6], // TeachMove: bne → b
  caramelo: ['.... .... 0128 ..d1 ..48 0122 2958 0c23 4868 898c .... .... 201c 1a21', 20], // usar un objeto sobre un Pokémon
  obediencia: ['.... .... 0828 .... 0cb0 0020 f8bd 0a98 0a26', 6], // 8 medallas: el salto a «puede desobedecer»
  usar: ['4d2d 03d0 4c2d 01d0 4f2d 05d1 201c 291c .... ....', 16], // la mochila: usar un repelente
  gastar: ['38b5 041c 0d1c .... .... .... .... 0028 09d1 ..48 0021 2152 4520 8000 2058 3e21 .... .... 38bd', 0], // TryUseRepel
  pasos: ['10b5 0c1c .... .... .... .... 0178 .... .... .... 0170 0078 0028 07d1 7f21 201c 0901 0022', 12], // un paso con repelente
};
const sitio = (d, k) => { const i = unico(d, P[k][0]); return i < 0 ? -1 : i + P[k][1]; };

/** ctx: { a9, ov6, ov16, ov84 }. Devuelve { texto, mt… } con lo que ya lleva la ROM; null si no lleva nada; undefined en lo no reconocido */
export function leerParches4({ a9, ov16, ov84 }) {
  const r = {}, si = (k, f) => { try { if (f()) r[k] = true; } catch { /* no se reconoce: no está */ } };
  si('texto', () => { const o = sitio(a9, 'texto'); return o >= 0 && a9[o] === 2; });
  si('mt', () => { const o = sitio(a9, 'mt'); return o >= 0 && a9[o + 1] === 0xe0; });
  si('caramelo', () => { const o = sitio(a9, 'caramelo'); return o >= 0 && propio(destino(a9, o, 0x2000000)); });
  si('obediencia', () => { const o = sitio(ov16.d, 'obediencia'); return o >= 0 && u16(ov16.d, o) === 0x46c0; });
  si('repelente', () => { const o = sitio(ov84.d, 'usar'); return o >= 0 && propio(destino(ov84.d, o, ov84.ram)); });
  return Object.keys(r).length ? r : null;
}

const texto = s => { const r = []; s.split('\n').forEach((l, k) => { if (k) r.push(0xe000); const c = codificar4(l); if (!c) throw new Error('hay letras que el juego no tiene'); r.push(...c); }); return [...r, 0xffff]; };

/** ctx: { C, textos: { banco, poner }, datosObjeto: ix → registro }. quiere/base: { texto: true… }. Devuelve { cambios, noAplicados, objetos, tocaTextos } */
export function escribirParches4({ C, textos, datosObjeto }, quiere, base) {
  const cambios = [], noAplicados = [], alEmpezar = []; let tocaTextos = false, objetos = false;
  const q = quiere ?? {}, b = base ?? {};
  for (const k of Object.keys(b)) if (b[k] && !q[k] && NOMBRES4[k]) noAplicados.push(`${NOMBRES4[k]}: la ROM base ya lo lleva y no se puede quitar; se mantiene.`);
  const nuevo = k => q[k] && !b[k];
  const hacer = (k, f) => { if (!nuevo(k)) return; try { f(); cambios.push(NOMBRES4[k]); } catch (e) { noAplicados.push(`${NOMBRES4[k]}: ${e.message}.`); } };
  const busca = (d, k) => { const o = sitio(d, k); if (o < 0) throw new Error('no se reconoce esa parte del juego'); return o; };
  const B = C.base9, bolsillo = ix => (u16(datosObjeto(ix), 8) >> 7) & 15;

  hacer('texto', () => C.poner(null, B + busca(C.arm9(), 'texto'), [2]));
  hacer('mt', () => { const o = busca(C.arm9(), 'mt'); C.poner(null, B + o + 1, [0xe0]); });
  hacer('obediencia', () => { const { d, ram } = C.overlay(OV_COMBATE), o = busca(d, 'obediencia'); C.poner(OV_COMBATE, ram + o, [0xc0, 0x46]); });
  hacer('caramelo', () => {
    const o = busca(C.arm9(), 'caramelo'), quitar = destino(C.arm9(), o, B);
    // push {r3,lr}; cmp r1,#50; beq fin; bl quitar; fin: pop {r3,pc}
    const dir = C.reservar(d => [0x08, 0xb5, CARAMELO, 0x29, 0x01, 0xd0, ...blThumb(d + 6, quitar), 0x08, 0xbd]);
    C.poner(null, B + o, blThumb(B + o, dir));
    alEmpezar.push([bolsillo(CARAMELO), CARAMELO, 1]);
  });
  hacer('repelente', () => {
    const m = C.overlay(OV_MOCHILA), p = C.overlay(OV_REPEL), o = busca(m.d, 'usar'), g = busca(m.d, 'gastar'), s = busca(p.d, 'pasos'), r = datosObjeto(REPELENTE);
    const T = n => destino(m.d, g + n, m.ram);
    if (destino(m.d, o, m.ram) !== m.ram + g) throw new Error('no se reconoce esa parte del juego');
    const especial = T(6), sonido = T(0x46), frase = T(0x52), contador = destino(p.d, s - 4, p.ram), lit = u32(m.d, ((g + 0x12 + 4) & ~3) + m.d[g + 0x12] * 4);
    const t = abrirTextos4(textos.banco(BANCO_MOCHILA)), n = t.l.length;
    if (n > 250) throw new Error('no caben más textos en la mochila');
    t.l.push(texto('Repelente encendido. No se gasta:\núsalo otra vez para apagarlo.'), texto('Repelente apagado.'));
    const dir = C.reservar(d => [
      0x38, 0xb5, 0x04, 0x1c, REPELENTE, 0x29, 0x02, 0xd0, ...blThumb(d + 8, m.ram + g), 0x38, 0xbd, // los demás repelentes, como siempre
      ...blThumb(d + 0x0e, especial), ...blThumb(d + 0x12, contador), 0x01, 0x78, n, 0x25, SUPER_ENCENDIDO, 0x22, SUPER_ENCENDIDO, 0x29, 0x01, 0xd1, 0x00, 0x22, 0x6d, 0x1c, 0x02, 0x70,
      0x07, 0x49, 0x00, 0x22, 0x62, 0x52, 0x06, 0x20, 0x00, 0x02, ...blThumb(d + 0x30, sonido), 0x45, 0x20, 0x80, 0x00, 0x20, 0x58, 0x29, 0x1c, ...blThumb(d + 0x3c, frase), 0x38, 0xbd,
      0xc0, 0x46, lit & 255, (lit >> 8) & 255, (lit >> 16) & 255, lit >>> 24]);
    C.poner(OV_MOCHILA, m.ram + o, blThumb(m.ram + o, dir));
    // ldrb r1,[r0]; subs r1,#1; cmp r1,#0xfe; bhs fin; strb r1,[r0]: ni sin repelente (0) ni encendido (255) cuentan pasos
    C.poner(OV_REPEL, p.ram + s, [0x01, 0x78, 0x49, 0x1e, 0xfe, 0x29, 0x0b, 0xd2, 0x01, 0x70]);
    textos.poner(BANCO_MOCHILA, cerrarTextos4(t));
    const td = abrirTextos4(textos.banco(BANCO_DESC));
    td.l[REPELENTE] = texto('Repele Pokémon salvajes débiles.\nNo se gasta: úsalo para encenderlo\ny otra vez para apagarlo.');
    textos.poner(BANCO_DESC, cerrarTextos4(td)); tocaTextos = true;
    w16(r, 0, 0); // objeto clave: sin precio, no se tira y va a su bolsillo
    w16(r, 8, (u16(r, 8) & 0x1f) | 0x20 | (7 << 7)); objetos = true;
    alEmpezar.push([7, REPELENTE, 1]);
  });
  if (alEmpezar.length) try { darAlEmpezar4(C, aOffset9, alEmpezar); } catch (e) { noAplicados.push(`Objetos en la mochila al empezar: ${e.message}.`); }
  return { cambios, noAplicados, tocaTextos, objetos };
}
