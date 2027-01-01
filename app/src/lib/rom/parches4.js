// v1.59: mejoras del juego de Platino (regla parches_gba, la misma que en 3.ª generación; pret/pokeplatinum).
// - texto: la velocidad del texto con la que empieza la partida. - mt: enseñar una MT ya no la quita de la mochila.
// - obediencia: el juego deja de mirar las medallas. - caramelo: usar el Caramelo Raro no lo gasta (venderlo o darlo, sí).
// - repelente: el Repelente pasa a objeto clave y se enciende y se apaga. El contador de pasos admite de 0 a 255 y el mayor del
//   juego es 250: 255 queda como «encendido» y ya no baja.
// - Los objetos que hacen falta están ya en la mochila al empezar (mochila4.js). Todo se localiza por su forma, no por posición.
import { u16, u32, codificar4 } from './nds.js';
import { w16 } from './nds-escritura.js';
import { blThumb, aOffset9, abrirTextos4, cerrarTextos4 } from './codigo-nds.js';
import { darAlEmpezar4, leerMochila4 } from './mochila4.js';
import { tablaObjetos4 } from './objetos4.js';
import { localizarMT4 } from './tutores4.js';
import { COD_VARIO4, P_VARIO, enPlantilla, topeVario, deTopeVario, textoVario } from './variocolor.js'; // v2.03

// v1.61:
// - Botiquín y Recordador: dos objetos clave nuevos (113 y 114, que el juego no usa). Usarlos lanza un guion propio (scr_seq 397, que
//   el juego tampoco usa, números 9900 y 9901). La tabla de usos de objetos se copia a la ITCM con una entrada más para cada uno.
// - mo: las dos funciones que buscan quién sabe una MO miran además si la MO está en la mochila; la usa el primero que no sea un huevo.
// - dobles: sin esto, un entrenador puesto como doble saca un segundo Pokémon tuyo que no existe.
// - tickets: Carné Socio (Darkrai), Carta Pr Oak (Shaymin), Flauta Azur (Arceus) y Ll. Secreta (formas de Rotom) en la mochila, y la
//   comprobación «¿se recibió el evento?» responde siempre que sí. Lo demás que pide cada historia (la Liga, la Dex Nacional) no cambia.
// - limite: quien mira si un Pokémon ha llegado al 100 (experiencia en combate, Caramelo Raro y Guardería) recibe 100 cuando está en el
//   tope. El tope sale de una tabla: medallas o entrenadores vencidos. Para saber a qué jefes se ha ganado, al acabar cada combate se
//   apunta el entrenador como vencido (el juego ya lo hace con los normales; con los jefes no, y nadie más mira esas marcas).
// - mochila: objetos elegidos para empezar la partida.
export const BOTIQUIN4 = 113, RECORDADOR4 = 114;
const ID_GUION = 9900, MARCA = [0x46, 0x52, 0x41, 0x47, 1];
// v1.69: dónde está cada cosa en Platino y en Diamante/Perla: partes del código (overlays), guion que no usa nadie (los dos con el número
// 9900), bancos de textos y objetos de evento (Diamante y Perla no tienen la Ll. Secreta)
export const JUEGO4 = {
  pt: { usos: 25, repel: 6, campo: 5, combate: 16, mochila: 84, guion: 397, textos: { mochila: 7, desc: 391, comun: 213, datos: 455, nombres: [392, 393], varios: 394 }, eventos: [454, 452, 455, 467], objetos: 'itemtool/itemdata/pl_item_data.narc' },
  dp: { usos: 23, repel: 6, campo: 5, combate: 11, mochila: 75, guion: 365, textos: { mochila: 7, desc: 343, comun: 199, datos: 404, nombres: [344, 346], varios: 347 }, eventos: [454, 452, 455], objetos: 'itemtool/itemdata/item_data.narc' },
  // v1.77: HeartGold y SoulSilver (1.ª entrega de sus mejoras: las que están en HECHAS_HG). «repel» y «campo» son las dos partes del mapa.
  hgss: { usos: 30, repel: 2, campo: 1, combate: 12, mochila: 15, guion: 136, textos: { mochila: 10, desc: 221, comun: 40, nombres: [222, 223], varios: 224, datos: 302 }, eventos: [536], objetos: 'a/0/1/7' },
};
export const HECHAS_HG = ['texto', 'mt', 'obediencia', 'caramelo', 'mo', 'dobles', 'vida', 'mochila', 'limite', 'repelente', 'botiquin', 'recordador', 'ivev', 'tickets'];
const jg = C => JUEGO4[C.juego ?? 'pt'];
const REPELENTE = 0x4f, CARAMELO = 0x32;
const SUPER_ENCENDIDO = 0xff;
export const NOMBRES4 = { texto: 'Texto rápido', mt: 'MT reutilizables', obediencia: 'Obediencia total', caramelo: 'Caramelo Raro infinito', repelente: 'Repelente infinito', botiquin: 'Botiquín', recordador: 'Recordador de movimientos', mo: 'MO sin enseñarlas', dobles: 'Combates dobles solo con 2 Pokémon', tickets: 'Objetos de evento', vida: 'Barra de vida rápida', miel: 'Árboles de miel sin espera', feebas: 'Feebas en todo su lago', ivev: 'Naturaleza, IV y EV a la vista' };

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
  mt: ['.... .... 0028 07.. 0848 0122 2958 0c23 4868 898c .... ....', 6, '.... .... 0028 07.. 0a48 0122 2958 0c23 4868 098d .... ....', 6], // TeachMove: bne → b
  caramelo: ['.... .... 0128 ..d1 ..48 0122 2958 0c23 4868 898c .... .... 201c 1a21', 20, '.... .... 0128 ..d1 ..48 0122 2958 0c23 4868 098d .... .... 201c 1a21', 20], // usar un objeto sobre un Pokémon
  obediencia: ['.... .... 0828 .... 0cb0 0020 f8bd 0a98 0a26', 6, '.... .... 0828 .... 08b0 0020 f8bd 381c 0a25', 6], // 8 medallas: el salto a «puede desobedecer»
  usar: ['4d2d 03d0 4c2d 01d0 4f2d 05d1 201c 291c .... ....', 16], // la mochila: usar un repelente
  gastar: ['38b5 041c 0d1c .... .... .... .... 0028 09d1 ..48 0021 2152 4520 8000 2058 3e21 .... .... 38bd', 0], // TryUseRepel
  usos: ['0028 05d1 0c20 0a1c 4243 0848 8058 7047 0128 05d1 0c20 0a1c 4243 0548 8058 7047 0c20 0a1c 4243 0348 8058 7047', 44], // ItemUseFunction_Get: tres punteros a la tabla
  menu: ['f8b5 051c 2868 161c .... .... 071c 2868 .... .... 041c 381c .... .... 7220 0022 0749 8000', 0, 'f8b5 051c 2868 161c .... .... 071c 2868 .... .... 041c 381c .... .... d520 0022 0749 8000', 0], // usar desde el menú lanza un guion
  campo: ['18b5 81b0 0022 041c 0092 081c 218d 131c .... .... 021c 2068 0249 .... .... 01b0 18bd', 0, 'f8b5 051c 0e1c 171c .... .... 041c 0020 0090 281c 211c 321c 3b1c .... .... 0349 281c 221c', 0], // con el botón Y
  quien: ['0028 1dd1 201c 3621 0022 .... .... 8542 14d0 201c 3721 0022 .... .... 8542 0dd0 201c 3821 0022 .... .... 8542 06d0 201c 3921 0022 .... .... 8542 01d1 301c f8bd 761c be42 d3db .... .... ....', 70], // Party_HasMonWithMove
  busca: ['.... .... 0006 070e .... .... 1d4e 0180 31d0 0198 c068 .... .... 311c .... .... 4c21 0022 041c .... ....', 8], // orden «¿quién sabe este movimiento?»
  doble: ['042f cddb 0098 .... .... 0143 0098 0160 0498 .... .... 12b0 f8bd', 6], // fin de Trainer_Encounter: suma el tipo de combate del entrenador
  vivos: ['f8b5 071c .... .... 0025 061c 2c1c 002e 0bdd 381c 211c .... .... .... .... 0028 00d0 6d1c 641c b442 f3db 281c f8bd', 0], // cuántos Pokémon del equipo pueden luchar
  evento: ['.... .... 0749 6118 0904 090c .... .... 051c 201c .... .... 8542 01d1 0120 38bd 0020 38bd 4340 0000', 0], // SystemVars_CheckDistributionEvent
  // v1.81: HeartGold y SoulSilver. Escenas de Celebi, Arceus y Pichu Picoreja: «¿es el que se repartió?» (bne → b); Shaymin y la Gracídea: igual
  // (bne → nop). Rayquaza: «¿lleva el Kyogre de HeartGold y el Groudon de SoulSilver?» (los dos → cualquiera) y número de Kyogre
  escena: ['0028 ..d1 0020 f8bd 381c 0521 0022 .... .... 032c 20d8', 2, '0028 01e0 0020 f8bd 381c 0521 0022 .... .... 032c 20d8', 2],
  shaymin: ['6e21 0022 .... .... 0128 .... 0198 0580 04e0 681c', 10],
  torre: ['0120 2843 0006 050e 05e0 082e 03d1 0220 2843 0006 050e 0398 411c 0298 0391 8142 bedb ..2d 02.. 0121 0098 01e0 0098 0021 0180 0020 04b0 f8bd c046 .... 0000', 34],
  nvObjeto: ['0028 0cd0 301c a121 0022 .... .... 6428 05d2 201c', 10, '0028 0cd0 301c a021 0022 .... .... 6428 05d2 201c', 10], nvGuarderia: ['281c 211c .... .... 201c a121 0022 .... .... 6428 13d0 201c 0821 0022', 14, '281c 211c .... .... 201c a021 0022 .... .... 6428 13d0 201c 0821 0022', 14], nvCombate: ['0028 06d0 301c a121 0022 .... .... 6428 00d1 .... 6068', 10, '0028 00d1 .... 301c a021 0022 .... .... 6428 7ed0 6068', 12],
  // v1.63: sitios que suman la experiencia de golpe (combate, recoger de la Guardería, cuentas de la señora) y experiencia de un nivel
  expCombate: ['5148 0a50 301c 0821 13aa .... ....', 10, '6a48 0a50 301c 0821 12aa .... ....', 10], expGuarderia: ['02aa 0818 0290 201c 0821 .... .... 201c', 10], expCaja: ['201c 0821 0022 .... .... 0090 4019 0090 201c 0821 00aa .... ....', 22],
  expNivel: ['38b5 051c 0521 0022 .... .... 041c 281c a121 0022 .... .... 011c 201c .... .... 38bd', 28, '38b5 051c 0521 0022 .... .... 041c 281c a021 0022 .... .... 011c 201c .... .... 38bd', 28],
  // v1.68: pantalla de datos del Pokémon: cambio de página, botones, lectura de las características, pie «A …» y texto de una ventana
  ivPagina: ['0e00 1800 2200 3600 2c00 4000 4a00 5400 201c .... .... 04b0 10bd 201c .... .... 04b0 10bd 201c .... ....', 38],
  ivTecla: ['201c .... .... 0128 04d1 0648 0221 2154 0e20', 2], ivLeer: ['301c a721 0022 .... .... 2886 301c 0a21', 6, '301c a621 0022 .... .... 2886 301c 0a21', 6, '281c a721 0022 .... .... 2086 281c 0a21', 6],
  ivPie: ['201c 9b21 .... .... 03e0 201c 8121 .... .... 8d21 8900 201c 6118 .... ....', 4], ivTexto: ['70b5 1e1c .... 051c e858 0c1c .... 111c ea58', 0],
  // v1.79: lo mismo en HeartGold y SoulSilver: dibujar la página, botones y texto de una ventana
  ivPaginaHG: ['04b0 10bd 201c .... .... 201c .... .... 04b0 10bd 201c .... .... 201c .... .... 04b0 10bd 201c .... .... 04b0 10bd c046 bc07', 6],
  ivTeclaHG: ['281c .... .... 70bd bf07 0000 .... .... 9b06 0000', 2], ivTextoHG: ['70b5 1e1c 7a23 051c 1b01 e858 0c1c 0c33 111c ea58', 0],
  usarObj: ['18b5 81b0 041c .... .... 201c c430 0068 0621 6630 0088 0a1c .... .... 011c 0904 0220 090c .... .... 011c 29d0 201c c430 0068 006f 8847 031c 22d0 0620', 0, '18b5 81b0 041c 0021 .... .... 201c .... .... 8d20 8000 2058 0621 6630 0088 0a1c .... .... 011c 0904 0220 090c .... .... 011c 1cd0 8d20 8000 2058 006f 8847 031c 15d0', 0], // «Usar» en la mochila; en +0x3a, el mensaje de que no se puede (v1.68)
  // v1.64: mejoras propias de Platino
  vida: ['0620 0090 0120 0190 2b1c e86a a96a 2a6b 3433 .... .... 061c', 18], // HealthBox_DrawGauge: la barra de vida avanza un paso por fotograma
  miel: ['0028 04dd 0349 8842 01dc 0120 7047 0020 7047 c046 .... 0000', 20], // el Pokémon llega cuando quedan 18 h o menos de las 24 (minutos)
  feebas: ['07a9 9800 0858 ..42 02d1 0120 0190 04e0 581c 0006', 6], // ¿la casilla de delante es una de las cuatro? cmp r2,r0 → cmp r2,r2
  vencido: ['10b5 c068 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd 0000 10b5 c068 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd 0000 10b5 c068 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd', 0, '10b5 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd 10b5 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd 10b5 0c1c .... .... 5521 0901 6118 0904 090c .... .... 10bd', 0], // Script_IsTrainerDefeated y, 28 bytes después, Script_SetTrainerDefeated
  volver: ['f8b5 82b0 0d1c 041c e868 .... .... 061c e868 .... .... 071c e868 .... .... 0090 e868', 0, 'f8b5 82b0 0c1c 051c e068 .... .... 061c e068 .... .... 071c e068 .... .... 0090 e068', 0], // FieldBattleDTO_UpdateFieldSystem
  partida: ['08b5 0448 0068 0028 01d1 .... .... 0148 0068 08bd .... .... 38b5 0c1c 051c 262c', 0, '08b5 0448 0068 0028 01d1 .... .... 0148 0068 08bd .... .... 38b5 0c1c 051c 242c', 0, '08b5 0448 0068 0028 01d1 .... .... 0148 0068 08bd .... .... 38b5 0c1c 051c 2a2c', 0],
  trofeo: ['a800 2058 8642 f3d0 8742 f1d0 0098 291c', 6], // TrophyGarden_AddNewMon: repite el sorteo si sale uno de los dos anteriores
  pasos: ['10b5 0c1c .... .... .... .... 0178 .... .... .... 0170 0078 0028 07d1 7f21 201c 0901 0022', 12, '10b5 0c1c .... .... .... .... 0178 0029 0bd0 491e 0170 0078 0028 06d1', 12], // un paso con repelente
};
export const sitio = (d, k) => { for (let j = 0; j < P[k].length; j += 2) { const i = unico(d, P[k][j]); if (i >= 0) return i + P[k][j + 1]; } return -1; }; // la segunda forma, si la hay, es la de Diamante y Perla

