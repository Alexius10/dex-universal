// v1.88: mejoras del juego de Negro y Blanco (regla parches_gba, la misma que en 3.ª y 4.ª generación). Sin desensamblado público: cada sitio se
// localizó leyendo el código y siguiendo el juego en el emulador, y aquí se busca por su forma, no por su posición (Negro y Blanco lo comparten).
// - texto: velocidad del texto con la que empieza la partida. - obediencia: el juego deja de mirar las medallas.
// - caramelo: usar el Caramelo Raro no lo gasta (venderlo o darlo, sí). - repelente: el Repelente pasa a objeto clave y se enciende y se apaga;
//   el contador de pasos va de 0 a 255 y el mayor del juego es 250: 255 queda como «encendido» y ya no baja.
// - sinTriples y sinDobles (v1.91; en la v1.90, una sola: individual): los entrenadores cambian en gen5-escritura. sinTriples solo deja una marca para
//   reconocerla al abrir. sinDobles, además, hace que dos entrenadores que te ven a la vez luchen de uno en uno (el segundo te ve al acabar el primero) y que
//   los dos combates con Cheren de compañero sean dos individuales seguidos. La hierba oscura no se toca (la v1.90 sí: se devuelve al original).
// - mo: quien pregunta «¿quién sabe esta MO?» mira además si está en la mochila. - mochila: objetos elegidos para empezar la partida.
import { u16, u32 } from './nds.js';
import { w16 } from './nds-escritura.js';
import { ordenes5, B2W2 } from './guiones5.js';
import { blThumb, aOffset9 } from './codigo-nds.js';
import { COD_VARIO5, P_VARIO, enPlantilla, topeVario, deTopeVario, textoVario } from './variocolor.js'; // v2.03
import { abrirTextos5, cerrarTextos5, codificar5 } from './textos5.js';

export const HECHAS_BW = ['texto', 'obediencia', 'caramelo', 'repelente', 'mo', 'mochila', 'botiquin', 'recordador', 'ivev', 'tickets', 'sinTriples', 'sinDobles'];
export const NOMBRES5 = { texto: 'Texto rápido', obediencia: 'Obediencia total', caramelo: 'Caramelo Raro infinito', repelente: 'Repelente infinito', mo: 'MO sin enseñarlas', botiquin: 'Botiquín', recordador: 'Recordador de movimientos', ivev: 'IV y EV a la vista', tickets: 'Objetos de evento', sinTriples: 'Triples y rotatorios a individuales', sinDobles: 'Dobles a individuales', reto: 'Modo Reto desde el principio', claves: 'Sistema Clave abierto' };
export const OV5 = { mapa: 10, campo: 21, mochila: 70, objetos: 91, combate: 93, datos: 131 }; // partes del código (overlays)
export const OV5B = { mapa: 12, campo: 36, mochila: 142, objetos: 165, combate: 167, datos: 207 }; // las de Negro 2 y Blanco 2
const REPELENTE = 79, CARAMELO = 50, BOTIQUIN = 113, LIBERTAD = 574, RECORDADOR = 114, TEXTOS = { mochila: 3, desc: 53, nombres: 54, varios: 280, datos: 158 }, FINAL = 0xffff;
export const RUTA_OBJETOS5 = 'a/0/2/4';

// patrón: pares hex; «..» vale cualquiera. Detrás, dónde está lo que interesa
const P = {
  texto: ['0021 0422 .... .... 2188 0f20 8143 ..20 0143 2180 2288 3021 ..02 8a43', 14], // opciones al empezar: 1 media, 2 rápida; el mismo número sirve luego de marca (… << 9)
  caramelo: ['08b5 031c 0a20 8001 1858 1b88 4068 0122 .... .... 08bd 0000 08b5 031c 0a20', 0], // pantalla del equipo: quitar uno de la mochila
  gastar: ['f0b5 83b0 061c 0f1c 151c 1c1c .... .... 0290 0028 02d1 03b0 0020 f0bd', 0],
  obediencia: ['082e ..d. 381c 0f21 .... .... 0004 040c 711c 0a20 4843', 2, '082e ..e0 381c 0f21 .... .... 0004 040c 711c 0a20 4843', 2], // 8 medallas: bhs → b
  repelente: ['f8b5 334e 051c a859 0004 000c .... .... 0028 5bd0 2868', 0], // usar un repelente en la mochila
  pasos: ['011c 3131 0978 0029 0cd0 011c 3131 0978 4a1e 011c 3131 0a70 3130 0078 0028 01d1 0120 7047 0020 7047', 0], // un paso con repelente
  quien: ['f8b5 0d1c 041c 281c .... .... .... .... 061c 201c 291c .... .... 0090 201c 291c .... .... 071c 301c .... .... 051c 0098 0621 0024 0180 002d 0edd', 0], // orden «¿quién sabe este movimiento?»
  busca: ['f8b5 82b0 0d1c .... .... 0090 .... .... 0026 0190 0028 2edd 371c 0098 311c .... .... 4c21', 0], // lo mismo, para el agua y las cascadas
  // v1.89: límite de nivel
  guardado: ['08b5 0648 0068 0028 04d1 0548 0021 021c .... .... 0148 0068', 0, '08b5 0648 0068 0028 04d1 0548 054a 0021 .... .... 0148 0068 08bd c046 .... .... .... .... .... .... f8b5 051c 2869 0121', 0], marcas: ['014b 2d21 1847 c046', 0], medallas: ['014b 3421 1847 c046', 0], expNivel: ['10b5 141c 1722 .... .... 211c .... .... 10bd', 0],
  nvCombate: ['090e .... .... 0f21 041c .... .... 6428 ..da 0798', 10], // reparto de experiencia, uno a uno: su nivel
  acaba: ['0121 0125 .... .... 0128 02d1 0020 2080 00e0 2580', 4], empieza: ['051c 301c 391c .... .... 061c 201c .... .... 0390', 14], // orden «¿ha ganado?» y orden de combate
  nvPuede: ['301c 9e21 0022 .... .... 6428 05d2', 6], nvUsa: ['281c 9e21 0022 .... .... 1690 201c 1c21', 6], // Caramelo Raro: ¿se puede? y usarlo
  guarVer: ['011c 0198 .... .... 0099 021c 3804 0904', 4], guarSacar: ['391c .... .... 021c 9542 00d2 2a1c', 2], // Guardería: lo que dice la señora y lo que gana
  tipo: ['08b5 0221 .... .... 0128 01d1 0120 08bd 0020 08bd 08b5 0221 .... .... 0006 000e 08bd', 4], vivos: ['f8b5 051c 0026 .... .... 071c 0024 002f 0fdd 281c 211c .... .... 281c 211c .... .... .... .... 0028 00d0 761c 641c', 0], // ¿qué clase de combate pide? y cuántos pueden luchar
  dosSalvajes: ['a868 a962 0128 0cd1 381c .... .... 0228 07d. .... .... 2828 03d2', 16, 'a868 a962 0128 0cd1 381c .... .... 0228 07e0 .... .... 2828 03d2', 16], // hierba oscura con 2 Pokémon o más: 40 de cada 100 veces salen dos
  dosVen: ['002e 21d1 0228 07d3 00ae 0699', 6, '002e 21d1 0228 07e0 00ae 0699', 6], // te ve un entrenador de combate individual: ¿te ve otro?
  parejaDe: ['0a99 0698 0904 090c .... .... 089b 00ae', 8, '0a99 0698 0904 090c .... .... 089b 00af', 8], frase: ['031c 0799 049a 301c .... .... 281c', 8, '031c 0699 049a 201c .... .... 281c', 8], // te ve uno de una pareja: ¿dónde está el otro? y «la frase k del entrenador t»
  // v1.92: Botiquín y Recordador
  usos: ['30b4 0a4b 0025 e900 5a5a 5c18 9042 06d3 6188 5118 8842 02da 281c 30bc 7047 6d1c ..2d f0d3', 0], // mochila: qué hace cada objeto que se usa en el mapa
  miel: ['38b5 051c e868 0421 .... .... 0028 0cd0 1448 0f21 2950 281c 0021 .... .... 281c 0121', 0], alMapa: ['08b5 031c 101c 024a db00 d258 9047 08bd', 0], // la Miel; y lo que hace el mapa al cerrarse la mochila
  lanzar: ['38b5 0d1c 141c 0021 0091 191c 2a1c 231c .... .... 38bd', 0], // lanzar un guion
  ivPagina: ['f0b5 8db0 051c 0c1c .... .... 7021 0022 0390 .... .... 071c 0126 f120', 0], ivTecla: ['10b5 041c 606c 0128 0ed1 201c 8430 0068 .... .... 0128 07d1 201c .... .... 0028 02d1 201c', 26], // página «Características» de los datos del Pokémon, y sus botones
  bolsa: ['1921 0901 4058 7047 6521 8900 4058 7047', 0], // «dame la mochila» y «dame el equipo»
};
const PASOS = '3130 0178 491e fe29 04d2 0170 0029 01d1 0120 7047 0020 7047'; // ni sin repelente (0) ni encendido (255) cuentan pasos

