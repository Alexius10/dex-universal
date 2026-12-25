// v1.70: naturaleza, IV y EV a la vista en los juegos de GBA. Código propio en tools/asm3/ivev_*.c (compilado con tpl3.py y metido
// aquí con meter.py). Pares hex; <x> es la dirección de x.
import { buscarTodas } from './buscar.js';
import { codificarTexto3 } from './gba.js';
const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8), u32 = (d, o) => (u16(d, o) | (u16(d, o + 2) << 16)) >>> 0, le32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24];
const NO = () => { throw new Error('no se reconoce la pantalla de datos del Pokémon'); };
const patron = s => s.trim().split(/\s+/).flatMap(p => p.match(/../g)).map(x => (x === '..' ? null : parseInt(x, 16)));
const unico = (d, s) => { const r = buscarTodas(d, patron(s), 0, 0x200000); return r.length === 1 ? r[0] : -1; };
function salto(d, o) { // a dónde va un bl
  const h = u16(d, o), l = u16(d, o + 2); if (h >> 11 !== 0x1e || l >> 11 !== 0x1f) NO();
  let v = ((h & 0x7ff) << 12) | ((l & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000; return o + 4 + v;
}
const bl = (de, a) => { const v = a - de - 4; if (Math.abs(v) >= 0x400000) NO(); return [(v >> 12) & 255, 0xf0 | ((v >> 20) & 7), (v >> 1) & 255, 0xf8 | ((v >> 9) & 7)]; };
const bytes = (t, refs) => t.split(' ').flatMap(p => { if (p[0] !== '<') return p.match(/../g).map(x => parseInt(x, 16)); const v = refs[p.slice(1, -1)]; if (v == null) NO(); return le32(v); });
/** Coloca las rutinas y devuelve nombre → dirección (con el bit de Thumb). Las que se llaman entre sí van primero */
function colocar(codigo, orden, refs, poner, reservar) {
  for (const k of orden) { const b = bytes(codigo[k], new Proxy(refs, { get: (o, x) => o[x] ?? null })), o = reservar(b.length); if (o % 4) NO(); poner(o, b); refs[k] = PTR + o + 1; }
  return refs;
}
const datos = (b, poner, reservar) => { const o = reservar(b.length); poner(o, b); return PTR + o; };

// ---- Rojo Fuego y Verde Hoja
const FR = {
  // <fr>
  pinta: 'f0b5 03af 93b0 6d48 0068 6f49 0490 4458 0121 6008 0d00 0c40 1921 06df 4800 0619 182e 00d9 193e 0499 6548 085c 0b90 6548 085c 0a90 6548 0268 052e 09d3 0120 451c 761f 401e 0328 03d8 042e 20b4 01bc f6d8 0995 0a98 0128 0392 01d0 1a20 00e0 2720 0690 5948 0d18 0024 e243 0a98 0028 0c92 0595 17d0 0022 564b 2800 0699 00f0 c8f8 0100 12ad 534a 2800 00f0 c3f8 0295 0c99 0191 5149 0091 4d21 0a1a 0221 0423 4f4d 0b98 0ee0 4e48 0818 0399 4988 0290 0192 4948 0090 0e31 ff22 0a40 0221 0423 0b98 484d 00f0 a7f8 039a 701c 0d90 4648 0499 0e18 121d 1625 0320 0890 1196 042c 0899 00d0 a11c 601c 022c 0f90 00d3 0800 1092 1288 0999 0d9b 9942 374b 07d0 8842 3b4b 04d0 0d99 8842 3a4b 00d0 334b 0e93 ff23 0a99 0029 0793 10d0 0699 4118 0022 0598 344b 00f0 75f8 0100 12ac 2000 324a 00f0 70f8 4d21 0a1a 119e 03e0 3232 1a40 119e 3400 0e98 0090 0c98 0190 0294 0221 0b98 2b00 2a4c 00f0 5ff8 109a 921c 761d 0d35 0f9c 052c b9d1 2648 0499 0818 0399 ca89 0290 0c98 0190 1848 0090 0f32 079d 2a40 0221 1191 5723 0b9c 2000 1e4e 00f0 44f8 1d48 0499 0818 0399 0a8a 0f49 0091 0c99 0191 0290 0f32 2a40 6423 184e 2000 1199 00f0 32f8 13b0 f0bc 01bc 0047 <pantalla> 0330 0000 0133 0000 9032 0000 <huecos> <dato> <numero> <colores> <escribe> 9030 0000 <escribe> 9c30 0000 <rojo> <azul> <dato> <numero> <escribe> a431 0000 <escribe> b031 0000 <escribe> 1847 1047 2847 2047 3047',
  numero: 'd0b5 02af 0022 6429 0bd3 0023 5b1e 6439 6329 fbd8 002b 06d0 5b42 5f3b 0370 0123 02e0 1300 00e0 0023 0a29 04d3 0022 521c 0a39 0929 fbd8 1400 1c43 02d0 5f3a c254 5b1c 5a1c ff24 8454 5f39 c154 0620 5043 d0bc 02bc 0847',
  nombre: '80b5 00af 0749 0968 074a 895c 0029 00d0 0648 0129 00d1 0648 0649 00f0 0df8 80bc 01bc 0047 <pantalla> 0133 0000 <tEV> <tIV> <nombreO> 0847',
  controles: '80b5 00af 0848 0068 0849 415c 0029 01d0 0848 00e0 0648 0129 00d1 0748 0749 00f0 0ff8 80bc 01bc 0047 <pantalla> 0133 0000 <c0> <c2> <c1> <controlesO> 0847',
  tecla: 'f0b5 03af 81b0 1f49 00f0 52f8 0400 0006 33d1 1d48 0168 1d48 0818 1d4a 8a5c 012a 0bd1 1c4a 1288 d207 27d0 0322 1203 8e18 0178 0129 04d8 491c 03e0 0021 0170 1ce0 0021 0170 0520 1449 00f0 32f8 1348 00f0 30f8 0120 1249 00f0 2bf8 3078 0225 114a 2900 00f0 27f8 7078 0f4a 2900 00f0 22f8 f078 0e4a 2900 00f0 1df8 2000 01b0 f0bc 02bc 0847 <activa> <pantalla> 0133 0000 1432 0000 <teclas> <sonido> <panel> <cabecera> <copia> <copia> <copia> 0847 0047 1047',
  // </fr>
};
// el texto de la derecha (elige por página), el título y los botones de la página de características, y la lectura de botones
const P_FR = {
  panel: '10b5 094c 2068 0949 4018 0078 0021 .... .... 2068 0649 4018 0078 0128 12d0 0128 08dc 0028 0bd0 0fe0',
  titulo: '0348 .... .... 0348 .... .... 2be0 0000 .... .... .... .... 0348 .... .... 0348 .... .... 1fe0',
  botones: '0c48 .... .... 0006 0028 06d0 0a48 .... .... 0006 0028 00d1 c3e0 0848 c18d',
};
const VENTANA = [0x00, 0x4b, 0x18, 0x47]; // ldr r3,[pc]; bx r3; .word
function localizarFR(d) {
  const pn = unico(d, P_FR.panel); if (pn < 0 || u32(d, pn + 0x2c) !== 0x3003 || u32(d, pn + 0x30) !== 0x3214) return null;
  const f = salto(d, pn + 0x44); // la función que escribe las características
  if (VENTANA.every((b, k) => d[f + k] === b)) return { hecho: true };
  const t = unico(d, P_FR.titulo), b = unico(d, P_FR.botones); if (t < 0 || b < 0 || f % 4 || u16(d, f) !== 0xb570 || u16(d, f + 0x34) !== 0x2221 && u16(d, f + 0x34) !== 0x2102) return null;
  const cab = t - 0x64, s0 = b - 0x9c;
  if (u16(d, cab) !== 0xb500 || u16(d, cab + 6) !== 0x2805 || u16(d, s0) !== 0x2005 || u32(d, f + 0x164) !== 0x3090 || u32(d, f + 0x168) !== 0x309c || u32(d, f + 0x17c) !== 0x31a4 || u32(d, f + 0x180) !== 0x31b0 || u16(d, pn + 0x12c) !== 0x2120 || u16(d, b + 0x30c) !== 0x2102) return null;
  return { pn, f, t, b, refs: { pantalla: u32(d, pn + 0x28), huecos: u32(d, f + 0x15c), colores: u32(d, f + 0x160), teclas: u32(d, b + 0x3c) + 0x2e, escribe: salto(d, f + 0x38), dato: salto(d, pn + 0x12e), activa: salto(d, b + 2), nombreO: salto(d, t + 2), controlesO: salto(d, t + 8), panel: pn, cabecera: cab, copia: salto(d, b + 0x30e), sonido: salto(d, s0 + 2) } };
}
function escribirFR(d, m, poner, reservar) {
  const R = m.refs, F = ['escribe', 'dato', 'activa', 'nombreO', 'controlesO', 'panel', 'cabecera', 'copia', 'sonido']; for (const k of F) R[k] = PTR + R[k] + 1;
  const pag = [], o0 = u32(d, m.t + 0x14) - PTR; for (let k = 0; d[o0 + k] !== 0xff; k++) { if (k > 20) NO(); pag.push(d[o0 + k]); } // «◄►PÁG.» del juego
  const con = s => datos([...pag, 0, 0xf8, 0, ...codificarTexto3(s), 0xff], poner, reservar), txt = s => datos([...codificarTexto3(s), 0xff], poner, reservar);
  Object.assign(R, { tIV: txt('IV (0 a 31)'), tEV: txt('EV (0 a 255)'), c0: con('IV'), c1: con('EV'), c2: con('DATOS'), rojo: datos([0, 1, 10], poner, reservar), azul: datos([0, 7, 10], poner, reservar) }); // colores de la paleta de esa página
  colocar(FR, ['numero', 'pinta', 'nombre', 'controles', 'tecla'], R, poner, reservar);
  // el sitio de la función antigua sirve de puente: el código nuevo queda demasiado lejos para un salto corto
  [['pinta', m.pn + 0x44], ['nombre', m.t + 2], ['controles', m.t + 8], ['tecla', m.b + 2]].forEach(([k, de], n) => { const p = m.f + 8 * n; poner(p, [...VENTANA, ...le32(R[k])]); poner(de, bl(de, p)); });
}

// ---- Esmeralda
const E = {
  // <e>
  numero: 'd0b5 02af 0022 6429 0bd3 0023 5b1e 6439 6329 fbd8 002b 06d0 5b42 5f3b 0370 0123 02e0 1300 00e0 0023 0a29 04d3 0022 521c 0a39 0929 fbd8 1400 1c43 02d0 5f3a c254 5b1c 5a1c ff24 8454 5f39 c154 0620 5043 d0bc 02bc 0847',
  columna: 'f0b5 03af 91b0 1d00 0792 0a91 0990 3a48 0268 a320 105c 3949 0892 515c 0b91 0528 0ad3 0021 4a1c 401f 0329 03d8 0428 04b4 02bc f7d8 511c 00e0 0121 0d91 0b99 0129 01d0 1a21 00e0 2721 0691 0899 0c31 0891 401c 0c90 2a4c 0126 0d98 0c99 8842 2948 08d0 0d98 8542 2848 04d0 0c98 8542 2748 00d0 2448 0f90 611e 481c 4a78 5108 7f29 01b4 02bc f8d3 fe2a 04d1 411c 0e91 ff21 0170 00e0 0e90 0b98 0028 0a9a 0ed0 0698 2918 0022 0898 1a4b 00f0 38f8 0100 10ac 2000 184a 00f0 33f8 0799 0a1a 0020 0090 0190 0f99 0291 0390 0494 0121 0998 3300 114c 00f0 25f8 052d 01d0 6d1c 00e0 0325 3000 1030 212e 01b4 40bc 0e9c b4d3 11b0 f0bc 01bc 0047 c046 <pantalla> ca40 0000 <linea> <normal> <rojo> <azul> <dato> <numero> <escribe> 1847 1047 2047',
  izquierda: 'd0b5 02af 0648 0221 064a 00f0 0ff8 0421 2e22 0023 044c 00f0 0af8 d0bc 01bc 0047 <plantillas> <ventana> <columna> 1047 2047',
  derecha: 'f0b5 03af 89b0 2d48 0321 2d4a 00f0 7cf8 0221 1422 0423 2b4c 00f0 77f8 2a48 0068 2a49 445c 2a48 0521 2a4a 00f0 6df8 0790 002c 01d0 2949 00e0 2749 012c 0894 00d1 2749 0125 3e22 274b 2800 0591 00f0 5ef8 0690 0200 103a 0024 234b 079e 3000 2100 00f0 54f8 0598 0490 0394 2048 0290 0194 0094 3000 2900 069a 2b00 1d4d 00f0 47f8 089d 002d 15d0 1248 0621 1a4a 00f0 3cf8 012d 01d0 1949 00e0 1749 0491 0394 1849 0291 0194 0094 0222 0121 164c 0b00 00f0 2cf8 09b0 f0bc 01bc 0047 c046 <plantillas> <ventana> <columna> <pantalla> ca40 0000 <ventanas> <ventana> <c0> <c2> <c1> <aDerecha> <icono> <normal> <escribe> <ventana> <tIV> <tEV> <claro> <escribe> 1047 2047 1847 2847',
  tecla: 'f0b5 03af 83b0 2f48 00f0 7cf8 ff21 0140 0129 53d0 2c49 0978 0906 0916 4ed4 2b49 0c68 2b49 6318 615c 0129 0cd1 2949 0988 f122 0a40 012a 41d1 997a 0129 0290 0191 04d8 491c 03e0 0021 9972 37e0 0021 9972 0520 2149 00f0 57f8 2048 0094 2618 0420 c443 0025 e01c 07d0 3019 4079 ff28 03d0 2900 1b4a 00f0 48f8 641c f3d3 1948 00f0 41f8 1948 00f0 3ef8 1848 00f0 3bf8 1848 00f0 38f8 0198 0128 05d9 0620 1649 00f0 32f8 0120 02e0 1348 0099 085c 1349 00f0 2af8 0020 1249 00f0 26f8 0298 03b0 f0bc 02bc 0847 <espera> <fundido> <pantalla> c040 0000 <teclas> <sonido> cd40 0000 <limpia> <textoI> <izquierda> <textoD> <derecha> d140 0000 <quita> <pon> <copia> 0047 0847 1047',
  // </e>
};
// lectura de botones, reparto del texto por página, lectura de la naturaleza al cargar el Pokémon y dibujo del botón A o B
const P_E = {
  botones: '30b5 0006 040e .... .... 0006 000e 0128 6dd0 0948 c179 8022 101c 0840 0028 66d1 064d e98d 4020 0840',
  texto: '.... .... 601c 0004 040c 072c efd9 0648 a900 0918 0868 .... .... 30bc 01bc 0047 0000 .... .... cb40 0000',
  naturaleza: '281c 3121 .... .... 391c a231 0870',
  icono: '10b5 82b0 0006 040e 0906 094b 0029 00d1 803b 1204 120c 1020 0090 0190',
};
function localizarE(d) {
  const b = unico(d, P_E.botones), x = unico(d, P_E.texto), n = unico(d, P_E.naturaleza), ic = unico(d, P_E.icono); if (b < 0 || x < 0 || n < 0 || ic < 0) return null;
  const f = u32(d, u32(d, x + 0x2a) - PTR + 4) - PTR - 1; if (u16(d, f) !== 0xb500) return null; // la función que escribe la página de características
  const [bi, pi, bd, pd, ex] = [2, 3, 4, 5, 6].map(k => salto(d, f + 2 + 4 * k));
  if (VENTANA.every((v, k) => d[pi + k] === v)) return { hecho: true };
  if (pi % 4 || pd % 4 || u16(d, pi) !== 0xb500 || u16(d, pd) !== 0xb500 || u16(d, pi + 6) !== 0x2102 || u16(d, pi + 0x18) !== 0x2204 || u16(d, pd + 6) !== 0x2103 || u16(d, pd + 0x18) !== 0x2202 || u32(d, b + 0xc4) !== 0x40c0 || u16(d, b + 0xb2) !== 0x2005) return null;
  const v = salto(d, pi + 8), t = salto(d, pi + 0x1c); if (u16(d, v + 0x3c) !== 0xb510 || u32(d, v + 0x38) !== 0x40cb || u16(d, v - 0x10a) !== 0x2000 || u16(d, v - 0x11a) !== 0x7800 || u16(d, ex + 0x2a) !== 0x222a || u16(d, t + 0x30) !== 0x2101) return null;
  return { b, pi, pd, tabla: u32(d, t + 0x40), refs: { pantalla: u32(d, b + 0xc0), linea: u32(d, pi + 0x2c), plantillas: u32(d, pi + 0x28), teclas: u32(d, b + 0x3c) + 0x2e, fundido: u32(d, b + 0x38) + 7, dato: salto(d, n + 4), espera: salto(d, b + 6), ventana: v, aDerecha: salto(d, ex + 0x2c), escribe: salto(d, t + 0x32), quita: v + 0x3c, icono: ic, limpia: salto(d, x), pon: salto(d, v - 0x118), copia: salto(d, v - 0x108), textoI: bi, textoD: bd, sonido: salto(d, b + 0xb4) } };
}
function escribirE(d, m, poner, reservar) {
  const R = m.refs; for (const k of ['dato', 'espera', 'ventana', 'aDerecha', 'escribe', 'quita', 'icono', 'limpia', 'pon', 'copia', 'textoI', 'textoD', 'sonido']) R[k] = PTR + R[k] + 1;
  const txt = s => datos([...codificarTexto3(s), 0xff], poner, reservar);
  // dos ventanas más para esa página, en las casillas 5 y 6 (que ahí no se usan) y en dibujos libres detrás de los suyos: arriba a la derecha, el botón; arriba a la izquierda, el rótulo
  const v = datos([0, 22, 0, 8, 2, 7, ...le32(567).slice(0, 2), 0, 0, 0, 11, 2, 6, ...le32(583).slice(0, 2)], poner, reservar);
  Object.assign(R, { tIV: txt('IV (0 a 31)'), tEV: txt('EV (0 a 255)'), c0: txt('IV'), c1: txt('EV'), c2: txt('DATOS'), ventanas: v - 40, normal: m.tabla, claro: m.tabla + 3, rojo: m.tabla + 6, azul: datos([0, 8, 7], poner, reservar) });
  colocar(E, ['numero', 'columna', 'izquierda', 'derecha', 'tecla'], R, poner, reservar);
  [['izquierda', m.pi], ['tecla', m.pi + 8], ['derecha', m.pd]].forEach(([k, p]) => poner(p, [...VENTANA, ...le32(R[k])]));
  poner(m.b + 6, bl(m.b + 6, m.pi + 8));
}

// ---- Rubí y Zafiro
const RS = {
  // <rs>
  datos: 'f0b5 03af 91b0 8125 0790 0468 0121 6008 0e00 0c40 1921 06df 4800 0419 182c 00d9 193c 5848 405d 052c 09d3 0121 4e1c 641f 491e 0329 03d8 042c 40b4 02bc f6d8 0696 0028 03d0 0128 29d0 1a21 28e0 3921 0022 0a92 514b 079d 2800 00f0 b0f8 0100 4b48 1822 0123 0993 4d4e 00f0 a9f8 0600 ba20 3070 3a21 4a4b 2800 0591 0a9a 00f0 9ef8 0100 701c 3022 474d 099e 3300 00f0 98f8 7e21 3822 444d 3d48 3300 11e0 2721 0022 394b 0798 0591 00f0 89f8 0100 374e 384a 3000 00f0 86f8 1021 0722 3223 354d 3000 00f0 7ef8 601c 0490 0120 0190 c543 069e 7042 0390 6042 0290 0921 e81c 0890 02b4 04bc 0598 05d2 002d 02d0 0a00 083a 00e0 0b22 0992 0a91 4019 c11c 0022 0798 2b4b 00f0 5cf8 0100 214c 2000 294a 00f0 59f8 0498 8642 10b4 40bc 1ad0 0398 4019 c01c 0299 4919 8c1c 0028 04d0 002c 174e 0fd1 0922 00e0 0e22 0bae 3000 1449 1d4b 00f0 3df8 002c 04d1 0bae 0198 3071 0220 b070 0898 0328 01d3 1b21 00e0 1021 099a 0328 01d3 1223 00e0 3223 3000 134c 00f0 2af8 6d1c 0a99 891c 032d 069e aed1 11b0 f0bc 01bc 0047 <pantalla> <dato> <cadena> <cifra> <centra> <dato> <alinea> <dato> <alinea> <pixel> <dato> <cifra> <colorea> <centra> 1847 3047 2847 1047 2047',
  cabecera: '80b5 00af 0d48 c17a 0129 09d1 8121 415c 0a00 0a32 7f23 c254 0029 05d0 c91d 04e0 8121 0022 4254 02e0 0221 7e22 8154 0448 00f0 08f8 80bc 01bc 0047 c046 <pantalla> <cabeceraO> 0047',
  tecla: 'f0b5 03af 83b0 2048 00f0 50f8 0400 0006 35d1 1e48 0088 f121 0140 0129 2fd1 1c4d e87a 0128 2bd1 8120 295c 0129 01d8 491c 00e0 0021 2954 0520 1649 00f0 38f8 1020 0721 0291 1522 0192 0823 134e 00f0 30f8 1120 0921 0c23 0093 019a 104e 00f0 28f8 1b20 1d22 0e4e 0299 009b 00f0 21f8 1035 0c49 2800 00f0 1bf8 0b48 00f0 17f8 2000 03b0 f0bc 02bc 0847 <lados> <teclas> <pantalla> <sonido> <borra> <borra> <borra> <datos> <cabecera> 0047 0847 3047',
  // </rs>
};
// lectura de botones, números de la página de características y función que escribe el rótulo y el botón de arriba
const P_RS = {
  botones: '30b5 0006 040e 0948 c179 8022 101c 0840 0028 54d1 064d e98d 4020 0840',
  numeros: '281c .... .... .... 011c 201c .... .... 201c 1021 0922 3223 .... .... 281c 3c21',
  cabecera: '30b5 1a4a fc25 1570 1220 5070 0220 9070 0332 101c 0d21',
};
function localizarRS(d) {
  const b = unico(d, P_RS.botones); if (b < 0 || u16(d, b + 0x6e) !== 0xd105 || u32(d, b + 0xac) >>> 24 !== 2) return null;
  const lados = salto(d, b + 0x70); if (VENTANA.every((v, k) => d[lados + k] === v)) return { hecho: true };
  const p = unico(d, P_RS.numeros), c = unico(d, P_RS.cabecera); if (p < 0 || c < 0 || p % 4 || u16(d, p + 2) !== 0x213b || u16(d, p + 0xc8) !== 0xbc30 || u16(d, p + 0x8e) !== 0x2139 || u16(d, p + 0xaa) !== 0x213a || u16(d, p + 0xe8) !== 0xb500 || u16(d, b - 0x96) !== 0x2005) return null;
  const color = salto(d, c + 0x16) + 0x44, tabla = u32(d, c + 0x70) - PTR; if (u16(d, color) !== 0xb570 || salto(d, color + 0x1e) !== color - 0x44 || u32(d, c + 0xcc) - PTR !== tabla || u32(d, c + 0x74) !== u32(d, b + 0xac)) return null;
  const usos = []; for (let o = c - 0x4000; o < c; o += 2) if (u16(d, o) >> 11 === 0x1e && u16(d, o + 2) >> 11 === 0x1f && salto(d, o) === c) usos.push(o); if (usos.length < 3) return null;
  return { b, p, c, tabla, usos, refs: { pantalla: u32(d, b + 0xac), cadena: u32(d, p + 0xd0), teclas: u32(d, b + 0x30) + 0x2e, dato: salto(d, p + 4), cifra: salto(d, p + 0xc), centra: salto(d, p + 0x18), alinea: salto(d, p + 0x9c), pixel: salto(d, p + 0xc4), borra: salto(d, p + 0xf2), colorea: color, lados, cabeceraO: c, sonido: salto(d, b - 0x94) } };
}
function escribirRS(d, m, poner, reservar) {
  const R = m.refs; for (const k of ['dato', 'cifra', 'centra', 'alinea', 'pixel', 'borra', 'colorea', 'lados', 'cabeceraO', 'sonido']) R[k] = PTR + R[k] + 1;
  // la lista de rótulos y botones del juego (0 a 7) con cinco más: 8 y 9, los rótulos; 10 a 12, el botón
  const txt = s => datos([...codificarTexto3(s), 0xff], poner, reservar), mas = ['IV (0 a 31)', 'EV (0 a 255)', 'IV', 'EV', 'DATOS'].map(txt);
  const lista = datos([...d.slice(m.tabla, m.tabla + 32), ...mas.flatMap(le32)], poner, reservar); poner(m.c + 0x70, le32(lista)); poner(m.c + 0xcc, le32(lista));
  colocar(RS, ['datos', 'cabecera', 'tecla'], R, poner, reservar);
  const V = { datos: m.p + 8, tecla: m.p + 16, cabecera: m.p + 24 }; for (const k in V) poner(V[k], [...VENTANA, ...le32(R[k])]);
  poner(m.p + 2, [...bl(m.p + 2, V.datos), 0x5f, 0xe0]); // y salta al final de la función
  poner(m.b + 0x70, bl(m.b + 0x70, V.tecla)); for (const o of m.usos) poner(o, bl(o, V.cabecera));
}

const JUEGOS = [[localizarFR, escribirFR], [localizarE, escribirE], [localizarRS, escribirRS]];
export const leerIvEv3 = d => JUEGOS.some(([l]) => { try { return !!l(d)?.hecho; } catch { return false; } });
export function escribirIvEv3(d, poner, reservar) {
  for (const [l, e] of JUEGOS) { const m = l(d); if (!m) continue; if (!m.hecho) e(d, m, poner, reservar); return; }
  NO();
}