/** ctx: { a9, ov6, ov16, ov84 }. Devuelve { texto, mt… } con lo que ya lleva la ROM; null si no lleva nada; undefined en lo no reconocido */
export function leerParches4({ a9, ov5, ov6, ov16, ov84, propios, juego = 'pt' }) { // ov16 y ov84: el combate y la mochila
  const r = {}, si = (k, f) => { try { if (f()) r[k] = true; } catch { /* no se reconoce: no está */ } };
  si('texto', () => { const o = sitio(a9, 'texto'); return o >= 0 && a9[o] === 2; });
  si('mt', () => { const o = sitio(a9, 'mt'); return o >= 0 && a9[o + 1] === 0xe0; });
  si('caramelo', () => { const o = sitio(a9, 'caramelo'); return o >= 0 && propio(destino(a9, o, 0x2000000)); });
  si('obediencia', () => { const o = sitio(ov16.d, 'obediencia'); return o >= 0 && u16(ov16.d, o) === 0x46c0; });
  si('repelente', () => { const o = sitio(ov84.d, 'usar'); return o >= 0 && propio(destino(ov84.d, o, ov84.ram)); });
  si('mo', () => { const o = sitio(a9, 'quien'); return o >= 0 && u16(a9, o) >> 11 === 0x1e && propio(destino(a9, o, 0x2000000)); });
  si('dobles', () => { const o = sitio(a9, 'doble'); return o >= 0 && u16(a9, o) >> 11 === 0x1e && propio(destino(a9, o, 0x2000000)); });
  si('tickets', () => { const o = sitio(a9, 'evento'); return o >= 0 && u16(a9, o) === 0x2001 && u16(a9, o + 2) === 0x4770; });
  si('vida', () => { const o = sitio(ov16.d, 'vida'); return o >= 0 && propio(destino(ov16.d, o, ov16.ram)); });
  si('miel', () => { const o = sitio(ov5.d, 'miel'); return o >= 0 && u16(ov5.d, o) === 1440; });
  si('feebas', () => { const o = sitio(ov6.d, 'feebas'); return o >= 0 && ov6.d[o] === 0x92; });
  si('ivev', () => { const o = sitio(a9, juego === 'hgss' ? 'ivTeclaHG' : 'ivTecla'); return o >= 0 && propio(destino(a9, o, 0x2000000)); });
  try { const n = leerNivel4({ a9, ov16 }); if (n) { r.limite = true; r.leidos = n; } } catch { /* no se reconoce */ }
  const vc = topeVario4(a9); if (vc) { const n = deTopeVario(u32(a9, vc)); if (n) r.variocolor = n; } // v2.03
  const m = leerMarca(propios);
  if (m?.que & 1) r.botiquin = true;
  if (m?.que & 2) r.recordador = m.tipo === 1 ? { tipo: 'dinero', cantidad: m.valor } : m.tipo === 2 ? { tipo: 'objeto', objetoIdx: m.valor } : { tipo: 'gratis' };
  try {
    const l = leerMochila4({ base9: 0x2000000, arm9: () => a9, juego }, aOffset9).filter(([, ix]) => !(ix === CARAMELO && r.caramelo) && !(ix === REPELENTE && r.repelente) && !(ix === BOTIQUIN4 && r.botiquin) && !(ix === RECORDADOR4 && r.recordador) && !(JUEGO4[juego].eventos.includes(ix) && r.tickets));
    if (l.length) r.mochilaIdx = l.map(([, ix, n]) => [ix, n]);
  } catch { /* no se reconoce */ }
  return Object.keys(r).length ? r : null;
}