// ---- Lo que cambia de un juego a otro
// textos: archivos de texto del sistema; guion y banco: el guion donde van el Botiquín y el Recordador, y sus frases (muestra: una de ellas, por su formato);
// recuerda, elige y pantalla: órdenes «¿tiene algo que recordar?», «elige un Pokémon» y la pantalla de recordar; usos: cuántos objetos se usan en el mapa; mochila: lo que ocupa en la partida; nueva: parte del código que prepara la partida nueva; icono0: por dónde empieza la tabla de iconos;
// repel: dónde está cada pieza de la función del Repelente; iv: dónde están las de la página «Características»; compañero: combates con compañero en los guiones
export const BW = { ov: OV5, textos: TEXTOS, guion: 859, banco: 347, muestra: 0x1d, recuerda: 0x1e8, elige: [], pantalla: 0x1e9, usos: 8, mochila: 0x9c0, icono0: 1001, P: {}, cod: () => COD, pasos: PASOS, companero: 6,
  repel: { son: [0x56, 0x9c], parte: 0x16, errantes: 0x1a, puede: 0x20, cargar: 0x58, jugador: 0x66, montar: 0x84, ventana: 0x8c, sonido: 0x94, sigue: 0xc4, estado: 0xc8 }, iv: { ultimo: 0x28e, dibujo: 0x3f0, limpia: 0x3f6 }, estadoMiel: (d, f, ram) => destino(d, f + 26, ram) };
// v1.99: Negro 2 y Blanco 2
export const B2 = { ov: OV5B, textos: { mochila: 6, desc: 63, nombres: 64, varios: 482, datos: 179 }, guion: 1235, banco: 511, muestra: 0x1d, recuerda: 0x1d5, elige: [0], pantalla: 0x1d6, usos: 11, mochila: 0x9ec, icono0: 1021, nueva: 279, cod: () => COD_B2, pasos: PASOS.replace('3130', '2d30'), companero: 28, ordenes: B2W2,
  repel: { son: [0x64, 0xb4], parte: 0x18, errantes: 0x1c, puede: 0x22, cargar: 0x66, jugador: 0x74, montar: 0x92, ventana: 0x9a, sonido: 0xa2, sigue: 0xd4, estado: 0xd8 }, iv: { ultimo: 0x290, dibujo: 0x3f8, limpia: 0x3fe }, estadoMiel: (d, f, ram) => destino(d, destino(d, f + 8, 0) + 38, ram),
  P: {
    caramelo: ['08b5 031c a320 8000 1858 1b88 4068 0122 .... .... 08bd 0000 08b5 031c a320', 0], gastar: ['70b5 82b0 051c 0e1c 141c .... .... 0190 0028 02d1 02b0 0020 70bd', 0],
    repelente: ['f8b5 8a24 051c 2401 2859 0004 000c .... .... 0028 62d0 2868', 0], pasos: ['011c 2d31 0978 0029 0cd0 011c 2d31 0978 4a1e 011c 2d31 0a70 2d30 0078 0028 01d1 0120 7047 0020 7047', 0],
    nvCombate: ['090e .... .... 0f21 041c .... .... 6428 ..da 3079', 10], miel: ['08b5 0421 0f22 0123 .... .... 08bd', 0], ivPagina: ['f0b5 8fb0 051c 0c1c .... .... 7021 0022 0390 .... .... 071c 0126 f120', 0],
    dosVen: ['012c 1cd3 381c .... .... 0028 17d0 00af', 0, '4ee0 1cd3 381c .... .... 0028 17d0 00af', 0], // aquí decide también si lucha contigo quien te acompaña
    reto: ['816a 406b 0b1c .... 0022 4340 9000 0858 8342 01d1 101c 7047 521c 032a f6db ..20 7047', 30], // «¿qué dificultad hay?»: la que vale si nunca se ha elegido (1 normal, 2 Reto)
    claves: ['8a00 8118 4969 406b 4140 .... 8058 8142 01d1 0120 7047 ..20 7047', 22], // «¿está desbloqueada esta clave?»: la respuesta si no
  } };

const hex = s => s.trim().split(/\s+/).flatMap(p => p.match(/../g));
const bytes = s => hex(s).map(x => parseInt(x, 16));
const encaja = (b, x) => x === '..' || (x[0] === '.' ? (b & 15) === parseInt(x[1], 16) : x[1] === '.' ? b >> 4 === parseInt(x[0], 16) : b === parseInt(x, 16));
function unico(d, s) {
  const p = hex(s); let r = -1;
  for (let i = 0; i + p.length <= d.length; i += 2) { let k = 0; while (k < p.length && encaja(d[i + k], p[k])) k++; if (k === p.length) { if (r >= 0) return -1; r = i; } }
  return r;
}
export const sitio5 = (d, k, J = BW) => { const p = J.P[k] ?? P[k]; for (let j = 0; j < p.length; j += 2) { const i = unico(d, p[j]); if (i >= 0) return i + p[j + 1]; } return -1; };
const destino = (d, o, ram) => {
  const a = u16(d, o), b = u16(d, o + 2), arm = b >> 11 === 0x1d;
  if (a >> 11 !== 0x1e || (b >> 11 !== 0x1f && !arm)) throw new Error('el código no es el esperado');
  let v = ((a & 0x7ff) << 12) | ((b & 0x7ff) << 1); if (v & 0x400000) v -= 0x800000;
  return arm ? ((ram + o + 4 + v) & ~3) >>> 0 : ram + o + 4 + v;
};
/** Destino de un salto para las plantillas: con «arm» si allí hay código ARM */
const salta = (d, o, ram) => (u16(d, o + 2) >> 11 === 0x1d ? { arm: destino(d, o, ram) } : destino(d, o, ram));
const propio = dir => dir >= 0x1ff8000 && dir < 0x2000000; // código añadido por Fragua (ITCM)
const le32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24];
/** Sitios de un overlay que llaman a «quitar uno de la mochila», menos el de dar un objeto a un Pokémon, que acaba justo después */
const llamadas = (d, o) => { const l = []; for (let i = 0; i + 6 <= d.length; i += 2) if (u16(d, i) >> 11 === 0x1e && u16(d, i + 2) >> 11 === 0x1f && destino(d, i, 0) === o && u16(d, i + 4) !== 0xbd70) l.push(i); return l; };
const busca = (d, k, J) => { const o = sitio5(d, k, J); if (o < 0) throw new Error('no se reconoce esa parte del juego'); return o; };

