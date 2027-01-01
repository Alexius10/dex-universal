// v2.03: probabilidad de variocolor (regla «variocolor»: 1 de cada N; sin ella, la del juego, 1 de 8192). Código propio en tools/vario.h,
// tools/asm3, asm4 y asm5 (vario.c). Vale para lo que consigue el jugador: salvajes, combates fijos, regalos y Huevos. El Pokémon sale variocolor
// de verdad (con sus números), así que lo sigue siendo en la partida, en otra ROM y al intercambiarlo. Los entrenadores, como en el original.
// 3.ª a 5.ª generación: se cambia el número de personalidad y se respetan naturaleza, sexo, habilidad y letra de Unown.
// 2.ª: el variocolor son unos DV fijos (Defensa, Velocidad y Especial 10; Ataque 2, 3, 6, 7, 10, 11, 14 o 15).
import { buscarTodas } from './buscar.js';
export const VARIOS = [4096, 2048, 1024, 512, 256, 128, 64, 32, 16, 8, 4, 2, 1];
/** Lo que se compara con un número de 0 a 65535. El 8 es la suerte del propio juego, que sigue contando */
export const topeVario = n => (!n ? 0 : n === 1 ? 65536 : n === 4096 ? 8 : Math.round(65536 / n) - 8);
export const deTopeVario = t => (t ? VARIOS.find(n => topeVario(n) === t) ?? null : null);
export const textoVario = n => (n === 1 ? 'todos' : `1 de cada ${n}`);
const u16 = (d, o) => d[o] | (d[o + 1] << 8), u32 = (d, o) => (u16(d, o) | (u16(d, o + 2) << 16)) >>> 0, le32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24];
const patron = s => s.trim().split(/\s+/).flatMap(p => p.match(/../g)).map(x => (x === '..' ? null : parseInt(x, 16)));
const unico = (d, s, hasta = d.length) => { const r = buscarTodas(d, patron(s), 0, hasta); return r.length === 1 ? r[0] : -1; };
/** Dónde queda <nombre> en una plantilla de código */
export const enPlantilla = (s, nombre) => { let n = 0; for (const p of s.trim().split(/\s+/)) { if (p === `<${nombre}>`) return n; n += '{<'.includes(p[0]) ? 4 : 2; } return -1; };
const NO = () => { throw new Error('no se reconoce cómo crea el juego los Pokémon'); };

// ---- 4.ª y 5.ª generación: lo colocan parches4.js y parches5.js
export const COD_VARIO4 = 'f0b5 03af 8bb0 0d00 0400 0020 0990 0860 2668 {partida} {entrenador} f10b 7140 2e4a 4a43 110c 2d4a 8a42 4ed9 2a49 0369 180c 0b40 4340 320c ff20 0002 0790 f830 3040 5040 0893 5840 0828 3ed3 0395 0494 3400 0c40 1002 0096 8019 214d 0b23 0a93 099e 3300 0294 0190 0593 c318 0b40 1900 0898 4140 0693 181b 4019 0d00 7540 1300 ac1a 0a9a 5443 0419 174a 5443 174a 9442 16d9 761c 082e 08b4 04bc eed1 0120 0002 059b 1818 0799 8b42 01b4 08bc 099e 0949 029c 0198 0b4d d7d3 049c 039d 009e 04e0 2804 0699 4618 049c 039d 083d 2e60 2660 0bb0 f0bd c046 ffff 0000 b179 379e <tope> 0035 0c00 295c 8fc2 a370 3d0a';
export const COD_VARIO5 = 'f0b5 03af 82b0 022a 2bd1 c20b 4240 174b 5343 1a0c 164b 9342 23d9 134a 0b0c 1140 5940 144c 0440 030c 5c40 4c40 082c 18d3 0240 0d00 5540 0124 0094 2e00 2640 000d 0190 0620 019c 2040 009c 6b40 2340 1818 4840 e90b 8e42 01d0 e103 4a40 5040 0004 8018 02b0 f0bd c046 ffff 0000 b179 379e <tope> f8ff 0000';
/** Dónde se engancha. vario4: donde el Pokémon nuevo se queda sin dueño. vario5: final de la función que inventa el número, y creación con número al azar */
export const P_VARIO = {
  vario4: '0128 01d0 .... .... 281c 0721 0faa',
  vario5: '0120 0699 0004 221c 0240 0904 8a42 00d0 4440 .... ....', azar5: '0843 08d1 0020 .... .... 0a90 0020 0b90 .... .... 0ae0', huevo5: 'f8b5 061c 3068 0d1c 0c21 0022 0024 .... .... 071c 7068 0c21',
};