// ---- v2.03: variocolor. Al crear un Pokémon sin dueño, «n.º = 0» pasa a la rutina propia
const sitioVario = a => { const o = unico(a, P_VARIO.vario4); return o < 0 ? -1 : o + 4; };
/** Dónde guarda la ROM la probabilidad (posición en el arm9), o null */
function topeVario4(a) {
  try { const o = sitioVario(a), g = o < 0 ? 0 : destino(a, o, 0x2000000), p = propio(g) ? aOffset9(a, g) : null; if (p == null) return null; return aOffset9(a, destino(a, p + 6, g - p)) + enPlantilla(COD_VARIO4, 'tope'); } catch { return null; }
}
function escribirVario4(C, n) {
  const a = C.arm9(), B = C.base9, t = le32(topeVario(n)), ya = topeVario4(a), no = () => { throw new Error('no se reconoce cómo crea el juego los Pokémon'); };
  if (ya != null) { C.poner(null, B + ya, t); return; }
  const o = sitioVario(a), p = sitio(a, 'partida'), ent = entrenador4(a, p, B); if (o < 0 || p < 0 || ent < 0 || u16(a, o) !== 0x2000 || u16(a, o + 2) !== 0x900f || u16(a, o - 0x74) !== 0xb5f0) no();
  const f = C.reservar(montar(COD_VARIO4, { partida: B + p, entrenador: B + ent, tope: topeVario(n) }));
  C.poner(null, B + o, blThumb(B + o, C.reservar(montar('08b5 281c 11a9 {f} 08bd', { f })))); // push {r3,lr}; movs r0,r5 (el Pokémon); add r1,sp,#0x44 (su n.º); pop {r3,pc}
}
/** SaveData_GetTrainerInfo: los datos del jugador dentro de la partida */
function entrenador4(a, p, B) {
  let ent = -1; for (let i = 0; i + 12 <= a.length; i += 2) if (u16(a, i) === 0xb508 && u16(a, i + 2) === 0x2101 && u16(a, i + 8) === 0x1d00 && u16(a, i + 10) === 0xbd08) { let v; try { v = destino(a, i + 4, B); } catch { continue; } if (v === B + p + 0x18) { if (ent >= 0) return -1; ent = i; } }
  return ent;
}

// ---- Límite de nivel: tabla { primer tope, cuántos, … { tipo, tope siguiente, 3 números } }
const TAM_NIVEL = COD => COD.trim().split(/\s+/).reduce((n, p) => n + ('{<'.includes(p[0]) ? 4 : 2), 0);
/** v1.77: en HeartGold y SoulSilver, la Guardería está en el arm9 y no en la parte del mapa */
const enCampo = C => (C.juego === 'hgss' ? { d: C.arm9(), ram: C.base9, id: null } : { ...C.overlay(jg(C).campo), id: jg(C).campo });
// v1.78: allí las marcas de entrenador vencido se piden con la partida y no con el mapa (mov r0,sp → ldr r0,[sp,#12]; mov r0,r5 → ldr r0,[r5,#12]), y
// no se apunta a los de la Casa Entrenador (tipo 0x2000), cuyos números no son de esta lista
const codNivel = C => (C.juego === 'hgss' ? COD.nivel.replaceAll('6846', '0398') : COD.nivel), codVolver = C => (C.juego === 'hgss' ? COD.volverHG : COD.volver);
function tablaNivel(a9, ov16) {
  const o = sitio(ov16.d, 'nvCombate'); if (o < 0) return null;
  const f = destino(ov16.d, o, ov16.ram); if (!propio(f)) return null;
  const p = aOffset9(a9, f); if (p == null) return null;
  const t = u32(a9, p + TAM_NIVEL(COD.nivel) - 4), q = aOffset9(a9, t);
  return q == null ? null : { q, n: a9[q + 1] };
}
function leerNivel4({ a9, ov16 }) {
  const t = tablaNivel(a9, ov16); if (!t) return null;
  const topes = [a9[t.q], ...Array.from({ length: t.n }, (_, k) => a9[t.q + 3 + k * 8])];
  return { caps: topes.slice(0, -1), final: topes.at(-1) };
}
/** hitos: hitosParaRom(...). Devuelve true si ha cambiado algo */
export function escribirNivel4(C, hitos, final) {
  const a = C.arm9(), ov16 = C.overlay(jg(C).combate), B = C.base9, t = [hitos[0].tope, hitos.length];
  hitos.forEach((h, k) => { const s = hitos[k + 1]?.tope ?? final; t.push(h.tipo, s); const n = h.tipo === 1 ? [h.numero, 0, 0] : [0, 1, 2].map(j => h.indices[j] ?? 0); for (const v of n) t.push(v & 255, v >> 8); });
  const ya = tablaNivel(a, ov16);
  if (ya) {
    if (ya.n !== hitos.length) throw new Error('la ROM lleva otra lista de combates');
    if (t.every((v, k) => a[ya.q + k] === v)) return false;
    C.poner(null, B + ya.q, t); return true;
  }
  const busca = (d, k) => { const o = sitio(d, k); if (o < 0) throw new Error('no se reconoce esa parte del juego'); return o; };
  const campo = enCampo(C), p = busca(a, 'partida'), v = busca(a, 'vencido'), w = busca(a, 'volver'), o1 = busca(a, 'nvObjeto'), o2 = busca(campo.d, 'nvGuarderia'), o3 = busca(ov16.d, 'nvCombate'), med = busca(ov16.d, 'obediencia') - 6;
  let ent = -1; for (let i = 0; i + 12 <= a.length; i += 2) if (u16(a, i) === 0xb508 && u16(a, i + 2) === 0x2101 && u16(a, i + 8) === 0x1d00 && u16(a, i + 10) === 0xbd08) { try { if (destino(a, i + 4, B) === B + p + 0x18) { if (ent >= 0) throw 0; ent = i; } } catch (e) { if (e === 0) throw new Error('no se reconoce esa parte del juego'); } }
  let llama = -1; for (let i = 0; i + 4 <= a.length; i += 2) if (u16(a, i) >> 11 === 0x1e && u16(a, i + 2) >> 11 === 0x1f && destino(a, i, B) === B + w) { if (llama >= 0) throw new Error('no se reconoce esa parte del juego'); llama = i; }
  const valor = destino(a, o1, B);
  if (ent < 0 || llama < 0 || destino(campo.d, o2, campo.ram) !== valor || destino(ov16.d, o3, ov16.ram) !== valor) throw new Error('no se reconoce esa parte del juego');
  const tabla = C.reservar(t), f = C.reservar(montar(codNivel(C), { valor, partida: B + p, entrenador: B + ent, medallas: destino(ov16.d, med, ov16.ram), derrotado: B + v, tabla }));
  const g = C.reservar(montar(codVolver(C), { original: B + w, marcar: B + v + (C.juego === 'hgss' ? 24 : 28) }));
  C.poner(null, B + llama, blThumb(B + llama, g));
  C.poner(null, B + o1, blThumb(B + o1, f)); C.poner(campo.id, campo.ram + o2, blThumb(campo.ram + o2, f)); C.poner(jg(C).combate, ov16.ram + o3, blThumb(ov16.ram + o3, f));
  return true;
}
/** v1.81: HeartGold y SoulSilver con los objetos de evento: el Pokémon que abre el paso a Rayquaza es el que haya en la Torre Oculta (s: su
 *  número), también si se ha cambiado. El juego compara con el número guardado (el de HeartGold) y con el siguiente (SoulSilver) */