/** Plantilla de código: pares hex; {x} es un salto a refs.x (o a refs.x.arm, si allí hay código ARM) y <x> su valor. Devuelve dir → bytes */
const montar = (s, refs) => dir => {
  const b = [];
  for (const p of s.trim().split(/\s+/)) {
    const r = refs[p.slice(1, -1)];
    if ('{<'.includes(p[0]) && r == null) throw new Error(`falta ${p}`);
    if (p[0] === '{') b.push(...(r.arm ? blThumb(dir + b.length, r.arm, true) : blThumb(dir + b.length, r))); else if (p[0] === '<') b.push(...le32(r)); else b.push(...bytes(p));
  }
  return b;
};
// compilado de tools/asm5/mejoras.c (python3 tools/asm5/meter.py)
const COD = {
  caramelo: '80b5 00af 3229 01d0 {quitar} 80bd', // C
  repelente: 'f0b5 03af 81b0 0400 1c48 205a 4f28 0cd1 194e 2068 {parte} {errantes} 3121 425c 0025 ff2a 05d1 2b00 04e0 2000 {usarRepel} 1fe0 eb43 a619 4354 1149 ff2a 00d1 491c b268 3068 {cargar} a268 7068 2900 {jugador} 7068 b268 f168 {montar} 0121 2000 {ventana} 0748 {sonido} 0749 2000 {estado} 01b0 f0bd c046 1c05 0000 4c08 0000 <encendido> cd07 0000 <sigue>', // C
  vencidoC: 'd0b5 02af 0029 12d0 0c00 2d21 {bloque} 0849 6118 c908 4018 9f21 8900 415c 0720 2040 0422 4240 d140 0120 0840 d0bd 0020 d0bd c046 8c05 0000', // C
  topeActual: 'f0b5 03af 87b0 {guardado} 0400 3421 {bloque} 0079 274a 0023 0028 03d0 411e 0840 5b1c f9e7 1078 0190 5078 0290 0028 3ed0 0093 0594 901d 0690 0021 c800 1318 1879 de88 0128 0393 0fd0 0028 13d1 0491 0025 2c00 059e 0698 415b 3000 {vencido} 0443 ad1c 062d f6d1 14e0 0098 b042 0491 0fd2 0024 0ee0 1d89 002d 0fd0 0491 0124 0598 3100 {vencido} 0440 761c 6d1e f7d1 00e0 0124 002c 074a 0499 02d0 0398 4079 0190 0698 0830 0690 491c 0298 8142 c5d1 0198 07b0 f0bd <tabla>', // C
  empieza: '80b5 00af 0249 0860 {cual} 80bd c046 <ultimo>', // C
  acaba: 'f0b5 03af 85b0 {perdio} 0090 0028 42d1 2248 0268 002a 3ed0 214c 6578 002d 3ad0 0720 1040 0421 4140 0120 8840 0490 1d48 1018 c008 0390 0a34 2d20 0290 9f20 8000 0190 a01f 0078 0028 09d0 0228 20d1 201f 0088 101a a11e 0988 8842 0bd3 18e0 201f 0088 8242 06d0 a01e 0088 8242 02d0 2088 8242 0dd1 1600 {guardado} 0299 {bloque} 3200 0399 4018 019e 815d 049b 1943 8155 0834 6d1e d5d1 0098 05b0 f0bd <ultimo> <tabla> 8c05 0000', // C
  datoTope: 'd0b5 02af {dato} 0400 {tope} 8442 00d3 6424 2000 d0bd', // C
  reparteC: 'f0b5 03af 81b0 1500 0600 {nivelMon} 0400 {tope} 8442 0fd2 0200 6328 0dd8 ff20 4230 315c b089 {expNivel} b168 401a 2968 8142 02d9 2860 00e0 6424 2000 01b0 f0bd', // C
  reparte: '079a 08b5 {reparteC} 08bd', // C
  guardeC: 'f0b5 03af 85b0 0492 0500 {sumar} 0600 {tope} 6328 1cd8 0400 0396 0521 0026 0295 049d 2800 3200 {dato} 0190 6f21 2800 029d 3200 {dato} 0100 0198 2200 {expNivel} a842 00d8 2800 039e 8642 00d3 0600 3000 05b0 f0bd', // C
  guarde4: '221c 08b5 {guardeC} 08bd', // C
  guarde6: '321c 08b5 {guardeC} 08bd', // C
  tipoCombate: 'b0b5 02af {tipoDe} 0400 0028 0ed0 012c 01d0 0325 00e0 0225 {guardado} 1a21 {bloque} {vivos} a842 00d2 0024 2000 b0bd', // C
  pareja: '00b5 {pareja0} 0028 00d0 00bd 02bc 2a31 0847', // C
  frase: 'f0b5 03af 81b0 1500 0c00 0600 0093 {frase0} 002c 03d0 022c 03d1 0521 0de0 0321 0be0 0421 2200 8a43 032a 01d1 0021 04e0 0221 052c 01d0 092c 07d1 6a88 002a 04d1 3000 2a00 009b {frase0} 01b0 f0bd', // C
  numeroIV: 'f0b5 03af 87b0 1400 0600 826d b868 012a 32d1 0691 1e49 0d68 002d 2cd0 762b 34d0 772b 01d1 0023 08e0 792b 01d8 773b 04e0 7c2b 01d0 763b 00e0 0323 012d 0594 01d0 0d20 00e0 4620 1818 0490 3000 {bichoDe} 0024 0499 2200 {datoEquipo} 0200 0120 0090 0190 0323 0598 2100 0400 {ponNum} 0948 4019 431e 6920 0699 3d69 fa68 0090 0192 0295 3000 2200 {numero0} 07b0 f0bd c046 <modo> <textoIV>', // C
  barraIV: 'b0b5 02af 82b0 846d 012c 03d1 054c 2468 002c 05d1 fc68 bd68 0095 0194 {letras0} 02b0 b0bd <modo>', // C
  abreIV: '80b5 00af 024a 0023 1360 {abre0} 80bd <modo>', // C
  teclaIV: 'f0b5 03af 81b0 0400 {tecla0} a16d 0129 07d1 0028 08d1 {teclas} 4007 06d4 0020 02e0 1749 0022 0a60 01b0 f0bd 1448 0168 491c 0229 00d9 0021 0160 9020 2558 5c26 0020 0090 602e 05d0 a859 {dibujoDe} 0099 {limpia} 361d 7c2e f4d1 2000 2900 {pintaIV} 5c24 602c 02d0 2859 {copia} 241d 7c2c f7d1 0348 {sonido} 0120 d4e7 c046 <modo> 6506 0000', // C
  usarPropio: '80b5 00af 0649 4218 1289 703a 054b 1a60 0f22 4250 0021 {estado} 0120 80bd c046 4408 0000 <usado>', // C
  alMapa: 'd0b5 02af 084b 1a68 0024 1c60 002a 08d0 0648 1418 0022 0123 0800 2100 {lanzar} d0bd {miel} d0bd <usado> d508 0000', // C
  quien: 'f0b5 03af 87b0 0691 0190 {equipo} 0590 {cuantos} 0621 0390 0028 0091 02b4 10bc 26d0 0624 0025 4c20 0490 0598 2900 {pokemon} 0600 0022 0499 {dato} 0028 13d1 0294 3624 0022 3000 2100 {dato} 0699 8842 32d0 641c 3a2c f4d1 0299 0629 20b4 01bc 00d0 0800 0400 6d1c 0398 8542 dcd1 0294 0024 124d 6920 8000 0590 6d20 0490 6000 285a 0699 8842 11d1 0598 2618 0198 {bolsa} 0b49 4018 0499 0288 9642 02d1 4288 002a 08d1 491e 001d 0029 f5d1 641c 062c e5d1 009d 00e0 029d 2800 07b0 f0bd <mos> 2406 0000', // C
};
// v1.99: lo que cambia en Negro 2 y Blanco 2
const COD_B2 = { ...COD, // C2
  repelente: 'f0b5 03af 81b0 0400 4520 4001 205a 4f28 0dd1 2920 4601 2068 {parte} {errantes} 2d21 425c 0025 ff2a 05d1 2b00 04e0 2000 {usarRepel} 1fe0 eb43 a619 4354 0f49 ff2a 00d1 491c b268 3068 {cargar} a268 7068 2900 {jugador} 7068 b268 f168 {montar} 0121 2000 {ventana} 0548 {sonido} 0549 2000 {estado} 01b0 f0bd c046 <encendido> cc07 0000 <sigue>',
  vencidoC: 'd0b5 02af 0029 10d0 0c00 2d21 {bloque} 5f21 0901 6118 c908 4018 0549 415c 0720 2040 c140 0120 0840 d0bd 0020 d0bd c046 5e03 0000',
  topeActual: 'f0b5 03af 8bb0 {guardado} 0600 3421 {bloque} 0079 2f4a 0023 0028 03d0 411e 0840 5b1c f9e7 1078 0190 5078 0390 0028 4ed0 901d 0990 0021 0293 c800 1418 2079 e588 0128 0fd0 0028 13d1 0494 0591 0024 2500 0998 015b 3000 {vencido} 0543 a41c 062c f6d1 25e0 ab42 0591 0494 20d2 0025 1fe0 2089 0028 22d0 0591 0494 0a34 0794 0695 0125 0024 0890 0698 0119 3000 {vencido} 0a90 0798 0088 2118 3000 {vencido} 0a99 0843 0540 0898 641c a042 ecd1 00e0 0125 002d 084a 029b 0599 049c 01d0 6079 0190 0998 0830 0990 491c 0398 8142 b4d1 0198 0bb0 f0bd <tabla>',
  acaba: 'f0b5 03af 85b0 {perdio} 0190 0028 40d1 2148 0668 002e 3cd0 204c 6578 002d 38d0 0720 3040 0121 8140 0491 5f20 0001 3018 c008 0390 0a34 2d20 0290 a01f 0078 0028 0dd0 0228 22d1 201f 0088 311a a01e 0088 8142 0fd3 2188 711a 8142 0bd3 16e0 201f 0088 8642 06d0 a01e 0088 8642 02d0 2088 8642 0bd1 {guardado} 0299 {bloque} 0399 4018 074b c15c 049a 1143 c154 0834 6d1e d3d1 0198 05b0 f0bd <ultimo> <tabla> 5e03 0000',
  reparte: '321c 08b5 {reparteC} 08bd',
  usarPropio: '80b5 00af 0649 4218 1289 703a 054b 1a60 0f22 4250 0021 {estado} 0120 80bd c046 9808 0000 <usado>',
}; // fin C2
const MOS = [15, 19, 57, 70, 127, 291]; // Corte, Vuelo, Surf, Fuerza, Cascada y Buceo: MO01 a MO06 (objetos 420 a 425)