// ---- 3.ª generación: en la función que crea un Pokémon, la lectura del n.º del jugador pasa a la rutina propia
const COD3 = 'f0b5 03af 93b0 514b 1c68 6389 a689 3404 e418 1460 0d68 ec0b 6c40 4e4a 6243 140c 4d4a a242 00d8 84e0 5e40 2a0c 4b4b 2c00 1c40 7440 1092 5440 082c 20b4 08bc 7fd3 434a 8c1f 2488 0125 0e94 c92c 0590 0c91 0b96 00d0 2d02 0495 109d 1800 1040 0890 0321 1800 0840 1e0b 3022 3240 1018 9a0c c024 0a94 2240 8018 9e09 0c22 1640 8019 0d90 2802 0093 c018 0023 354e 0993 0391 0292 0190 0693 c318 1800 0840 9909 1140 0818 2b49 0b40 1900 0b9a 5140 1291 8a08 0a9c 2240 8018 0f90 0793 0899 581a 8019 1190 099b 1800 129a 5040 421b 0b24 5443 119a 1219 234c 6243 234c a242 16d8 0e9a c92a 28d1 8207 920e 0f9c 2243 e025 0d9e 741b 00d3 2600 541b 00d3 2200 6c08 372d 10b4 20bc f4d8 b242 109d 14d0 5b1c 082b d8d1 0498 069b 1b18 1048 0830 8342 0c9c 0399 029a 0198 0e4e b4d3 0598 009b 2100 06e0 2b00 04e0 0004 0799 4318 0598 0c99 0b60 0360 13b0 f0bc 01bc 0047 <partida> ffff 0000 b179 379e <tope> f8ff 0000 0035 0c00 295c 8fc2 a370 3d0a';
const COD3RS = 'f0b5 03af 93b0 514c 6389 a689 3404 e418 1460 0d68 ec0b 6c40 4e4a 6243 140c 4e4a a242 00d8 84e0 5e40 2a0c 4c4b 2c00 1c40 7440 1092 5440 082c 20b4 08bc 7fd3 444a 8c1f 2488 0125 0e94 c92c 0590 0c91 0b96 00d0 2d02 0495 109d 1800 1040 0890 0321 1800 0840 1e0b 3022 3240 1018 9a0c c024 0a94 2240 8018 9e09 0c22 1640 8019 0d90 2802 0093 c018 0023 354e 0993 0391 0292 0190 0693 c318 1800 0840 9909 1140 0818 2b49 0b40 1900 0b9a 5140 1291 8a08 0a9c 2240 8018 0f90 0793 0899 581a 8019 1190 099b 1800 129a 5040 421b 0b24 5443 119a 1219 244c 6243 244c a242 16d8 0e9a c92a 28d1 8207 920e 0f9c 2243 e025 0d9e 741b 00d3 2600 541b 00d3 2200 6c08 372d 10b4 20bc f4d8 b242 109d 14d0 5b1c 082b d8d1 0498 069b 1b18 1148 0830 8342 0c9c 0399 029a 0198 0e4e b4d3 0598 009b 2100 06e0 2b00 04e0 0004 0799 4318 0598 0c99 0b60 0360 13b0 f0bc 01bc 0047 c046 <partida> ffff 0000 b179 379e <tope> f8ff 0000 0035 0c00 295c 8fc2 a370 3d0a';
const P3 = '5046 0128 02d1 1398 0690 0ce0 ..48 0268 917a d07a 0002 0143 107b 0004 0143 507b 0006 0143 0691 381c 0121 4a46', P3RS = '5046 0128 02d1 1398 0690 0be0 ..4a 917a d07a 0002 0143 107b 0004 0143 507b 0006 0143 0691 381c 0121 4a46';
const P3YA = '5046 0128 02d1 1398 0690 .... ..4b 381c 05a9 06aa 00f0'; // ya puesta
function sitio3(d) {
  const M = Math.min(d.length, 0x200000), y = unico(d, P3YA, M);
  if (y >= 0) { const o = y + 12, rut = (u32(d, ((o + 4) & ~3) + d[o] * 4) & 0x1fffffe), cod = [COD3, COD3RS].find(c => { const b = patron(c.replace(/<\w+>/g, '........')); return b.every((v, k) => v == null || d[rut + k] === v); }); return cod ? { tope: rut + enPlantilla(cod, 'tope') } : null; }
  for (const [p, cod, largo] of [[P3, COD3, 26], [P3RS, COD3RS, 24]]) { const o = unico(d, p, M); if (o >= 0) return { o: o + 12, cod, largo, partida: u32(d, ((o + 16) & ~3) + d[o + 12] * 4) }; }
  return null;
}
export const leerVario3 = d => { const s = sitio3(d); return s?.tope ? deTopeVario(u32(d, s.tope)) : null; };
export function escribirVario3(d, n, poner, reservar) {
  const s = sitio3(d) ?? NO(), t = topeVario(n);
  if (s.tope) { poner(s.tope, le32(t)); return; }
  const b = s.cod.split(' ').flatMap(p => (p === '<partida>' ? le32(s.partida) : p === '<tope>' ? le32(t) : p.match(/../g).map(x => parseInt(x, 16)))), r = reservar(b.length); if (r % 4) NO();
  poner(r, b);
  // ldr r3,=rutina; movs r0,r7; add r1,sp,#20; add r2,sp,#24; bl salto; b sigue; salto: bx r3
  const a = [0, 0x4b, 0x38, 0x1c, 0x05, 0xa9, 0x06, 0xaa, 0x00, 0xf0, 0x01, 0xf8, 0, 0xe0, 0x18, 0x47], lit = (s.o + a.length + 3) & ~3;
  a[0] = (lit - ((s.o + 4) & ~3)) / 4; a[12] = (s.largo - 12 - 4) / 2;
  while (s.o + a.length < lit) a.push(0xc0, 0x46);
  a.push(...le32(0x08000000 + r + 1)); while (a.length < s.largo) a.push(0xc0, 0x46); if (a.length !== s.largo) NO();
  poner(s.o, a);
}