export function torreHG(C, s, soul) {
  const { d, ram } = C.overlay(jg(C).campo), r = sitio(d, 'torre'), v = soul ? s - 1 : s;
  if (r < 0 || u16(d, r) !== 0x2d00) throw new Error('no se reconoce esa parte del juego');
  if (u32(d, r + 24) === v) return false;
  C.poner(jg(C).campo, ram + r + 24, [v & 255, v >> 8, 0, 0]);
  return true;
}
/** Jardín Trofeo: el juego sortea hasta que sale un Pokémon distinto de los dos anteriores; con menos de tres especies en la lista no
 *  acabaría nunca (el juego se cuelga). Quita esa repetición. true si lo ha cambiado (v1.61) */
export function sinBucleTrofeo(C) {
  const { d, ram } = C.overlay(jg(C).repel), o = sitio(d, 'trofeo');
  if (o < 0) { if (unico(d, 'a800 2058 8642 c046 8742 c046 0098 291c') >= 0) return false; throw new Error('no se reconoce esa parte del juego'); }
  C.poner(jg(C).repel, ram + o, [0xc0, 0x46]); C.poner(jg(C).repel, ram + o + 4, [0xc0, 0x46]);
  return true;
}

/** v1.68 (fallo visto por el usuario): sin ningún Pokémon todavía, usar o dar un objeto que se elige sobre un Pokémon dejaba el juego en
 *  negro, porque la pantalla del equipo no admite un equipo vacío. En el juego original no se llega a tener ninguno tan pronto; con la
 *  mochila al empezar, sí. Ahora sale el mensaje de siempre («no es el momento»). true si lo ha cambiado */
const conEquipo = C => [1, 6, 8, 20, ...(jg(C).usos > 24 ? [jg(C).usos > 28 ? 28 : 24] : []), jg(C).usos + 1]; // curación (y Caramelo Raro), MT, bayas, piedras, Gracídea (solo Platino) y Recordador
export function sinEquipo4(C) {
  const no = () => { throw new Error('no se reconoce esa parte del juego'); }, B = C.base9, a = C.arm9(), T = o => destino(a, o, B);
  const u = sitio(a, 'usos'), p = sitio(a, 'partida'), q2 = sitio(a, 'busca'), m = C.overlay(jg(C).mochila), us = sitio(m.d, 'usarObj');
  if (u < 0 || p < 0 || q2 < 0 || us < 0) no();
  const t0 = u32(a, u), t = aOffset9(a, t0), n = propio(t0) ? jg(C).usos + 2 : jg(C).usos, acc = [];
  if (t == null) no();
  if (propio(u32(a, t + 20))) { // ya está; si el Recordador se añade en un hack posterior, le falta a él (v1.79)
    const k = t + (jg(C).usos + 1) * 12 + 8;
    if (n === jg(C).usos || u32(a, k)) return false;
    C.poner(null, B + k, le32(u32(a, t + 20))); return true;
  }
  if (conEquipo(C).some(k => k !== 8 && k < jg(C).usos && u32(a, t + k * 12 + 8))) no();
  for (let i = 0; i + 48 <= m.d.length; i += 4) if ([0, 1, 2, 3, 4].every(k => u32(m.d, i + k * 4) === m.ram + us + 1)) acc.push(i);
  if (acc.length !== 1) no();
  const tab = B + p + 0x18, equipo = parte4(a, 2, tab), dar = u32(m.d, acc[0] + 32); if (equipo < 0 || !(dar & 1) || dar <= m.ram || dar >= m.ram + m.d.length) no();
  const hay = C.reservar(montar(COD.hay, { partida: B + p, equipo: B + equipo, cuantos: T(q2 - 8) })), puede = C.reservar(montar(COD.puede, { hay }));
  const f = C.reservar(C.juego === 'hgss' ? montar(COD.darHG, { hay, boton: destino(m.d, us + 8, m.ram), cursor: destino(m.d, us + 14, m.ram), error: m.ram + us + 0x42 + 1, dar })
    : montar(COD.dar, { hay, cerrar: destino(m.d, us + 6, m.ram) + 1, error: m.ram + us + 0x3a + 1, dar }));
  for (const k of conEquipo(C)) if (k < n) C.poner(null, B + aOffset9(C.arm9(), t0) + k * 12 + 8, le32(puede + 1));
  C.poner(jg(C).mochila, m.ram + acc[0] + 32, le32(f + 1));
  return true;
}
const le32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24];