// ---- Mochila al empezar. El juego prepara cada parte de la partida con una tabla (código, tamaño, función que la vacía): la de la mochila (0x19) se
// cambia por una propia que la vacía igual y después deja puestos los objetos de una lista. No toca partidas ya guardadas.
const SITIOS = { 0: [0, 310], 1: [0x7d8, 48], 2: [0x624, 109], 3: [0x898, 64], 4: [0x4d8, 83] }; // bolsillo → dónde empieza y cuántos caben
const CODIGO = [0x10, 0xb5, 0x04, 0x1c, 0, 0, 0, 0, 0x05, 0xa1, 0x4a, 0x88, 0x00, 0x2a, 0x06, 0xd0, 0x08, 0x88, 0x00, 0x19, 0x02, 0x80, 0x8a, 0x88, 0x42, 0x80, 0x89, 0x1d, 0xf5, 0xe7, 0x10, 0xbd]; // el mismo de mochila4.js
function filaMochila(a, B, J) {
  let r = -1;
  for (let i = 0; i + 36 <= a.length; i += 4) {
    if (u32(a, i) !== 0x19 || u32(a, i + 12) !== 0x1a || u32(a, i + 24) !== 0x1b) continue;
    const p = u32(a, i + 4) - 1 - B; // «cuánto ocupa»: ldr r0,[pc]; bx lr
    if (!(p >= 0 && p + 4 <= a.length) || p & 1) continue;
    const t = a[p + 1] === 0x48 ? u32(a, ((p + 4) & ~3) + a[p] * 4) : a[p + 1] === 0x20 && u16(a, p + 2) >> 11 === 0 ? a[p] << ((u16(a, p + 2) >> 6) & 31) : 0;
    if (t !== J.mochila) continue;
    if (r >= 0) return -1; r = i + 8;
  }
  return r;
}
function mochilaActual(a, B, J) {
  const p = filaMochila(a, B, J); if (p < 0) throw new Error('no se reconoce la mochila de la partida');
  const f = u32(a, p); if (!propio(f)) return { p, original: f - 1, lista: [] };
  const o = aOffset9(a, f - 1, B); if (o == null || CODIGO.some((x, k) => (k < 4 || k > 7) && a[o + k] !== x)) throw new Error('la mochila al empezar la cambia otra herramienta');
  const lista = [];
  for (let q = o + 32; u16(a, q + 2); q += 6) lista.push([+Object.entries(SITIOS).find(([, [ini, n]]) => u16(a, q) >= ini && u16(a, q) < ini + n * 4)[0], u16(a, q + 2), u16(a, q + 4)]);
  return { p, original: destino(a, o + 4, f - 1 - o), lista };
}
/** lista completa: [[bolsillo, índice, cantidad]]. false si ya era esa */
function darAlEmpezar5(C, nuevos, J) {
  const { p, original, lista } = mochilaActual(C.arm9(), C.base9, J), l = [], dentro = {}, t = [];
  for (const x of nuevos) { const y = l.find(z => z[1] === x[1]); if (y) y[2] = Math.max(y[2], x[2]); else l.push(x.slice()); }
  const clave = z => JSON.stringify(z.map(x => x.slice(1)).sort((a, b) => a[0] - b[0]));
  if (clave(l) === clave(lista)) return false;
  for (const [b, ix, n] of l) {
    const [ini, caben] = SITIOS[b] ?? [0, 0], k = dentro[b] = (dentro[b] ?? -1) + 1;
    if (k >= caben) throw new Error('no caben más objetos en ese bolsillo');
    const d = ini + k * 4; t.push(d & 255, d >> 8, ix & 255, ix >> 8, n & 255, n >> 8);
  }
  const dir = C.reservar(d => { const c = CODIGO.slice(); c.splice(4, 4, ...blThumb(d + 4, original)); return [...c, ...t, 0, 0, 0, 0]; });
  const antes = u32(C.arm9(), p) - 1;
  if (J.nueva != null) { // Negro 2 y Blanco 2 vacían la mochila otra vez al empezar, justo antes de dar los primeros objetos clave
    const v = C.overlay(J.nueva), l = []; for (let i = 0; i + 4 <= v.d.length; i += 2) if (u16(v.d, i) >> 11 === 0x1e && u16(v.d, i + 2) >> 11 === 0x1f && [original, antes].includes(destino(v.d, i, v.ram))) l.push(i);
    if (l.length !== 1) throw new Error('no se reconoce el principio de la partida');
    C.poner(J.nueva, v.ram + l[0], blThumb(v.ram + l[0], dir));
  }
  C.poner(null, C.base9 + p, le32(dir + 1)); return true;
}

// ---- Límite de nivel (v1.89). Delante de la tabla va una marca, para encontrarla al releer
const MARCA_NV = [0x46, 0x52, 0x4e, 0x56];
function tablaNivel5(a) {
  let r = -1; for (let i = 0; i + 8 <= a.length; i += 4) if (MARCA_NV.every((b, k) => a[i + k] === b)) { if (r >= 0) return null; r = i + 4; }
  return r < 0 ? null : { q: r, n: a[r + 1] };
}
/** hitos: hitosParaRom(...). true si ha cambiado algo */
export function escribirNivel5(C, hitos, final, J = BW) {
  const COD = J.cod(), a = C.arm9(), B = C.base9, t = [hitos[0].tope, hitos.length, 0, 0], ya = tablaNivel5(a);
  hitos.forEach((h, k) => { t.push(h.tipo, hitos[k + 1]?.tope ?? final); for (const v of h.tipo === 1 ? [h.numero, 0, 0] : [0, 1, 2].map(j => h.indices[j] ?? 0)) t.push(v & 255, v >> 8); });
  if (ya) {
    if (ya.n !== hitos.length) throw new Error('la ROM lleva otra lista de combates');
    if (t.every((v, k) => a[ya.q + k] === v)) return false;
    a.set(t, ya.q); C.poner(null, B, [a[0]]); return true; // poner: deja apuntado que el código ha cambiado
  }
  const O = k => ({ ...C.overlay(J.ov[k]), id: J.ov[k] }), com = O('combate'), mapa = O('mapa'), campo = O('campo'), obj = O('objetos'), S = {};
  for (const [k, v] of [['nvCombate', com], ['acaba', mapa], ['empieza', campo], ['nvPuede', obj], ['nvUsa', obj], ['guarVer', campo], ['guarSacar', campo]]) { const o = busca(v.d, k, J); S[k] = { v, dir: v.ram + o, a: destino(v.d, o, v.ram) }; }
  const g = B + busca(a, 'guardado', J), ew = busca(a, 'marcas', J), md = busca(a, 'medallas', J), bloque = u32(a, ew + 8) - 1, exp = B + busca(a, 'expNivel', J);
  if (u32(a, md + 8) - 1 !== bloque || S.nvPuede.a !== S.nvUsa.a || S.guarVer.a !== S.guarSacar.a || Object.values(S).some(x => propio(x.a))) throw new Error('no se reconoce esa parte del juego');
  const tabla = C.reservar([...MARCA_NV, ...t]) + 4, ultimo = C.reservar([0, 0, 0, 0]);
  const refs = { tabla, ultimo, guardado: g, bloque, expNivel: exp, nivelMon: S.nvCombate.a, perdio: S.acaba.a, cual: S.empieza.a, sumar: S.guarVer.a, dato: S.nvPuede.a };
  refs.vencido = C.reservar(montar(COD.vencidoC, refs)); refs.tope = C.reservar(montar(COD.topeActual, refs)); refs.reparteC = C.reservar(montar(COD.reparteC, refs)); refs.guardeC = C.reservar(montar(COD.guardeC, refs));
  for (const [k, c] of [['nvCombate', 'reparte'], ['acaba', 'acaba'], ['empieza', 'empieza'], ['nvPuede', 'datoTope'], ['guarVer', 'guarde4'], ['guarSacar', 'guarde6']]) S[k].f = C.reservar(montar(COD[c], refs));
  S.nvUsa.f = S.nvPuede.f;
  for (const x of Object.values(S)) C.poner(x.v.id, x.dir, blThumb(x.dir, x.f));
  return true;
}

const MARCA_TR = [0x46, 0x52, 0x33, 0x49];
const hayMarca = a => { for (let i = 0; i + 4 <= a.length; i += 4) if (MARCA_TR.every((b, k) => a[i + k] === b)) return true; return false; };
const hierbaV190 = c => { const o = sitio5(c, 'dosSalvajes'); return o >= 0 && c[o + 1] === 0xe0; };
/** v1.91: en una ROM de la v1.90, la hierba oscura vuelve a sacar dos salvajes. true si la ha cambiado */
export function hierbaOscura5(C) {
  const c = C.overlay(OV5.campo); if (!hierbaV190(c.d)) return false;
  C.poner(OV5.campo, c.ram + sitio5(c.d, 'dosSalvajes') + 1, [0xdb]); if (!hayMarca(C.arm9())) C.reservar(MARCA_TR); return true;
}