// ---- 2.ª generación: los cuatro sitios donde se inventan los DV (salvaje, errante, regalo y Huevo)
const _ = null;
const AZAR2 = [0xcd, _, _, 0x47, 0xcd, _, _, 0x4f], HUECO = [0xcd, _, _, 0, 0, 0, 0, 0];
const P2 = {
  salvaje: [[...AZAR2], [0x21, _, _, 0x78, 0x22, 0x71]], regalo: [[...AZAR2], [0x78, 0x12, 0x13, 0x79, 0x12, 0x13]],
};
const LARGO2 = 48;
function sitios2(d) {
  const uno = (...p) => { const r = buscarTodas(d, p.flat()); return r.length === 1 ? r[0] : -1; };
  const r = { ya: false };
  for (const k in P2) { r[k] = uno(...P2[k]); if (r[k] < 0) { r[k] = uno(HUECO, P2[k][1]); r.ya = r[k] >= 0; } }
  r.errante = uno([0x23, 0xcd, _, _, 0x32, 0x4f, 0xcd, _, _, 0x77, 0x47, 0x18]); if (r.errante < 0) r.errante = uno([0x23, 0xcd, _, _, 0x79, 0x32, 0x70, 0, 0, 0, 0, 0x18]);
  const h = uno([0x80, 0x77, _, _, _, 0x11, _, _, 0x01, 0x0b, 0x00, 0xcd, _, _, 0x21, _, _, 0x11]), dv = h < 0 ? [] : buscarTodas(d, [0x21, _, _, 0xcd, _, _, 0x22, 0xea, _, _, 0xcd, _, _, 0x32, 0xea], h - 0xa0, h);
  if (r.salvaje < 0 || r.regalo < 0 || r.errante < 0 || dv.length !== 1 || (r.salvaje >> 14) !== (r.errante >> 14)) return null;
  const u = buscarTodas(d, [0xfa, _, _, 0xfe, 201, 0x20], r.salvaje, r.salvaje + 60)[0]; if (u == null) return null;
  const az = d[dv[0] + 4] | (d[dv[0] + 5] << 8), i = az < 0x4000 ? d.subarray(az, az + 24).findIndex((v, k, a) => v === 0xf0 && a[k + 1] !== 4) : -1; if (i < 0) return null;
  return Object.assign(r, { huevo: h + 2, dv: [d[dv[0] + 1], d[dv[0] + 2]], azar: [az & 255, az >> 8], suma: d[az + i + 1], especie: [d[u + 1], d[u + 2]] });
}
const rutina2 = (d, o) => (o >> 14) * 0x4000 + (d[o + 1] | (d[o + 2] << 8)) - 0x4000;
export function leerVario2(d) {
  const s = sitios2(d); if (!s?.ya) return null;
  const r = rutina2(d, s.regalo); return d[r + 8] === 0xcd && d[r + 11] === 0xfe ? deTopeVario(d[r + 12] * 256 + d[r + 20]) : d[r + 8] === 0xf0 ? 1 : null;
}
export const localizarVario2 = sitios2;
export function escribirVario2(d, s, n, poner, reservar) {
  const t = topeVario(n), A = [0xcd, ...s.azar], si = [0xf0, s.suma, 0xe6, 0x0f, 0xf6, 0x02, 0xcb, 0x37, 0xf6, 0x0a, 0x47, 0x0e, 0xaa]; // DV de Ataque al azar, con el bit 1; los otros, 10
  const normal = [...A, 0x47, ...A, 0x4f];
  // ¿toca? no: sale con los DV normales. Con «todos», Unown se deja escapar a veces: si no están abiertas las letras de los variocolor (I y V), el juego repite el sorteo hasta que sale una que sí
  const tira = unown => (!t ? [0xc9] : t < 65536 ? [...A, 0xfe, t >> 8, 0x38, 7, 0xc0, ...A, 0xfe, t & 255, 0xd0] : unown ? [0xfa, ...s.especie, 0xfe, 201, 0x20, 5, ...A, 0xa7, 0xc8] : []);
  const DV = [...normal, ...tira(false), ...si, 0xc9], SAL = [...normal, ...tira(true), ...si, 0xc9];
  // el Huevo ya trae sus DV (al azar y heredados): si toca, se cambian; y se hace lo que había en el sitio (ld hl,…)
  const fin = s.ya ? d.slice(rutina2(d, s.huevo) + LARGO2 - 4, rutina2(d, s.huevo) + LARGO2 - 1) : d.slice(s.huevo, s.huevo + 3);
  const cuerpo = [...si, 0x21, ...s.dv, 0x78, 0x22, 0x71], HUE = [];
  if (t) { if (t < 65536) HUE.push(...A, 0xfe, t >> 8, 0x38, 9, 0x20, LARGO2 - 4 - 9, ...A, 0xfe, t & 255, 0x30, LARGO2 - 4 - 16); HUE.push(...cuerpo); }
  while (HUE.length < LARGO2 - 4) HUE.push(0); HUE.push(...fin, 0xc9);
  const coloca = (b, sitio) => { if (b.length > LARGO2 - (b === HUE ? 0 : 1)) NO(); const c = [...b, ...new Array(LARGO2 - b.length).fill(0)]; c[LARGO2 - 1] = 0xc9; const // el final no puede ser un cero: se tomaría por hueco libre
      r = s.ya ? rutina2(d, sitio) : reservar(sitio >> 14, LARGO2); poner(r, c); return [0xcd, r & 255, ((r >> 8) & 0x3f) | 0x40]; };
  const w = coloca(SAL, s.salvaje), g = coloca(DV, s.regalo), h = coloca(HUE, s.huevo); if (s.ya) return;
  poner(s.salvaje, [...w, 0, 0, 0, 0, 0]); poner(s.regalo, [...g, 0, 0, 0, 0, 0]); poner(s.huevo, h);
  poner(s.errante + 1, [...w, 0x79, 0x32, 0x70, 0, 0, 0, 0]); // ld a,c; ld [hl-],a; ld [hl],b
}