/** Marca al final del guion propio: qué objetos usa y lo que cuesta el Recordador */
function leerMarca(g) {
  const o = (g?.length ?? 0) - 12; if (o < 0 || MARCA.some((b, k) => g[o + k] !== b)) return null;
  return { que: g[o + 5], tipo: g[o + 6], valor: u32(g, o + 8) };
}
/** Plantilla de código (tools/ds/tpl.py): pares hex; {x} es un salto a refs.x y <x> su dirección. Devuelve dir → bytes */
const montar = (s, refs) => d => {
  const b = [];
  for (const p of s.trim().split(/\s+/)) {
    if (p[0] === '{') b.push(...blThumb(d + b.length, refs[p.slice(1, -1)]));
    else if (p[0] === '<') { const v = refs[p.slice(1, -1)]; b.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24); }
    else b.push(...p.match(/../g).map(x => parseInt(x, 16)));
  }
  return b;
};
// El tope vigente: la misma rutina del límite, sin comparar con el nivel
const COD_TOPE = C => codNivel(C).replace('{valor} 041c', 'c046 c046 c046').replace('8442 00d3 6424 201c', 'c046 c046 c046 c046');
/** v1.63: la experiencia que se suma de golpe no pasa de la del nivel tope. Con la rutina del límite ya puesta. true si cambia algo */
export function taparExperiencia4(C) {
  const a = C.arm9(), B = C.base9, cam = enCampo(C), com = C.overlay(jg(C).combate);
  const T = { com: [com, jg(C).combate, sitio(com.d, 'expCombate')], gua: [cam, cam.id, sitio(cam.d, 'expGuarderia')], caja: [cam, cam.id, sitio(cam.d, 'expCaja')] };
  if (Object.values(T).some(([, , o]) => o < 0)) throw new Error('no se reconoce el reparto de experiencia');
  const des = Object.fromEntries(Object.entries(T).map(([k, [ov, , o]]) => [k, destino(ov.d, o, ov.ram)]));
  if (Object.values(des).every(propio)) return false;
  if (Object.values(des).some(propio) || des.com !== des.gua) throw new Error('no se reconoce el reparto de experiencia');
  const o3 = sitio(com.d, 'nvCombate'), f = o3 < 0 ? 0 : destino(com.d, o3, com.ram), p = propio(f) ? aOffset9(a, f) : null, nv = sitio(a, 'expNivel');
  if (p == null || nv < 0) throw new Error('falta el límite de nivel');
  const refs = {}; let o = p; // las direcciones que usa la rutina del límite, tal como quedaron en la ROM
  for (const t of COD.nivel.trim().split(/\s+/)) { if (t[0] === '{') refs[t.slice(1, -1)] = destino(a, o, f - p); else if (t[0] === '<') refs[t.slice(1, -1)] = u32(a, o); o += '{<'.includes(t[0]) ? 4 : 2; }
  const base = destino(a, nv, B), leeCaja = destino(cam.d, T.caja[2] - 16, cam.ram);
  const tope = C.reservar(montar(COD_TOPE(C), refs));
  const tMon = C.reservar(montar(COD.tapa, { tope, leer: refs.valor, base, poner: des.com })), tCaja = C.reservar(montar(COD.tapa, { tope, leer: leeCaja, base, poner: des.caja }));
  for (const [k, x] of [['com', tMon], ['gua', tMon], ['caja', tCaja]]) { const [ov, id, q] = T[k]; C.poner(id, ov.ram + q, blThumb(ov.ram + q, x)); }
  return true;
}
const COD = {
  // v1.68: compilado de tools/asm4/ivev.c
  ivLeer: 'f0b5 03af 85b0 0192 0091 0290 0024 4625 1048 0830 0390 0494 029e 3000 2900 049a {valor} 0399 4919 4d39 0870 2900 3939 3000 049a {valor} 0399 0853 6d1c a41c 0c2c ead1 0298 0099 019a {valor} 05b0 f0bd c046 <datos>',
  ivPinta: 'f0b5 03af 8db0 6349 0790 425c 9120 8000 0023 052a 03d3 5b1c 521f 042a fbd8 0799 0818 0190 5042 0290 5842 0390 081d 0490 0f25 0692 0593 2800 0f38 0228 20b4 10bc 00d8 6c1c 112d 00d1 1424 9342 5248 0ad0 0398 4019 0f28 5148 05d0 0298 4019 0f28 4f48 00d0 4c48 0890 2001 0499 0818 0026 3100 {llenar} 0096 2200 5f32 0798 2100 089b {texto} 059b 069a 6d1c 142d d2d1 0896 9d20 8000 0799 0c18 4248 0078 0690 0d20 c543 2900 09a8 4018 6218 d289 c281 891c f8d1 0698 0028 089e 0596 1fd0 0021 0591 0121 0822 374b 0128 01d1 5b5c 00e0 9b5a 4e1e 01d1 0593 0ce0 0429 01d0 3000 00e0 0620 032e 02b4 40bc 00d3 0600 7000 2352 0698 921c 491c 0729 089e e3d1 0798 2430 3100 {llenar} 0698 0096 2649 0028 01d0 4218 00e0 6d22 0221 079e 3000 1e4b {texto} 3000 {dibujar} 0698 0028 20d0 0198 0068 0890 0026 3100 {llenar} 0096 7821 0323 079e 3000 059a {numero} 8120 4202 0123 3000 089e 3100 {cadena} 3000 {copiar} 6019 09a9 4919 c989 c181 ad1c f8d1 0698 0c49 4018 c11c 079c 2000 {pie} 8d20 8000 2118 2000 {boton} 0db0 f0bd c046 8302 0000 000e 0f00 000f 0500 000f 0300 <datos> <titulo>',
  ivTecla: 'd0b5 02af 0400 0f48 205c 0228 09d1 0f48 0068 c007 11d0 0c48 0178 0129 05d8 491c 04e0 0948 0021 0170 07e0 0021 0170 0848 {sonido} 2000 {pinta} 2000 {toque} d0bd c046 <pagina> <datos> <teclas> dd05 0000',
  ivPintaHG: 'f0b5 03af 8bb0 8921 8900 4118 0191 8968 897c 0391 0229 03d1 3b49 0025 0d70 01e0 3949 0d78 9521 8900 0490 4318 0d20 c443 2000 07a9 0918 1a18 d289 ca81 801c f8d1 0020 002d 0290 0690 0593 1fd0 0020 0690 0120 0821 2c4e 012d 01d1 335c 00e0 735a 421e 01d1 0693 0de0 0428 01d0 1600 00e0 0626 032a 01b4 04bc 00d3 3200 5200 059e b352 214e 891c 401c 0728 e4d1 0498 2430 029e 3100 {llenar} 0096 0398 0228 02d0 1a48 2a18 00e0 6d22 2e00 0221 184b 049d 2800 {texto} 2800 {dibujar} 002e 059e 20d0 0198 0068 0390 0021 0291 {llenar} 0298 0090 7821 0323 2800 069a {numero} 8120 4202 0223 2800 039d 2900 {cadena} 2800 {copiar} 3019 07a9 0919 c989 c181 a41c f8d1 0bb0 f0bd <datos> <titulo> 000f 0e00',
  ivTeclaHG: 'd0b5 02af 0400 0f48 205c 0128 09d1 0f48 0068 4005 11d5 0c48 0178 0129 05d8 491c 04e0 0948 0021 0170 07e0 0021 0170 0848 {sonido} 2000 {pinta} 2000 {toque} d0bd c046 bc07 0000 <datos> <teclas> dd05 0000',
  mo: 'f8b5 1ca1 0022 5300 cb5a 8342 04d0 0132 082a f8db ff20 f8bd 144d ad18 {partida} 061c {mochila} 1249 4018 6422 0188 a942 03d0 0430 013a f9d1 ece7 301c {equipo} 051c {cuantos} 071c 0024 bc42 e2da 281c 211c {pokemon} 4c21 0022 {valor} 0028 01d0 0134 f1e7 201c f8bd c046 a401 0000 5c03 0000',
  doble: '70b5 061c 0468 0d9d 012c 09d1 0221 0d42 06d0 7068 {vivos} 0228 01da 0221 8d43 211c 281c 70bd',
  nivel: 'f8b5 84b0 {valor} 041c {partida} 0390 {entrenador} {medallas} 061c 1a4d 6f78 002f 28d0 013f f800 0230 2818 0090 0178 0129 03d1 4188 8e42 1ad2 f1e7 4188 0029 04d0 6846 {derrotado} 0028 11d1 0098 8188 0029 04d0 6846 {derrotado} 0028 08d1 0098 c188 0029 dcd0 6846 {derrotado} 0028 d7d0 0098 4078 00e0 2878 8442 00d3 6424 201c 04b0 f8bd c046 <tabla>',
  tapa: 'f8b5 0446 1646 {tope} 0546 642d 14d2 2046 0521 0022 {leer} 2946 {base} 0746 3068 b842 08d9 2046 0821 0022 {leer} b842 00d2 3846 3060 2046 0821 3246 {poner} f8bd',
  volver: 'f8b5 041c 0d1c {original} 2068 0121 0842 11d0 8421 0842 0ed1 6069 0128 0bd1 e169 0029 02d0 281c {marcar} 616a 0029 02d0 281c {marcar} f8bd',
  volverHG: 'f8b5 041c 0d1c {original} 2068 0121 0842 13d0 8421 0842 10d1 810b 0ed2 6069 0128 0bd1 e169 0029 02d0 e868 {marcar} 616a 0029 02d0 e868 {marcar} f8bd',
  repelHG: '38b5 041c 4f29 02d0 {original} 38bd 1a20 8001 0021 2152 201c {datos} {contador} 0178 084d ff22 ff29 01d1 0022 6d1c 0270 0548 {sonido} 2f20 0001 2058 291c {frase} 38bd <texto> <tono>',
  hay: '08b5 {partida} {equipo} {cuantos} 08bd',
  puede: '08b5 {hay} 0028 01d0 0020 08bd 0020 c043 08bd',
  dar: '18b5 81b0 041c {hay} 0028 06d1 201c 054b 9847 0023 db43 0448 0047 201c 044b 9847 01b0 18bd c046 <cerrar> <error> <dar>',
  darHG: '18b5 81b0 041c {hay} 0028 0ad1 201c 0021 {boton} 201c {cursor} 0023 db43 0348 0047 201c 034b 9847 01b0 18bd c046 <error> <dar>', // v1.77
  vida: 'f0b5 85b0 0290 0391 0492 1c1c 0a98 0090 0b98 0190 0298 4509 0235 0026 f643 0298 0399 049a 231c {paso} 411c 02d0 061c 013d f4d1 301c 05b0 f0bd',
  equipo: '08b5 281c {mo} 08bd',
  orden: '10b5 281c {mo} 011c ff29 00d1 0621 0298 002f 10bd',
  menu: '014a 024b 1847 c046 <guion> <abrir>',
  campo: '08b5 0249 {campo} 0020 08bd <guion>',
  campoHG: '08b5 0068 0249 0022 {campo} 0020 08bd <guion>', // v1.79: allí se pide con el mapa, el número y el personaje de delante (ninguno)
};
/** Función «dame la parte N de la partida»: ldr r3; movs r1,#N; bx r3 */
function parte4(a, n, tabla) {
  let r = -1;
  for (let i = 0; i + 12 <= a.length; i += 4) if (u16(a, i) === 0x4b01 && u16(a, i + 2) === (0x2100 | n) && u16(a, i + 4) === 0x4718 && u32(a, i + 8) === tabla + 1) { if (r >= 0) return -1; r = i; }
  return r;
}