const ICONOS_INI = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** Tabla de iconos de los objetos (dibujo y colores, 4 bytes por objeto), por su principio: Bola Máster, Ultra… */
function tablaIconos5(a, J) {
  let r = -1; for (let i = 0; i + 2556 <= a.length; i += 4) if (u16(a, i) === J.icono0 && u16(a, i + 2) === J.icono0 + 1 && ICONOS_INI.every((v, k) => u16(a, i + 4 + k * 2) === v)) { if (r >= 0) throw new Error('no se reconocen los iconos de los objetos'); r = i; }
  if (r < 0) throw new Error('no se reconocen los iconos de los objetos'); return r;
}
// ---- Botiquín y Recordador (v1.92): dos objetos clave nuevos (113 y 114, que el juego no usa) que lanzan dos guiones propios (2262 y 2263), añadidos al
// archivo del tutor que recuerda movimientos (859) con sus mismas órdenes: curar es la 0x104 y la pantalla de recordar, la 0x1E9. Detrás va una marca con lo que llevan
const MARCA_BR = [0x46, 0x52, 0x42, 0x52];
export function leerMarca5(d) {
  for (let i = (d?.length ?? 0) - 12; i >= 0; i--) if (MARCA_BR.every((b, k) => d[i + k] === b)) return { que: d[i + 4], tipo: d[i + 5], valor: u32(d, i + 8) };
  return null;
}
function guionPropio5(d, que, coste, T, J) {
  const SI_NO = 0x8027, HAY = 0x8028, QUIEN = 0x802a, b = [], marcas = {}, saltos = [], h = (...v) => { for (const x of v) b.push(x & 255, (x >> 8) & 255); };
  const en = n => { marcas[n] = b.length; }, salto = n => { saltos.push([b.length, n]); b.push(0, 0, 0, 0); };
  const si = (va, val, n) => { h(0x19, va, val, 0x1f); b.push(1); salto(n); }; // si es igual, salta
  const decir = t => h(0x34, t, 2, 0x32, 0x36), fin = () => h(0x30, 0x2f, 2);
  en('cura'); h(0x2e, 0xb3, 3, 0, 16, 2, 0xb4, 0x104, 0xa9, 0x514, 0xaa, 0xb3, 3, 16, 0, 2, 0xb4); decir(T.curado); fin();
  en('rec'); h(0x2e, 0x103, SI_NO, 0); si(SI_NO, 0, 'nada'); // sin equipo, la pantalla de elegir Pokémon se queda bloqueada
  if (coste.tipo === 'dinero') { h(0x28, HAY, coste.cantidad, 0xfb, SI_NO, HAY); si(SI_NO, 0, 'pobre'); }
  if (coste.tipo === 'objeto') { h(0xb8, coste.ix, 1, SI_NO); si(SI_NO, 0, 'pobre'); }
  h(0x107, ...J.elige, SI_NO, QUIEN, 0); si(SI_NO, 0, 'nada');
  h(0x102, SI_NO, QUIEN); si(SI_NO, 1, 'huevo'); h(J.recuerda, SI_NO, QUIEN); si(SI_NO, 0, 'ninguno');
  h(J.pantalla, SI_NO, QUIEN); si(SI_NO, 1, 'nada');
  if (coste.tipo === 'dinero') h(0xfa, HAY);
  if (coste.tipo === 'objeto') h(0xb6, coste.ix, 1, SI_NO);
  en('nada'); fin();
  for (const n of ['pobre', 'huevo', 'ninguno']) if (T[n] != null) { en(n); decir(T[n]); fin(); }
  for (const [o, n] of saltos) b.splice(o, 4, ...le32((marcas[n] - o - 4) >>> 0));
  // la lista de guiones del archivo: distancias desde detrás de cada una; acaba en 0xFD13
  let n = 0; while (u16(d, n * 4) !== 0xfd13) if (++n > 8) throw new Error('no se reconocen los guiones del juego');
  const ya = !!leerMarca5(d); if (n !== (ya ? 4 : 2)) throw new Error('no se reconocen los guiones del juego');
  const mas = ya ? 0 : 8, l = [...d.subarray(0, 8)]; if (!ya) for (const k of [0, 4]) l.splice(k, 4, ...le32(u32(d, k) + mas));
  const g = [...l, 0, 0, 0, 0, 0, 0, 0, 0, ...d.subarray(ya ? 16 : 8)]; while (g.length & 3) g.push(0);
  for (const [k, x] of [[8, 'cura'], [12, 'rec']]) g.splice(k, 4, ...le32(g.length + marcas[x] - k - 4));
  g.push(...b); while (g.length & 3) g.push(0);
  return Uint8Array.from([...g, ...MARCA_BR, que, coste.tipo === 'dinero' ? 1 : coste.tipo === 'objeto' ? 2 : 0, 0, 0, ...le32(coste.tipo === 'dinero' ? coste.cantidad : coste.tipo === 'objeto' ? coste.ix : 0)]);
}

// ---- Objetos de evento (v1.93): cambios en su sitio, del mismo tamaño, en los guiones [guion, dónde, lo que hay, lo que se pone]. 1E: salta; 28: guarda un valor
const hex5 = s => s.split(' ').map(x => parseInt(x, 16)), igual5 = (d, o, s) => !!d && hex5(s).every((v, k) => d[o + k] === v);
const EVENTOS5 = [
  [72, 0x19a, '29 02 01 00 10 80', '28 00 10 80 01 00'], [474, 0x31c, '29 02 01 00 10 80', '28 00 10 80 01 00'], // Victini: «¿se recibió el T. Libertad?», siempre sí (al ir y al volver)
  // Zorua: no hace falta el Celebi de evento, y se salta lo que hace Celebi en la escena (sale, se le ve, se mueve y vuelve)
  [94, 0x45, '20 02 fb 00 00 00', '1e 00 17 00 00 00'], [94, 0x669, '20 02 fb 00 00 00', '1e 00 17 00 00 00'],
  [94, 0x88, '04 00 44 01 00 00', '1e 00 18 00 00 00'], [94, 0xac, '28 02 fb 00 20 80', '1e 00 00 00 00 00'], [94, 0xe2, '64 00 fb 00 fe 07 00 00', '1e 00 02 00 00 00 00 00'], [94, 0x106, '04 00 0e 01 00 00', '1e 00 00 00 00 00'],
  [770, 0xa3, '09 00 24 80 08 00', '1e 00 4b 00 00 00'], [770, 0x22c, '09 00 29 80 08 00', '1e 00 4b 00 00 00'], [770, 0x3d1, '28 02 21 80 20 80', '1e 00 00 00 00 00'], // Zoroark: sin Raikou, Entei ni Suicune de evento
  [752, 0x585, '11 00 07 00 11 00 07 00', '11 00 06 00 11 00 06 00'], // Landorus: Tornadus o Thundurus, en vez de los dos
];
const FRASES_EVENTOS5 = [
  [52, [12], ' y Celebi se llevan\nmuy bien!', ' te aprecia\nmuchísimo!'], [52, [19, 20, 28, 29], ' y Celebi se llevan\nestupendamente!', ' te aprecia\nmuchísimo!'],
  [52, [12, 19, 20, 28, 29], 'contigo y con Celebi!', 'contigo!'], [52, [18], 'ver a su amigo Celebi!', 'conocer a alguien como tú!'],
  [417, [6], 'el Pokémon que llevabas.', 'los Pokémon que llevabas.'], [408, [13], 'Las Poké Balls que encierran a Tornadus\ny Thundurus se agitan con fuerza.', '¡Algo se agita con fuerza en tus\nPoké Balls!'],
];

// ---- v2.03: variocolor. Dos puertas: la función que inventa el número de un Pokémon (salvajes, combates fijos, regalos especiales y, en Negro 2 y
// Blanco 2, Huevos) y la creación con número al azar (regalos). En Negro y Blanco el Huevo inventa el suyo aparte. Los que el juego marca como
// «nunca variocolor» (modo 0: Victini, Reshiram, Zekrom…) se quedan así
const ENTRA5 = '079a 201c 311c {vario} f8bd'; // ldr r2,[sp,#0x1c] (modo); número; n.º del jugador; y sale por la función original
/** Dónde guarda la ROM la probabilidad (posición en el arm9), o null */
function topeVario5(a, B) {
  try { const o = unico(a, P_VARIO.vario5) + 18, g = o < 18 ? 0 : destino(a, o, B), p = propio(g) ? aOffset9(a, g, B) : null; return p == null ? null : aOffset9(a, destino(a, p + 6, g - p), B) + enPlantilla(COD_VARIO5, 'tope'); } catch { return null; }
}
function escribirVario5(C, n, J) {
  const a = C.arm9(), B = C.base9, ya = topeVario5(a, B), no = () => { throw new Error('no se reconoce cómo crea el juego los Pokémon'); };
  if (ya != null) { C.poner(null, B + ya, le32(topeVario(n))); return; }
  const o = unico(a, P_VARIO.vario5) + 18, z = unico(a, P_VARIO.azar5) + 6; if (o < 18 || z < 6 || u16(a, o) !== 0x1c20 || u16(a, o + 2) !== 0xbdf8 || u16(a, o - 2) !== 0x4044) no();
  const c = J === BW ? C.overlay(J.ov.campo) : null, h = c ? unico(c.d, P_VARIO.huevo5) : 0, usos = []; if (h < 0) no();
  if (c) { for (let i = 0; i + 4 <= c.d.length; i += 2) if (u16(c.d, i) >> 11 === 0x1e && u16(c.d, i + 2) >> 11 === 0x1f && destino(c.d, i, 0) === h) usos.push(i); if (usos.length !== 1) no(); }
  const azar = destino(a, z, B), vario = C.reservar(montar(COD_VARIO5, { tope: topeVario(n) })), f = C.reservar(montar(ENTRA5, { vario }));
  // push {r3,lr}; número al azar; con dueño conocido (r4 = 0; r5, su n.º): r1 = r5; r2 = 2; vario; pop {r3,pc}
  const g = C.reservar(montar('08b5 {azar} 002c 03d1 291c 0222 {vario} 08bd', { azar, vario }));
  // el Huevo: lo que hacía el juego y, después, su número (+0x34) con el del dueño (+0x30)
  const e = c && C.reservar(montar('10b5 0c1c {huevo} 606b 216b 0222 {vario} 6063 10bd', { huevo: c.ram + h, vario }));
  C.poner(null, B + o, blThumb(B + o, f)); C.poner(null, B + z, blThumb(B + z, g)); if (c) C.poner(J.ov.campo, c.ram + usos[0], blThumb(c.ram + usos[0], e));
}

// ---- Lectura
/** ctx: { a9, ram9, ov: { mapa, mochila, objetos, combate } } con { d, ram }. Lo que ya lleva la ROM; null si nada */
export function leerParches5({ a9, ram9, ov, guiones }, J = BW) {
  const r = {}, si = (k, f) => { try { if (f()) r[k] = true; } catch { /* no se reconoce: no está */ } };
  si('texto', () => { const o = sitio5(a9, 'texto', J); return o >= 0 && a9[o] === 2; });
  const vc = topeVario5(a9, ram9); if (vc != null) { const n = deTopeVario(u32(a9, vc)); if (n) r.variocolor = n; } // v2.03
  si('obediencia', () => { const o = sitio5(ov.combate.d, 'obediencia', J); return o >= 0 && ov.combate.d[o + 1] === 0xe0; });
{ // v1.91; un hack de la v1.90 (hierba oscura cambiada) lleva las dos
    const c = ov.campo.d, v = sitio5(c, 'dosVen', J), h = J === BW && hierbaV190(c); r.sinDobles = v >= 0 && c[v + 1] === 0xe0; r.sinTriples = hayMarca(a9) || (h && r.sinDobles);
    for (const k of ['sinDobles', 'sinTriples']) if (!r[k]) delete r[k];
  }
  si('caramelo', () => { const o = sitio5(ov.objetos.d, 'caramelo', J); return o >= 0 && !llamadas(ov.objetos.d, o).length; });
  si('repelente', () => sitio5(a9, 'pasos', J) < 0 && unico(a9, J.pasos) >= 0);
  si('mo', () => { const c = ov.mapa.d, o = unico(c, QUIEN_NUEVA); return o >= 0 && propio(destino(c, o + 42, ov.mapa.ram)); });
  if (J === B2) { si('reto', () => a9[sitio5(a9, 'reto', J)] === 2); si('claves', () => a9[sitio5(a9, 'claves', J)] === 1); }
  if (J === BW) si('tickets', () => EVENTOS5.every(([g, o, , pon]) => igual5(guiones[g], o, pon)));
  si('ivev', () => { const d = ov.datos.d, o = sitio5(d, 'ivTecla', J); return o >= 0 && propio(destino(d, o, ov.datos.ram)); });
  { const m = leerMarca5(guiones[J.guion]); if (m?.que & 1) r.botiquin = true; if (m?.que & 2) r.recordador = m.tipo === 1 ? { tipo: 'dinero', cantidad: m.valor } : m.tipo === 2 ? { tipo: 'objeto', objetoIdx: m.valor } : { tipo: 'gratis' }; } // v1.92
  { const t = tablaNivel5(a9); if (t) { const x = [a9[t.q], ...Array.from({ length: t.n }, (_, k) => a9[t.q + 5 + k * 8])]; r.limite = true; r.leidos = { caps: x.slice(0, -1), final: x.at(-1) }; } } // v1.89
  try {
    const l = mochilaActual(a9, ram9, J).lista.filter(([, ix]) => !(ix === CARAMELO && r.caramelo) && !(ix === REPELENTE && r.repelente) && !(ix === BOTIQUIN && r.botiquin) && !(ix === RECORDADOR && r.recordador) && !(ix === LIBERTAD && r.tickets));
    if (l.length) r.mochilaIdx = l.map(([, ix, n]) => [ix, n]);
  } catch { /* no se reconoce */ }
  return Object.keys(r).length ? r : null;
}
// la orden «¿quién sabe…?», ya cambiada: el juego en r6, el movimiento en r7, y la respuesta a donde diga la pila
const QUIEN_NUEVA = 'f8b5 0d1c 041c 281c .... .... c046 c046 061c 201c 291c .... .... 0090 201c 291c .... .... 071c 301c 391c .... .... 0099 0880';

// ---- Escritura
/** C: codigoNDS; textos: { banco, poner }; datos: ficheros de objetos; ixDe(id) → índice. Devuelve { cambios, noAplicados, tocaTextos, objetos } */
/** v1.90: orden 0x86 (tu equipo y el de un compañero contra dos entrenadores) → dos combates individuales seguidos. El sitio de la orden pasa a ser un salto
 *  a un trozo nuevo al final del guion, que lucha con el primero y, si se gana, con el segundo, y vuelve donde seguía */
export function sinCompanero5(scr, J = BW) {
  let n = 0;
  scr.forEach((d, k) => {
    const O = ordenes5(d, J.ordenes, k)?.filter(x => x.c === 0x86 && u16(d, x.a + 2) < 0x4000); if (!O?.length) return;
    const g = [...d]; while (g.length & 3) g.push(0);
    for (const { o, a } of O) {
      const b = [], sigue = a + 8, ini = g.length, w = (...v) => v.forEach(x => b.push(x & 255, (x >> 8) & 255)), rel = q => { const v = q - (ini + b.length + 4); b.push(...le32(v >>> 0)); };
      const t1 = u16(d, a + 2), t2 = u16(d, a + 4);
      w(0x85, t1, 0, 0, 0x8d, 0x8010, 0x09, 0x8010, 0x08, 1, 0x11, 1); // combate, ¿ha perdido?
      w(0x1f); b.push(0xff); rel(sigue); // si pierde, sigue como si acabara el original
      w(0x8e, 0x85, t2, 0, 0, 0x1e); rel(sigue); // si gana, vuelve al mapa y empieza el segundo
      g.push(...b); while (g.length & 3) g.push(0);
      g.splice(o, 10, 0x1e, 0, ...le32((ini - (o + 6)) >>> 0), 0, 0, 0, 0); n++;
    }
    scr[k] = new Uint8Array(g);
  });
  if (n !== J.companero) throw new Error('no se reconocen los combates con compañero');
  return scr;
}