// ---- Guion propio: 9900 cura al equipo, 9901 recuerda un movimiento
const RES = 0x800c, QUIEN = 0x8005;
// v1.79: número de cada orden de los guiones en Platino, Diamante y Perla, y en HeartGold y SoulSilver
const ORDEN = { poner: 40, decirVar: 45, fin: [49, 52, 97, 2], fundido: 188, espera: 189, curar: 334, nota: 1166, dinero: 113, cobrar: 112, tiene: 126, quitar: 124, equipo: 401, elegido: 403, volver: 161, especie: 408, puede: 543, recordar: 545, resultado: 547 };
const ORDEN_HG = { poner: 41, decirVar: 46, fin: [50, 53, 97, 2], fundido: 174, espera: 175, curar: 282, nota: 1183, dinero: 112, cobrar: 111, tiene: 128, quitar: 126, equipo: 349, elegido: 351, volver: 150, especie: 354, puede: 466, recordar: 467, resultado: 469 };
function guionPropio(que, coste, T, O) {
  const b = [], marcas = {}, saltos = [], h = (...v) => { for (const x of v) b.push(x & 255, (x >> 8) & 255); }, d = v => h(v & 0xffff, v >>> 16);
  const en = n => { marcas[n] = b.length; }, si = (va, val, n) => { h(17, va, val, 28); b.push(1); saltos.push([b.length, n]); d(0); };
  const decir = i => { if (i < 256) { h(44); b.push(i); } else { h(O.poner, 0x8004, i, O.decirVar, 0x8004); } }, fin = () => h(...O.fin), fundido = t => h(O.fundido, 6, 1, t, 0, O.espera);
  saltos.push([0, 'cura'], [4, 'rec']); d(0); d(0); h(0xfd13);
  en('cura'); h(96, O.curar, 78, O.nota); decir(T.curado); h(79); fin();
  en('rec'); h(96);
  if (coste.tipo === 'dinero') { h(O.dinero, RES); d(coste.cantidad); si(RES, 0, 'pobre'); }
  if (coste.tipo === 'objeto') { h(O.tiene, coste.ix, 1, RES); si(RES, 0, 'pobre'); }
  fundido(0); h(O.equipo, O.elegido, QUIEN, O.volver); fundido(1);
  si(QUIEN, 0xff, 'nada'); h(O.especie, QUIEN, RES); si(RES, 0, 'huevo'); h(O.puede, RES, QUIEN); si(RES, 0, 'ninguno');
  fundido(0); h(O.recordar, QUIEN, O.resultado, RES, O.volver); fundido(1); si(RES, 0xff, 'nada');
  if (coste.tipo === 'dinero') { h(O.cobrar); d(coste.cantidad); }
  if (coste.tipo === 'objeto') h(O.quitar, coste.ix, 1, RES);
  en('nada'); h(97, 2);
  for (const [n, t] of [['pobre', T.pobre], ['huevo', T.huevo], ['ninguno', T.ninguno]]) if (t != null) { en(n); decir(t); fin(); }
  for (const [o, n] of saltos) { const v = marcas[n] - o - 4; for (let k = 0; k < 4; k++) b[o + k] = (v >> (8 * k)) & 255; }
  while (b.length % 4) b.push(0);
  const v = coste.tipo === 'dinero' ? coste.cantidad : coste.tipo === 'objeto' ? coste.ix : 0;
  return Uint8Array.from([...b, ...MARCA, que, coste.tipo === 'dinero' ? 1 : coste.tipo === 'objeto' ? 2 : 0, 0, v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24]);
}

const texto = s => { const r = []; s.split('\n').forEach((l, k) => { if (k) r.push(0xe000); l.split('₽').forEach((x, j) => { if (j) r.push(0x1a8); const c = codificar4(x); if (!c) throw new Error('hay letras que el juego no tiene'); r.push(...c); }); }); return [...r, 0xffff]; };

/** ctx: { C, textos: { banco, poner }, datos: registros de objetos, guion: { leer, poner }, ixDe: id → número }.
 *  quiere/base: { texto: true… }. Devuelve { cambios, noAplicados, objetos, tocaTextos, tocaGuion } */