export function escribirParches5({ C, textos, historia, datos, ixDe, nombreDe, guiones }, quiere, base, J = BW) {
  const COD = J.cod(), OV5 = J.ov, TEXTOS = J.textos, GUION5 = J.guion, TEXTOS_GUION = J.banco, cambios = [], noAplicados = [], q = quiere ?? {}, b = base ?? {}, B = C.base9, fallo = new Set(); let tocaTextos = false, objetos = false;
  for (const k of Object.keys(b)) if (b[k] && !q[k] && NOMBRES5[k]) noAplicados.push(`${NOMBRES5[k]}: la ROM base ya lo lleva y no se puede quitar; se mantiene.`);
  const nuevo = k => q[k] && !b[k];
  const hacer = (k, f) => { if (!nuevo(k)) return; try { f(); cambios.push(NOMBRES5[k]); } catch (e) { fallo.add(k); noAplicados.push(`${NOMBRES5[k]}: ${e.message}.`); } };
  const bolsillo = ix => (u16(datos[ix], 8) >> 7) & 15;

  hacer('texto', () => { const o = busca(C.arm9(), 'texto', J); C.poner(null, B + o, [2]); C.poner(null, B + o + 10, [0x00]); });
  hacer('obediencia', () => { const { d, ram } = C.overlay(OV5.combate), o = busca(d, 'obediencia', J); C.poner(OV5.combate, ram + o + 1, [0xe0]); });
  hacer('caramelo', () => {
    const { d, ram } = C.overlay(OV5.objetos), o = busca(d, 'caramelo', J), usos = llamadas(d, o);
    if (destino(d, o + 16, ram) !== B + busca(C.arm9(), 'gastar', J) || usos.length !== 4) throw new Error('no se reconoce esa parte del juego');
    const dir = C.reservar(montar(COD.caramelo, { quitar: ram + o })); for (const i of usos) C.poner(OV5.objetos, ram + i, blThumb(ram + i, dir));
  });
  hacer('repelente', () => {
    const { d, ram } = C.overlay(OV5.mochila), g = busca(d, 'repelente', J), s = busca(C.arm9(), 'pasos', J), T = n => destino(d, g + n, ram), F = ram + g;
    // lo que hace el original, en el mismo orden: comprobar que cada pieza está donde debe
    const R = J.repel; if (u16(d, g + R.son[0]) !== 0x213f || u16(d, g + R.son[1]) !== 0x2140 || T(R.puede) !== B + s + 0x28) throw new Error('no se reconoce esa parte del juego');
    const lit = u32(d, ((g + R.sigue + 4) & ~3) + d[g + R.sigue] * 4); let punt = -1;
    for (let i = 0; i + 4 <= d.length; i += 4) if (u32(d, i) === F + 1) { if (punt >= 0) throw new Error('no se reconoce esa parte del juego'); punt = i; }
    if (punt < 0 || lit <= ram || lit >= ram + d.length) throw new Error('no se reconoce esa parte del juego');
    const t = abrirTextos5(textos.banco(TEXTOS.mochila)), n = t.length, td = abrirTextos5(textos.banco(TEXTOS.desc)); if (n > 250) throw new Error('no caben más textos en la mochila');
    const linea = (s, como) => Object.assign([...codificar5(s), FINAL], { marca: como?.marca });
    t.push(linea('Repelente encendido. No se gasta:\núsalo otra vez para apagarlo.', t[0x3f]), linea('Repelente apagado.', t[0x3f]));
    td[REPELENTE] = linea('Repele Pokémon salvajes débiles.\nNo se gasta: úsalo para\nencenderlo y otra vez para apagarlo.', td[REPELENTE]);
    const dir = C.reservar(montar(COD.repelente, { usarRepel: F, parte: T(R.parte), errantes: T(R.errantes), cargar: salta(d, g + R.cargar, ram), jugador: T(R.jugador), montar: T(R.montar), ventana: T(R.ventana), sonido: T(R.sonido), estado: T(R.estado), encendido: n, sigue: lit }));
    C.poner(OV5.mochila, ram + punt, le32(dir + 1));
    C.poner(null, B + s, bytes(J.pasos));
    textos.poner(TEXTOS.mochila, cerrarTextos5(t)); textos.poner(TEXTOS.desc, cerrarTextos5(td)); tocaTextos = true;
    const r = datos[REPELENTE]; w16(r, 0, 0); // objeto clave: sin precio, no se tira ni se asigna, y va a su bolsillo
    w16(r, 8, (u16(r, 8) & 0x1f) | 0x20 | (4 << 7)); objetos = true;
  });
  hacer('mo', () => {
    const m = C.overlay(OV5.mapa), c = C.overlay(OV5.campo), o = busca(m.d, 'quien', J), w = busca(c.d, 'busca', J), a = busca(C.arm9(), 'bolsa', J), T = n => destino(m.d, o + n, m.ram);
    const equipo = T(12), cuantos = T(0x28), pokemon = T(0x3e), dato = destino(c.d, w + 0x28, c.ram);
    if (equipo !== B + a + 8 || destino(c.d, w + 6, c.ram) !== equipo || destino(c.d, w + 12, c.ram) !== cuantos || destino(c.d, w + 0x1e, c.ram) !== pokemon) throw new Error('no se reconoce esa parte del juego');
    const quien = C.reservar(montar(COD.quien, { mos: C.reservar(MOS.flatMap(x => [x & 255, x >> 8])), bolsa: B + a, equipo, cuantos, pokemon, dato }));
    const llaman = []; for (let i = 0; i + 4 <= c.d.length; i += 2) if (u16(c.d, i) >> 11 === 0x1e && u16(c.d, i + 2) >> 11 === 0x1f && destino(c.d, i, c.ram) === c.ram + w) llaman.push(i);
    if (llaman.length !== 2) throw new Error('no se reconoce esa parte del juego');
    for (const i of llaman) C.poner(OV5.campo, c.ram + i, blThumb(c.ram + i, quien));
    // nop en «dame el equipo» (queda el juego en r6); movs r0,r6; movs r1,r7; bl quien; ldr r1,[sp]; strh r0,[r1]; b al final
    const p = m.ram + o; C.poner(OV5.mapa, p + 12, [0xc0, 0x46, 0xc0, 0x46]);
    C.poner(OV5.mapa, p + 0x26, [0x30, 0x1c, 0x39, 0x1c, ...blThumb(p + 0x2a, quien), 0x00, 0x99, 0x08, 0x80, 0x11, 0xe0]);
  });
  // v2.03: probabilidad de variocolor; se puede cambiar o quitar después
  if ((q.variocolor ?? null) !== (b.variocolor ?? null)) try {
    escribirVario5(C, q.variocolor, J); cambios.push(q.variocolor ? `Variocolor: ${textoVario(q.variocolor)}` : 'Variocolor: vuelve la probabilidad del juego');
  } catch (e) { noAplicados.push(`Probabilidad de variocolor: ${e.message}.`); }
  hacer('reto', () => C.poner(null, B + busca(C.arm9(), 'reto', J), [2]));
  hacer('claves', () => C.poner(null, B + busca(C.arm9(), 'claves', J), [1]));
  hacer('sinTriples', () => { if (!hayMarca(C.arm9())) C.reservar(MARCA_TR); });
  hacer('sinDobles', () => {
    const c = C.overlay(OV5.campo), v = busca(c.d, 'dosVen', J), g = guiones ? sinCompanero5(guiones.lista(), J) : null;
    C.poner(OV5.campo, c.ram + v + (J === B2 ? 0 : 1), J === B2 ? [0x4e, 0xe0] : [0xe0]); if (g) guiones.poner(g); // «si hay menos de 2, no busques a otro» → «no busques a otro»
  });
  hacer('tickets', () => {
    const scr = guiones.lista(); for (const [g, o, era] of EVENTOS5) if (!igual5(scr[g], o, era)) throw new Error('no se reconocen los guiones de los eventos');
    for (const [g, o, , pon] of EVENTOS5) { scr[g] = Uint8Array.from(scr[g]); scr[g].set(hex5(pon), o); }
    guiones.poner(scr);
    for (const [bn, lineas, era, pon] of FRASES_EVENTOS5) {
      const t = abrirTextos5(historia.banco(bn)), a = codificar5(era), b = codificar5(pon); let toca = false;
      for (const n of lineas) { const x = t[n], k = x.findIndex((_, i) => a.every((v, j) => x[i + j] === v)); if (k >= 0) { t[n] = Object.assign([...x.slice(0, k), ...b, ...x.slice(k + a.length)], { marca: x.marca }); toca = true; } } // si el texto se ha cambiado antes, se deja como está
      if (toca) historia.poner(bn, cerrarTextos5(t));
    }
  });
  hacer('ivev', () => {
    const { d, ram } = C.overlay(OV5.datos), p = busca(d, 'ivPagina', J), k = busca(d, 'ivTecla', J), D = n => destino(d, p + n, ram), T = n => destino(d, destino(d, k, 0) + n, ram), no = () => { throw new Error('no se reconoce esa parte del juego'); };
    const nums = [0x64, 0xb8, 0x116, 0x174, 0x1d2, 0x230, J.iv.ultimo], numero0 = D(nums[0]), abre = []; if (nums.some(n => D(n) !== numero0) || D(0x7e) !== D(0x2a)) no();
    for (let i = 0; i + 4 <= d.length; i += 2) if (u16(d, i) >> 11 === 0x1e && u16(d, i + 2) >> 11 === 0x1f && destino(d, i, 0) === p - 0x474) abre.push(i);
    if (abre.length !== 2 || destino(d, p - 0x432, ram) !== ram + p - 0x280) no();
    const t = abrirTextos5(textos.banco(TEXTOS.datos)), n = t.length; if (t[0x78]?.[0] !== 0xf000 || n > 250) no();
    for (const s of [' IV', ' EV']) t.push(Object.assign([...t[0x78].slice(0, -1), ...codificar5(s), FINAL], { marca: t[0x78].marca }));
    const refs = { modo: C.reservar([0, 0, 0, 0]), textoIV: n, numero0, letras0: D(0x7e), bichoDe: D(8), datoEquipo: D(0x12), ponNum: D(0x4c), tecla0: ram + destino(d, k, 0), teclas: salta(d, destino(d, k, 0) + 0xf8, ram), sonido: T(0x40), abre0: ram + p - 0x474, pintaIV: ram + p, dibujoDe: salta(d, p + J.iv.dibujo, ram), limpia: salta(d, p + J.iv.limpia, ram), copia: salta(d, p - 0x252, ram) };
    const f = Object.fromEntries(['numeroIV', 'barraIV', 'abreIV', 'teclaIV'].map(x => [x, C.reservar(montar(COD[x], refs))]));
    for (const [o, x] of [...nums.map(n => [p + n, f.numeroIV]), [p + 0x7e, f.barraIV], [abre[0], f.abreIV], [k, f.teclaIV]]) C.poner(OV5.datos, ram + o, blThumb(ram + o, x));
    textos.poner(TEXTOS.datos, cerrarTextos5(t)); tocaTextos = true;
  });
  if (q.botiquin || b.botiquin || q.recordador || b.recordador) try {
    const scr = guiones.lista(), m0 = leerMarca5(scr[GUION5]), que = (q.botiquin || b.botiquin ? 1 : 0) | (q.recordador || b.recordador ? 2 : 0), c = q.recordador || b.recordador, antes = m0?.que ?? 0;
    const coste = c?.tipo === 'dinero' ? { tipo: 'dinero', cantidad: Math.max(1, Math.min(65535, c.cantidad | 0)) } : c?.tipo === 'objeto' ? { tipo: 'objeto', ix: ixDe(c.objeto) } : { tipo: 'gratis' };
    if (coste.tipo === 'objeto' && !coste.ix) throw new Error('no se reconoce el objeto que cuesta el Recordador');
    const tipo = { gratis: 0, dinero: 1, objeto: 2 }[coste.tipo], valor = coste.cantidad ?? coste.ix ?? 0;
    if (!m0 || m0.que !== que || m0.tipo !== tipo || m0.valor !== valor) {
      if (!m0) { // la primera vez: la mochila aprende a usar los dos objetos, y el mapa, a lanzar los guiones
        const { d, ram } = C.overlay(OV5.mochila), u = busca(d, 'usos', J), f = busca(d, 'miel', J), m = C.overlay(OV5.mapa), a = busca(m.d, 'alMapa', J), t0 = u32(d, u + 44), t = t0 - ram, x3 = u32(m.d, a + 16) - m.ram + 24;
        const lits = []; for (let i = 0; i + 4 <= d.length; i += 4) if (u32(d, i) === t0 || u32(d, i) === t0 + 4) lits.push(i);
        const filas = Array.from({ length: J.usos }, (_, k) => [u16(d, t + k * 8), u32(d, t + k * 8 + 4)]);
        if (d[u + 32] !== J.usos || lits.length !== 2 || filas[3][0] !== 94 || filas[3][1] !== ram + f + 1 || filas[0][0] !== 450 || !(u32(m.d, x3) & 1)) throw new Error('no se reconoce esa parte del juego');
        const usado = C.reservar([0, 0, 0, 0]), usar = C.reservar(montar(COD.usarPropio, { usado, estado: J.estadoMiel(d, f, ram) }));
        const va = C.reservar(montar(COD.alMapa, { usado, miel: u32(m.d, x3) - 1, lanzar: m.ram + busca(m.d, 'lanzar', J) })), nt = C.reservar([...d.subarray(t, t + J.usos * 8), BOTIQUIN, 0, 2, 0, ...le32(usar + 1)]);
        for (const i of lits) C.poner(OV5.mochila, ram + i, le32(nt + u32(d, i) - t0));
        C.poner(OV5.mochila, ram + u + 32, [J.usos + 1]); C.poner(OV5.mapa, m.ram + x3, le32(va + 1));
      }
      const abre = (k, f) => { const t = abrirTextos5(textos.banco(k)); f(t); textos.poner(k, cerrarTextos5(t)); tocaTextos = true; }, linea = (s, como) => Object.assign([...codificar5(s), FINAL], { marca: como?.marca });
      const th = abrirTextos5(historia.banco(TEXTOS_GUION)), pon = s => { const x = linea(s, th[J.muestra]), k = th.findIndex(y => y.length === x.length && y.every((v, j) => v === x[j])); return k >= 0 ? k : th.push(x) - 1; };
      const T = { curado: pon('Tu equipo se ha recuperado del todo.'), huevo: pon('Los Huevos no pueden recordar\nmovimientos.'), ninguno: pon('Ese Pokémon no tiene ningún movimiento\nque recordar.') };
      if (tipo) T.pobre = pon(tipo === 1 ? `Cada movimiento cuesta ${valor} $.\nNo tienes suficiente dinero.` : `Para recordar hace falta un objeto:\n${nombreDe(c.objeto)}. No te queda ninguno.`);
      scr[GUION5] = guionPropio5(scr[GUION5], que, coste, T, J); guiones.poner(scr); historia.poner(TEXTOS_GUION, cerrarTextos5(th));
      const descRec = 'Hace que un Pokémon recuerde un\nmovimiento que ha olvidado.\n' + (tipo === 1 ? `Cada vez cuesta ${valor} $.` : tipo === 2 ? `Cada vez gasta: ${nombreDe(c.objeto)}.` : 'No se gasta.');
      for (const [bit, ix, icono, nom, varios, desc] of [[1, BOTIQUIN, 464, 'Botiquín', 'Botiquines', 'Cura a todo el equipo en cualquier\nsitio. No se gasta.'], [2, RECORDADOR, 93, 'Recordador', 'Recordadores', descRec]]) {
        if (!(que & bit)) continue;
        if (antes & bit) { if (bit === 2 && (m0.tipo !== tipo || m0.valor !== valor)) { abre(TEXTOS.desc, t => { t[ix] = linea(desc, t[icono]); }); cambios.push('Coste del Recordador'); } continue; }
        const r = datos[ix]; r.fill(0); w16(r, 8, 0x1f | 0x20 | (4 << 7)); r[10] = 2; objetos = true; // sin precio, no se tira, bolsillo de objetos clave
        const a = C.arm9(), i0 = tablaIconos5(a, J); C.poner(null, B + i0 + ix * 4, [...a.subarray(i0 + icono * 4, i0 + icono * 4 + 4)]);
        for (const [k, s] of [[TEXTOS.nombres, nom], [TEXTOS.varios, varios], [TEXTOS.desc, desc]]) abre(k, t => { t[ix] = linea(s, t[icono]); });
        cambios.push(NOMBRES5[bit === 1 ? 'botiquin' : 'recordador']);
      }
    }
  } catch (e) { fallo.add('botiquin').add('recordador'); noAplicados.push(`Botiquín y Recordador: ${e.message}.`); }
  // Lo que va en la mochila al empezar: los objetos de las mejoras y los elegidos (siempre la lista completa)
  try {
    const con = k => (q[k] && !fallo.has(k)) || b[k], l = [];
    if (con('repelente')) l.push([4, REPELENTE, 1]);
    if (con('botiquin')) l.push([4, BOTIQUIN, 1]);
    if (con('recordador')) l.push([4, RECORDADOR, 1]);
    if (con('tickets')) l.push([4, LIBERTAD, 1]);
    if (con('caramelo')) l.push([bolsillo(CARAMELO), CARAMELO, 1]);
    for (const x of q.mochila ?? []) { const ix = ixDe(x.objeto); if (!ix || !datos[ix]) { noAplicados.push(`Mochila al empezar: ${nombreDe(x.objeto)} no está en esta ROM.`); continue; } l.push([bolsillo(ix), ix, bolsillo(ix) === 2 ? 1 : Math.max(1, Math.min(999, x.n | 0))]); }
    if ((l.length || (b.mochila ?? []).length) && darAlEmpezar5(C, l, J)) { const e = (q.mochila ?? []).length; if (e || (b.mochila ?? []).length) cambios.push(e ? `Mochila al empezar: ${e} ${e === 1 ? 'objeto' : 'objetos'}` : 'Mochila al empezar: sin objetos elegidos'); }
  } catch (e) { noAplicados.push(`Mochila al empezar: ${e.message}.`); }
  return { cambios, noAplicados, tocaTextos, objetos };
}

/** El combate de cada entrenador en el juego original: hasta el n.º 449, los dobles van en pareja; después, triples y rotatorios de uno solo */
const TRIPLES_BW = new Set([506, 514, 529, 530, 604, 606, 608]);
export const combateOriginal5 = n => (!COMBATE_BW.has(n) ? 'individual' : n < 500 ? 'doble' : TRIPLES_BW.has(n) ? 'triple' : 'rotatorio');
// v1.96: Negro 2 y Blanco 2 (los mismos en las dos versiones)
const CLASE_B = { doble: [21, 22, 23, 24, 25, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87, 175, 220, 226, 252, 257, 274, 291, 328, 560, 651, 753], triple: [269, 280, 295, 340, 366, 384, 393, 423, 524, 534, 546, 574, 688, 726, 729], rotatorio: [270, 279, 294, 339, 367, 385, 394, 421, 523, 535, 545, 573, 689] };
const DE_B = new Map(Object.entries(CLASE_B).flatMap(([k, l]) => l.map(n => [n, k])));
export const combateOriginal5B = n => DE_B.get(n) ?? 'individual';
/** v1.90: entrenadores con el tipo de combate cambiado: que un doble que va solo no bloquee el juego y que todos digan sus frases. true si lo ha puesto */
export function claseCambiada5(C, ov = OV5) {
  const c = C.overlay(ov.campo), o = busca(c.d, 'parejaDe'), q = busca(c.d, 'frase'), x = destino(c.d, o, c.ram), y = destino(c.d, q, c.ram);
  if (propio(x) && propio(y)) return false;
  if (propio(x) || propio(y) || u16(c.d, o + 46) !== 0x9906 || u16(c.d, o + 48) !== 0x1c28) throw new Error('no se reconoce esa parte del juego');
  for (const [i, f] of [[o, C.reservar(montar(COD.pareja, { pareja0: x }))], [q, C.reservar(montar(COD.frase, { frase0: y }))]]) C.poner(ov.campo, c.ram + i, blThumb(c.ram + i, f));
  return true;
}
/** Los que ya son dobles, triples o rotatorios en el juego original (los mismos en las dos versiones) */
export const COMBATE_BW = new Set([18, 32, 157, 172, 173, 174, 175, 176, 204, 339, 340, 341, 342, 343, 344, 345, 346, 347, 348, 349, 350, 351, 352, 353, 448, 449, 506, 513, 514, 527, 528, 529, 530, 603, 604, 605, 606, 607, 608, 609, 615]);
/** v1.89: un doble, triple o rotatorio con menos Pokémon de los que hacen falta pasa a individual (con 2 para un doble y 3 para los otros). El guion de los
 *  entrenadores pregunta por el mismo sitio, así que tampoco se niega a luchar. true si lo ha puesto */
export function pocosPokemon5(C, ov = OV5) {
  const a = C.arm9(), B = C.base9, m = C.overlay(ov.mapa), o = busca(m.d, 'tipo'), x = destino(m.d, o, m.ram);
  if (propio(x)) return false;
  if (destino(m.d, o + 20, m.ram) !== x) throw new Error('no se reconoce esa parte del juego');
  const bloque = u32(a, busca(a, 'marcas') + 8) - 1, f = C.reservar(montar(COD.tipoCombate, { tipoDe: x, vivos: B + busca(a, 'vivos'), bloque, guardado: B + busca(a, 'guardado') }));
  for (const q of [o, o + 20]) C.poner(ov.mapa, m.ram + q, blThumb(m.ram + q, f));
  return true;
}