export function escribirParches4({ C, textos, datos, guion, ixDe, nombreDe }, quiere, base) {
  const cambios = [], noAplicados = []; let tocaTextos = false, objetos = false, tocaGuion = false;
  const tabla = () => { const t = tablaObjetos4(C.arm9()); if (t < 0) throw new Error('no se reconoce la tabla de objetos'); return t; };
  const datosObjeto = ix => datos[u16(C.arm9(), tabla() + ix * 8)];
  const q = quiere ?? {}, b = base ?? {};
  for (const k of Object.keys(b)) if (b[k] && !q[k] && NOMBRES4[k]) noAplicados.push(`${NOMBRES4[k]}: la ROM base ya lo lleva y no se puede quitar; se mantiene.`);
  const nuevo = k => q[k] && !b[k], fallo = new Set();
  const hacer = (k, f) => { if (!nuevo(k)) return; try { f(); cambios.push(NOMBRES4[k]); } catch (e) { fallo.add(k); noAplicados.push(`${NOMBRES4[k]}: ${e.message}.`); } };
  const busca = (d, k) => { const o = sitio(d, k); if (o < 0) throw new Error('no se reconoce esa parte del juego'); return o; };
  const B = C.base9, bolsillo = ix => (u16(datosObjeto(ix), 8) >> 7) & 15;

  // v1.78: HeartGold y SoulSilver gastan el repelente de otra manera (primero se elige la frase y luego se descuentan los usados)
  function repelenteHG() {
    const m = C.overlay(jg(C).mochila), p = C.overlay(jg(C).repel), o = busca(m.d, 'usar'), g = destino(m.d, o, m.ram) - m.ram, s = busca(p.d, 'pasos'), r = datosObjeto(REPELENTE), T = n => destino(m.d, g + n, m.ram);
    if (u16(m.d, g) !== 0xb538 || u16(m.d, g + 0x12) !== 0x201a || u16(m.d, g + 0x46) !== 0x3881 || u16(m.d, g + 0x52) !== 0x213e) throw new Error('no se reconoce esa parte del juego');
    const t = abrirTextos4(textos.banco(jg(C).textos.mochila)), n = t.l.length;
    t.l.push(texto('Repelente encendido. No se gasta:\núsalo otra vez para apagarlo.'), texto('Repelente apagado.'));
    const dir = C.reservar(montar(COD.repelHG, { original: m.ram + g, datos: T(6), contador: destino(p.d, s - 4, p.ram), sonido: T(0x48), frase: T(0x54), texto: n, tono: 0x1a * 64 - 0x81 }));
    C.poner(jg(C).mochila, m.ram + o, blThumb(m.ram + o, dir));
    C.poner(jg(C).repel, p.ram + s, [0x01, 0x78, 0x49, 0x1e, 0xfe, 0x29, 0x0a, 0xd2, 0x01, 0x70]);
    textos.poner(jg(C).textos.mochila, cerrarTextos4(t)); claveRepelente(r);
  }
  // v1.79: X en la página «Características»: características → IV → EV. La naturaleza ya la pinta el juego
  function ivevHG() {
    const a = C.arm9(), pg = busca(a, 'ivPaginaHG'), te = busca(a, 'ivTeclaHG'), le = busca(a, 'ivLeer'), tx = busca(a, 'ivTextoHG'), T = o => destino(a, o, B), dib = T(pg), d = dib - B;
    // cadena(…, 1) justo después de numero(…, 3), y ventana del título, tras los cinco rótulos
    if (u16(a, d) !== 0xb538 || u16(a, d + 2) !== 0xb086 || u16(a, d + 0x14e) !== 0x2303 || u16(a, d + 0x160) !== 0x2301 || u16(a, te - 0x18) !== 0x480b || u16(a, d + 0x54) !== 0x3024 || T(d + 0xe) !== B + tx - 0x58) throw new Error('no se reconoce esa parte del juego');
    const t = abrirTextos4(textos.banco(jg(C).textos.datos)), n = t.l.length;
    t.l.push(texto('CARACT. (X)'), texto('IV (X)'), texto('EV (X)'));
    const refs = { datos: C.reservar(new Array(20).fill(0)), titulo: n, teclas: u32(a, te + 10) + 0x48, sonido: T(te - 0x16), valor: T(le), toque: T(te),
      dibujar: dib, copiar: T(d + 0x56), llenar: T(d + 0xa6), numero: T(d + 0x150), cadena: T(d + 0x162), texto: B + tx };
    refs.pinta = C.reservar(montar(COD.ivPintaHG, refs));
    const f1 = C.reservar(montar(COD.ivTeclaHG, refs)), f2 = C.reservar(montar(COD.ivLeer, refs));
    C.poner(null, B + pg, blThumb(B + pg, refs.pinta)); C.poner(null, B + te, blThumb(B + te, f1)); C.poner(null, B + le, blThumb(B + le, f2));
    textos.poner(jg(C).textos.datos, cerrarTextos4(t)); tocaTextos = true;
  }
  function claveRepelente(r) {
    const td = abrirTextos4(textos.banco(jg(C).textos.desc));
    td.l[REPELENTE] = texto('Repele Pokémon salvajes débiles.\nNo se gasta: úsalo para encenderlo\ny otra vez para apagarlo.');
    textos.poner(jg(C).textos.desc, cerrarTextos4(td)); tocaTextos = true;
    w16(r, 0, 0); // objeto clave: sin precio, no se tira y va a su bolsillo
    w16(r, 8, (u16(r, 8) & 0x1f) | 0x20 | (7 << 7)); objetos = true;
  }

  hacer('texto', () => C.poner(null, B + busca(C.arm9(), 'texto'), [2]));
  hacer('mt', () => { const o = busca(C.arm9(), 'mt'); C.poner(null, B + o + 1, [0xe0]); });
  hacer('obediencia', () => { const { d, ram } = C.overlay(jg(C).combate), o = busca(d, 'obediencia'); C.poner(jg(C).combate, ram + o, [0xc0, 0x46]); });
  hacer('caramelo', () => {
    const o = busca(C.arm9(), 'caramelo'), quitar = destino(C.arm9(), o, B);
    // push {r3,lr}; cmp r1,#50; beq fin; bl quitar; fin: pop {r3,pc}
    const dir = C.reservar(d => [0x08, 0xb5, CARAMELO, 0x29, 0x01, 0xd0, ...blThumb(d + 6, quitar), 0x08, 0xbd]);
    C.poner(null, B + o, blThumb(B + o, dir));
  });
  hacer('repelente', () => {
    if (C.juego === 'hgss') { repelenteHG(); return; }
    const m = C.overlay(jg(C).mochila), p = C.overlay(jg(C).repel), o = busca(m.d, 'usar'), g = busca(m.d, 'gastar'), s = busca(p.d, 'pasos'), r = datosObjeto(REPELENTE);
    const T = n => destino(m.d, g + n, m.ram);
    if (destino(m.d, o, m.ram) !== m.ram + g) throw new Error('no se reconoce esa parte del juego');
    const especial = T(6), sonido = T(0x46), frase = T(0x52), contador = destino(p.d, s - 4, p.ram), lit = u32(m.d, ((g + 0x12 + 4) & ~3) + m.d[g + 0x12] * 4);
    const t = abrirTextos4(textos.banco(jg(C).textos.mochila)), n = t.l.length;
    if (n > 250) throw new Error('no caben más textos en la mochila');
    t.l.push(texto('Repelente encendido. No se gasta:\núsalo otra vez para apagarlo.'), texto('Repelente apagado.'));
    const dir = C.reservar(d => [
      0x38, 0xb5, 0x04, 0x1c, REPELENTE, 0x29, 0x02, 0xd0, ...blThumb(d + 8, m.ram + g), 0x38, 0xbd, // los demás repelentes, como siempre
      ...blThumb(d + 0x0e, especial), ...blThumb(d + 0x12, contador), 0x01, 0x78, n, 0x25, SUPER_ENCENDIDO, 0x22, SUPER_ENCENDIDO, 0x29, 0x01, 0xd1, 0x00, 0x22, 0x6d, 0x1c, 0x02, 0x70,
      0x07, 0x49, 0x00, 0x22, 0x62, 0x52, 0x06, 0x20, 0x00, 0x02, ...blThumb(d + 0x30, sonido), 0x45, 0x20, 0x80, 0x00, 0x20, 0x58, 0x29, 0x1c, ...blThumb(d + 0x3c, frase), 0x38, 0xbd,
      0xc0, 0x46, lit & 255, (lit >> 8) & 255, (lit >> 16) & 255, lit >>> 24]);
    C.poner(jg(C).mochila, m.ram + o, blThumb(m.ram + o, dir));
    // ldrb r1,[r0]; subs r1,#1; cmp r1,#0xfe; bhs fin; strb r1,[r0]: ni sin repelente (0) ni encendido (255) cuentan pasos
    C.poner(jg(C).repel, p.ram + s, [0x01, 0x78, 0x49, 0x1e, 0xfe, 0x29, 0x0b, 0xd2, 0x01, 0x70]);
    textos.poner(jg(C).textos.mochila, cerrarTextos4(t));
    claveRepelente(r);
  });
  hacer('mo', () => {
    const a = C.arm9(), q1 = busca(a, 'quien'), q2 = busca(a, 'busca'), p = busca(a, 'partida'), tab = B + p + 0x18, mo = localizarMT4(a), T = o => destino(a, o, B);
    const bolsa = parte4(a, 3, tab), equipo = parte4(a, 2, tab);
    if (bolsa < 0 || equipo < 0 || mo < 0) throw new Error('no se reconoce esa parte del juego');
    if (u16(a, q1) !== 0x20ff || u16(a, q1 + 2) !== 0xbdf8 || u16(a, q1 + 4)) throw new Error('no se reconoce esa parte del juego');
    if (u16(a, q2) !== 0x491d || u16(a, q2 + 2) !== 0x9800 || T(q2 + 14) !== B + equipo) throw new Error('no se reconoce esa parte del juego');
    const lista = Array.from(a.subarray(mo + 184, mo + 200)), refs = { partida: B + p, mochila: B + bolsa, equipo: B + equipo, cuantos: T(q2 - 8), pokemon: T(q2 + 20), valor: T(q2 + 30) };
    refs.mo = C.reservar(d => [...montar(COD.mo, refs)(d), ...lista]);
    const f1 = C.reservar(montar(COD.equipo, refs)), f2 = C.reservar(montar(COD.orden, refs));
    C.poner(null, B + q1, [...blThumb(B + q1, f1), 0xf8, 0xbd]);
    C.poner(null, B + q2, blThumb(B + q2, f2));
  });
  // si el entrenador es de combate doble y solo te queda un Pokémon que pueda luchar, el combate pasa a individual
  hacer('dobles', () => {
    const o = busca(C.arm9(), 'doble'), vivos = B + busca(C.arm9(), 'vivos'), f = C.reservar(montar(COD.doble, { vivos }));
    C.poner(null, B + o, blThumb(B + o, f));
  });
  hacer('tickets', () => {
    const o = busca(C.arm9(), 'evento'); // movs r0,#1; bx lr
    if (C.juego === 'hgss') { // v1.81
      const e = busca(C.arm9(), 'escena'), s = busca(C.arm9(), 'shaymin'), t = C.overlay(jg(C).campo), r = busca(t.d, 'torre');
      if (u16(C.arm9(), e) !== 0xd101 || u16(C.arm9(), s) !== 0xd102 || u16(t.d, r) !== 0x2d03) throw new Error('no se reconoce esa parte del juego');
      C.poner(null, B + e, [0x01, 0xe0]); C.poner(null, B + s, [0xc0, 0x46]);
      C.poner(jg(C).campo, t.ram + r, [0x00, 0x2d, 0x02, 0xd0]); // cmp r5,#0; beq
    }
    C.poner(null, B + o, [1, 0x20, 0x70, 0x47]);
  });
  // v1.64: la barra de vida da varios pasos por fotograma (más cuanta más vida); se vacía entera en medio segundo o uno
  hacer('vida', () => { const { d, ram } = C.overlay(jg(C).combate), o = busca(d, 'vida'), f = C.reservar(montar(COD.vida, { paso: destino(d, o, ram) })); C.poner(jg(C).combate, ram + o, blThumb(ram + o, f)); });
  hacer('miel', () => { const { d, ram } = C.overlay(jg(C).campo), o = busca(d, 'miel'); if (u16(d, o) !== 1080) throw new Error('no se reconoce esa parte del juego'); C.poner(jg(C).campo, ram + o, [1440 & 255, 1440 >> 8]); });
  hacer('feebas', () => { const { d, ram } = C.overlay(jg(C).repel), o = busca(d, 'feebas'); if (d[o] !== 0x82) throw new Error('no se reconoce esa parte del juego'); C.poner(jg(C).repel, ram + o, [0x92]); });
  // v1.68: en la página de cualidades, en rojo lo que sube la naturaleza y en azul lo que baja; A pasa a los IV y luego a los EV
  hacer('ivev', () => {
    if (C.juego === 'hgss') { ivevHG(); return; }
    const a = C.arm9(), pg = busca(a, 'ivPagina'), te = busca(a, 'ivTecla'), le = busca(a, 'ivLeer'), pi = busca(a, 'ivPie'), tx = busca(a, 'ivTexto'), T = o => destino(a, o, B), dib = T(pg), d = dib - B;
    if (u16(a, d) !== 0xb538 || u16(a, d + 0x100) !== 0x2303 || u16(a, d + 0x112) !== 0x2301 || u16(a, te - 0xf4) !== 0x4a43 || u16(a, te - 0x110) !== 0x4b49) throw new Error('no se reconoce esa parte del juego');
    const t = abrirTextos4(textos.banco(jg(C).textos.datos)), n = t.l.length; if (n > 250) throw new Error('no caben más textos en esa pantalla');
    t.l.push(texto('IV (0 a 31)'), texto('EV (0 a 255)'), texto('IV'), texto('EV'), texto('Datos'));
    const refs = { datos: C.reservar(new Array(20).fill(0)), titulo: n - 1, teclas: u32(a, ((te - 0xf4 + 4) & ~3) + 0x43 * 4) + 0x48, pagina: u32(a, ((te - 0x110 + 4) & ~3) + 0x49 * 4) - 3, sonido: T(te - 0xa0), valor: T(le), toque: T(te),
      dibujar: dib, copiar: T(d + 8), llenar: T(d + 0x58), numero: T(d + 0x102), cadena: T(d + 0x114), pie: T(pi), boton: T(pi + 22), texto: B + tx };
    refs.pinta = C.reservar(montar(COD.ivPinta, refs));
    const f1 = C.reservar(montar(COD.ivTecla, refs)), f2 = C.reservar(montar(COD.ivLeer, refs));
    C.poner(null, B + pg, blThumb(B + pg, refs.pinta)); C.poner(null, B + te, blThumb(B + te, f1)); C.poner(null, B + le, blThumb(B + le, f2));
    textos.poner(jg(C).textos.datos, cerrarTextos4(t)); tocaTextos = true;
  });
  // v2.03: probabilidad de variocolor; se puede cambiar o quitar después
  if ((q.variocolor ?? null) !== (b.variocolor ?? null)) try {
    escribirVario4(C, q.variocolor); cambios.push(q.variocolor ? `Variocolor: ${textoVario(q.variocolor)}` : 'Variocolor: vuelve la probabilidad del juego');
  } catch (e) { noAplicados.push(`Probabilidad de variocolor: ${e.message}.`); }
  // ---- Botiquín y Recordador
  if (q.botiquin || b.botiquin || q.recordador || b.recordador) try {
    const m0 = leerMarca(guion.leer()), que = (q.botiquin || b.botiquin ? 1 : 0) | (q.recordador || b.recordador ? 2 : 0), c = q.recordador ?? b.recordador;
    const coste = c?.tipo === 'dinero' ? { tipo: 'dinero', cantidad: c.cantidad } : c?.tipo === 'objeto' ? { tipo: 'objeto', ix: ixDe(c.objeto) } : { tipo: 'gratis' };
    if (coste.tipo === 'objeto' && !coste.ix) throw new Error('no se reconoce el objeto que cuesta el Recordador');
    const t = abrirTextos4(textos.banco(jg(C).textos.comun)), poner = s => { const c2 = texto(s), k = t.l.findIndex(x => x.length === c2.length && x.every((v, j) => v === c2[j])); return k >= 0 ? k : t.l.push(c2) - 1; };
    const T = { curado: poner('Tu equipo se ha recuperado del todo.'), huevo: poner('Los Huevos no pueden recordar\nmovimientos.'), ninguno: poner('Ese Pokémon no tiene ningún movimiento\nque recordar.') };
    if (coste.tipo !== 'gratis') T.pobre = poner(coste.tipo === 'dinero' ? `Cada movimiento cuesta ${coste.cantidad} ₽.\nNo tienes suficiente dinero.` : `Para recordar hace falta un objeto:\n${nombreDe(c.objeto)}. No te queda ninguno.`);
    const g = guionPropio(que, coste, T, C.juego === 'hgss' ? ORDEN_HG : ORDEN), antes = guion.leer();
    if (!(g.length === antes.length && g.every((v, k) => v === antes[k]))) {
      if (!m0) { // la primera vez: la tabla de usos con dos entradas más
        const a = C.arm9(), u = busca(a, 'usos'), men = busca(a, 'menu'), cam = busca(a, 'campo'), t0 = u32(a, u);
        if (u32(a, u + 4) !== t0 + 4 || u32(a, u + 8) !== t0 + 8 || !(t0 > B && t0 - B + jg(C).usos * 12 < a.length)) throw new Error('no se reconoce esa parte del juego');
        const usos = Array.from(a.subarray(t0 - B, t0 - B + jg(C).usos * 12)), p32 = v => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, v >>> 24], f = [];
        for (const n of [0, 1]) f.push([C.reservar(montar(COD.menu, { guion: ID_GUION + n, abrir: B + men + 1 })), C.reservar(montar(C.juego === 'hgss' ? COD.campoHG : COD.campo, { guion: ID_GUION + n, campo: B + cam }))]);
        const nt = C.reservar([...usos, ...f.flatMap(([x, y]) => [...p32(x + 1), ...p32(y + 1), 0, 0, 0, 0])]);
        [0, 4, 8].forEach(k => C.poner(null, B + u + k, p32(nt + k)));
      }
      const descRec = 'Hace que un Pokémon recuerde un\nmovimiento que ha olvidado.\n' + (coste.tipo === 'dinero' ? `Cada vez cuesta ${coste.cantidad} ₽.` : coste.tipo === 'objeto' ? `Cada vez gasta: ${nombreDe(c.objeto)}.` : 'No se gasta.');
      const describe = (ix, s) => { const z = abrirTextos4(textos.banco(jg(C).textos.desc)); z.l[ix] = texto(s); textos.poner(jg(C).textos.desc, cerrarTextos4(z)); };
      for (const [bit, ix, icono, uso, nom, varios, desc] of [[1, BOTIQUIN4, 464, jg(C).usos, 'Botiquín', 'Botiquines', 'Cura a todo el equipo en cualquier\nsitio. No se gasta.'], [2, RECORDADOR4, 93, jg(C).usos + 1, 'Recordador', 'Recordadores', descRec]]) {
        if (!(que & bit) || (m0?.que ?? 0) & bit) continue;
        const o = tabla() + ix * 8, r = new Uint8Array(datos[1].length); r[10] = uso; // sin precio, no se tira, se puede poner en el botón Y, bolsillo de objetos clave
        w16(r, 8, 0x1f | 0x20 | 0x40 | (7 << 7)); datos.push(r); objetos = true;
        const a = C.arm9(), ic = tabla() + icono * 8, k = datos.length - 1;
        C.poner(null, B + o, [k & 255, k >> 8, ...a.subarray(ic + 2, ic + 6)]);
        for (const [banco, s] of [...jg(C).textos.nombres.map(b => [b, nom]), [jg(C).textos.varios, varios], [jg(C).textos.desc, desc]]) { const z = abrirTextos4(textos.banco(banco)); z.l[ix] = texto(s); textos.poner(banco, cerrarTextos4(z)); }
        cambios.push(NOMBRES4[bit === 1 ? 'botiquin' : 'recordador']);
      }
      if (que & 2 && (m0?.que ?? 0) & 2) { describe(RECORDADOR4, descRec); cambios.push('Coste del Recordador'); }
      textos.poner(jg(C).textos.comun, cerrarTextos4(t)); tocaTextos = true;
      guion.poner(g); tocaGuion = true;
    }
  } catch (e) { fallo.add('botiquin').add('recordador'); noAplicados.push(`Botiquín y Recordador: ${e.message}.`); }
  // ---- Lista completa de la mochila al empezar: lo que piden las mejoras y lo elegido a mano
  try {
    const l = [], tiene = k => b[k] || (q[k] && !fallo.has(k));
    if (tiene('tickets')) for (const ix of jg(C).eventos) l.push([7, ix, 1]);
    if (tiene('repelente')) l.push([7, REPELENTE, 1]);
    if (tiene('botiquin')) l.push([7, BOTIQUIN4, 1]);
    if (tiene('recordador')) l.push([7, RECORDADOR4, 1]);
    if (tiene('caramelo')) l.push([bolsillo(CARAMELO), CARAMELO, 1]);
    for (const { objeto, n } of q.mochila ?? []) { const ix = ixDe(objeto); if (!ix) { noAplicados.push(`Mochila al empezar: no se reconoce ${objeto}.`); continue; } l.push([bolsillo(ix), ix, Math.max(1, Math.min(bolsillo(ix) === 3 ? 99 : 999, n))]); }
    if (darAlEmpezar4(C, aOffset9, l) && JSON.stringify(q.mochila ?? []) !== JSON.stringify(b.mochila ?? [])) cambios.push('Objetos en la mochila al empezar');
  } catch (e) { noAplicados.push(`Objetos en la mochila al empezar: ${e.message}.`); }
  return { cambios, noAplicados, tocaTextos, objetos, tocaGuion };
}
