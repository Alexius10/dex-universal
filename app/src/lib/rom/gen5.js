// Lector de ROMs de Nintendo DS (4.ª y 5.ª generación y sus hacks) -> paquete de datos.
// 4.ª: HeartGold/SoulSilver. 5.ª: Negro/Blanco, Negro 2/Blanco 2.
// Identifica especies, movimientos, habilidades, objetos y tipos por su NOMBRE (no solo por su posición),
// para que sirva también con hacks que añaden contenido o lo reordenan.
import { noAdmitido } from './comprobar.js';
import { calcularHitos, capsDeRom } from '../nivelmax.js';
import { leerRegalos3 } from './regalos3.js';
import { leerRegalos4, OV_ELECCION } from './regalos4.js'; // v1.53
import { leerTutores4, leerTutoresHG, RUTA_TUTORES_HG } from './tutores4.js'; // v1.55; v1.75
import { leerTutores5, OV_TUTORES5 } from './tutores5.js'; // v1.97
import { leerRegalos5B, OV_ELECCION5B, N_REGALOS5B } from './regalos5b.js';
import { RUTA_TIENDAS2, RUTA_CUENTAS2 } from './tiendas5b.js';
import { leerRegalosHG, OV_HG } from './regalos-hg.js'; // v1.75
import { leerRegalos5, OV_ELECCION5 } from './regalos5.js'; // v1.86
import { RUTA_VECINOS5, vecinos5, zonaBosque5 } from './vecinos5.js'; // v1.95
import { RUTA_CLAROS5, claros5, lugaresClaros5, zonasClaros5 } from './claros5.js'; // v1.96
import { leerObjetos5, atributosObjetos5, OV_TIENDAS5, LUGARES5, LUGARES5B } from './objetos5.js'; // v1.86
import { leerEncuentros5, RUTA_TRATOS5, OV_CAMPO5, N_ENCUENTROS5 } from './encuentros5.js'; // v1.87
import { leerEncuentros5B, nEncuentros5B, RUTA_TRATOS5B } from './encuentros5b.js'; // v1.98
import { leerEncuentrosHG, RUTA_TRATOS_HG, N_ENCUENTROS_HG } from './encuentros-hg.js'; // v1.76
import { leerObjetos4, atributosObjetos4 } from './objetos4.js'; // v1.54
import { localizarTutores3, leerTutores3 } from './tutores3.js';
import { leerFrente3 } from './frente3.js';
import { leerFrente4, RUTAS_FRENTE4, conMetro } from './frente4.js'; // v1.62
import { leerPWT5, RUTAS_PWT5, BANCO_PWT5 } from './pwt5.js'; // v2.00
import { leerTorre3 } from './torre3.js';
import { leerParches3 } from './parches3.js';
import { leerParches4, JUEGO4 } from './parches4.js'; // v1.59
import { leerParches5, BW as MEJ_BW, B2 as MEJ_B2 } from './parches5.js'; // v1.88; v1.99: Negro 2 y Blanco 2
import { leerCategorias3 } from './categorias3.js';
import { leerEncuentros4, RUTA_TRATOS4 } from './encuentros4.js';
import { leerEncuentros3, leerCasino3, leerIntercambios3, etiquetar as etiquetarEnc3 } from './encuentros3.js';
import { leerObjetos3, atributosObjetos3 } from './objetos3.js';
import { extraerSprites5 } from './sprites5.js';
import { extraerSprites3 } from './sprites3.js';
import { extraerIconos3 } from './iconos3.js';
import { extraerSprites2 } from './sprites2.js';
import { extraerSprites1 } from './sprites1.js';
import { extraerSprites4 } from './sprites4.js';
import { abrirGB, esGB, familiaGB, leerGB } from './gb.js';
import { abrirGBA, buscarTMCompat, detectarGBA, esGBA, vistaGBA, localizarSalvajes3, leerSalvajes3, nombresMapas3, texto3 } from './gba.js';
import { leerMasivas, OV_MAPA5, OV_MAPA5B } from './masiva5.js';
import { leerEquipo, tamMiembro } from './equipos.js';
import { leerZona5, leerZona4, leerSueltos4, RUTA_SUELTOS4, leerSueltosHG, RUTAS_HG, mapasHGSS, enjambresHGSS, cabecerasMapa4, nombresUnicos, TEMPORADAS } from './zonas.js';
import { abrirNDS, narc, textosGen4, textosGen5, u16 } from './nds.js';

// Formatos de datos por generación
// v1.30: jefes de Esmeralda por número de entrenador (pokeemerald)
const rangoE = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);
const E_RIVAL = new Set([...rangoE(520, 537), 592, 593, 599, 600, 768, 769, ...rangoE(661, 666), 853, 854]); // Bruno y Aura
const E_EQUIPOS = new Set([30, 32, 33, 34, 514, 597, 601, 602, 732, 734]); // Tolo, Silvina, Aquiles, Tatiano, Magno
const E_OTROS = new Set([656, 519, ...rangoE(657, 660), 804]); // Blasco y Máximo
// hasta la 3.ª medalla: Petra, Marcial, Erico, rival de la Ruta 103, Ciudad Férrica y Ruta 110, Blasco en Malvalona
const E_TRAMO0 = new Set([265, 266, 267, 520, 521, 523, 524, 526, 527, 529, 530, 532, 533, 535, 536, 592, 593, 599, 600, 768, 769, 853, 854, 656]);
// tras la Liga: revanchas de líderes y de Blasco, Máximo
const E_TRAMO2 = new Set([...rangoE(770, 801), ...rangoE(657, 660), 804]);
// v1.37: Rubí/Zafiro (pret/pokeruby). Rival: Bruno 520-528 y Aura 529-537 (Rutas 103, 110 y 119), Ciudad Calagua 661-666.
// Equipos Aqua (Aquiles, Matías, Silvina) y Magma (Magno, Tatiano, Carola): en cada versión solo se lucha contra uno.
// Blasco: Malvalona 656, Calle Victoria 519, revanchas 657-660. Máximo (335) es el Campeón.
const RS = {
  rival: new Set([...rangoE(520, 537), ...rangoE(661, 666)]),
  equipos: new Set([30, 31, 32, 33, 34, 35, 596, 597, 599, 600, 601, 602]),
  otros: new Set([519, ...rangoE(656, 660)]),
  t0: new Set([265, 266, 267, 520, 521, 523, 524, 526, 527, 529, 530, 532, 533, 535, 536, 656]),
  t2: new Set(rangoE(657, 660)), // revanchas de Blasco en la Calle Victoria
};
// v1.53: Platino (pret/pokeplatinum). Rival (Antón): Rutas 201, 203 y 209, Ciudad Pradera, Ciudad Canal, Liga y Zona Sobrevivir, de tres en
// tres según el inicial. Los líderes, el Alto Mando, Cintia, Helio y los comandantes salen por su clase.
const PT = {
  rival: new Set([...rangoE(247, 249), ...rangoE(470, 481), ...rangoE(837, 839), ...rangoE(850, 852), ...rangoE(871, 873)]),
  equipos: new Set([295, 403, 404, 405, 406, 407, 408, 409, 528, 913, 926, 927]),
  otros: new Set(rangoE(861, 865)), // Quinoa, Bulgur, Sémola, Maiza y Malta, en el Café Revancha
  // los que luchan a tu lado o llevan el inicial que queda: León y Maya, y el rival en la Columna Lanza y la Zona de Combate
  aliados: new Set([607, ...rangoE(613, 626), ...rangoE(923, 925)]),
  t0: new Set([246, 315, 318, 295, 406, ...rangoE(247, 249), ...rangoE(850, 852)]),
  t2: new Set([...rangoE(837, 839), ...rangoE(853, 873), 921, 922, 926, 927]),
  // registros que el juego no usa (con el Pokémon de relleno que traen)
  sinUso: new Set([5, 6, 7, 8, 9, 50, 51, 52, 54, ...rangoE(59, 64), 77, 86, 100, 101, 109, 112, ...rangoE(115, 118), ...rangoE(122, 125), 131, ...rangoE(149, 152), ...rangoE(155, 158), 165, 169, ...rangoE(176, 179), 181, 182, ...rangoE(197, 200), ...rangoE(207, 223), 238, 239, 241, 242, 243, ...rangoE(251, 255), 321, 334, 336, 347, ...rangoE(349, 354), 363, 364, 365, 374, 375, 376, 384, 385, 387, 391, 402, 411, 413, 424, 429, ...rangoE(432, 440), 448, 449, ...rangoE(461, 464), ...rangoE(466, 469), 484, 485, 487, 493, 495, 501, 502, 511, ...rangoE(779, 826), 833, 834, ...rangoE(840, 842), ...rangoE(902, 905)]),
};
// v1.65: Diamante y Perla. Los mismos números que en Platino, que añade 78 al final. Orden de la historia distinto: Brega es la 3.ª
// medalla y Fantina la 5.ª. El primer combate con el rival es el de la Ruta 203.
const DP = {
  rival: new Set([...rangoE(247, 249), ...rangoE(470, 481), ...rangoE(837, 842)]),
  equipos: new Set([295, 403, 404, 405, 406, 407, 408, 409, 528]), otros: new Set(),
  aliados: new Set([607, ...rangoE(613, 626)]),
  t0: new Set([246, 315, 317, 295, 406, ...rangoE(247, 249)]), t2: new Set(rangoE(837, 842)),
  sinUso: new Set([...rangoE(5, 9), ...rangoE(50, 52), 54, ...rangoE(58, 64), 77, 86, 87, 97, 98, 100, 101, 109, 112, ...rangoE(115, 118), ...rangoE(122, 126), 131, ...rangoE(149, 152), ...rangoE(155, 158), 165, 169, ...rangoE(176, 179), 181, 182, ...rangoE(197, 200), ...rangoE(207, 223), 238, 239, ...rangoE(241, 243), ...rangoE(251, 255), 291, 321, 334, 336, 347, ...rangoE(349, 354), ...rangoE(363, 365), ...rangoE(374, 376), 384, 385, 387, 391, 402, 411, 413, 424, 429, ...rangoE(432, 441), 448, 449, ...rangoE(461, 464), ...rangoE(466, 469), 484, 485, 487, 493, 495, 501, 502, 511, 605, 651, 652, ...rangoE(778, 816), 826]), // con el Rattata de nivel 5 de relleno
};
// v1.74: HeartGold y SoulSilver (pret/pokeheartgold). Mismos números en los dos. El primer combate con el rival (Ciudad Cerezo) es contra un
// «Chico» (495-497) porque aún no tiene nombre. Los de Kanto van en el último tramo, como en Oro, Plata y Cristal.
const HG = {
  rival: new Set([1, 263, 264, ...rangoE(266, 272), ...rangoE(285, 291).filter(n => n < 290), ...rangoE(489, 491), ...rangoE(495, 497)]),
  equipos: new Set([478, 479, ...rangoE(485, 488), 700, 706]), otros: new Set([260, 498]), // Rojo y Eusine
  aliados: new Set([675, 735, 736, 737]), // Lance en la base del Team Rocket y el rival en la Guarida Dragón
  t0: new Set([20, 21, 30, 486, 1, 266, 269, ...rangoE(495, 497)]),
  t2: new Set([...rangoE(253, 261), ...rangoE(285, 287), ...rangoE(489, 491), 700, ...rangoE(712, 727), 733, 734]),
  // registros que el juego no usa (restos de Oro y Plata, revanchas sueltas y los Ases del Frente, que llevan su equipo en otro sitio)
  sinUso: new Set([3, 11, 19, 40, 63, 87, 88, 105, 106, 107, 138, 141, 165, 166, 167, 168, 169, 170, 171, 174, 175, 176, 177, 180, 194, 207, 208, 210, 221, 225, 226, 229, 243, 262, 265, 273, 292, 295, 304, 305, 306, 307, 338, 340, 341, 342, 343, 344, 345, 347, 372, 375, 376, 377, 385, 387, 394, 416, 426, 442, 443, 473, 474, 475, 476, 477, 504, 506, 508, 511, 514, 516, 519, 521, 524, 526, 529, 531, 532, 533, 534, 535, 536, 540, 541, 542, 543, 544, 667, 668, 669, 670, 671, 707, 708, 709, 710, 711]),
};
// v1.85: Negro y Blanco. Mismos entrenadores y mismos números en los dos. «Rival»: Cheren y Bel. Fero y Caril (Metro Batalla) llevan su equipo en
// otro sitio. Sin usar: los que tienen el Patrat de nivel 10 de relleno y no tienen nombre.
const BW = {
  rival: new Set([...rangoE(53, 61), ...rangoE(90, 92), ...rangoE(287, 289), ...rangoE(403, 405), ...rangoE(491, 496), ...rangoE(498, 500), ...rangoE(507, 509), ...rangoE(539, 541), ...rangoE(588, 596)]),
  equipos: new Set([64, 65, 89, 218, 232, 586, 587]), otros: new Set([542, 567]), // N y Ghechis; Morimoto y Cintia
  t0: new Set([11, 12, 13, 21, 22, 64, 65, ...rangoE(53, 61), ...rangoE(287, 289), ...rangoE(498, 500), ...rangoE(507, 509)]),
  t2: new Set([232, 542, 567, 586, 587, ...rangoE(591, 596)]),
  sinUso: new Set([79, 80, 126, 197, 204, 219, 220, 268, 273, 277, 280, 282, 283, 286, 406, 497, 510, 511, 512, 521, 522, 527, 534, 558, 559, 560, 561, 562, 614]),
};
// v1.96: Negro 2 y Blanco 2. Mismos entrenadores y mismos números en los dos. El modo Reto lleva registros propios de líderes, Alto Mando y Campeona
// (764-781). «Rival»: Matís. Aliados: los que luchan a tu lado (Rizzo o Nanci en el Metro, Matís y Cheren). 706-711, 4 y 632 (Bel y Cheren): ningún guion los usa. 699 y 700:
// Corina, de Pueblo Terracota (v1.98; el 699 salía como «sin usar»): el primero de su equipo lo pone el juego al empezar: el que le diste en el intercambio (encuentros5b.js).
const B2W2 = {
  rival: new Set([...rangoE(161, 163), ...rangoE(166, 168), ...rangoE(378, 380), ...rangoE(684, 686), ...rangoE(693, 698)]),
  equipos: new Set([344, 345, 346, 347, 348, 358, 497, 498, 499, 583, 584, 687, 688, 689, 704, 813]),
  otros: new Set([5, 6, 140, 357, 456, 494, 495, 496, 582, 591, 592, ...rangoE(782, 785)]), // N, GAME FREAK, Cintia, Zeo, Maíz y Millo, Mirto
  aliados: new Set([...rangoE(360, 365), ...rangoE(368, 371), ...rangoE(588, 590), ...rangoE(701, 703), ...rangoE(794, 796)]),
  t0: new Set([154, 156, 157, 764, 765, 766, ...rangoE(161, 163), ...rangoE(166, 168), 357, 592]),
  t2: new Set([5, 6, 140, ...rangoE(143, 146), 456, 494, 495, 496, 536, 582, 591, 687, 688, 689, ...rangoE(693, 698), ...rangoE(777, 785), 813]),
  sinUso: new Set([581, ...rangoE(616, 620), 660, 661]),
  reto: new Set(rangoE(764, 781)),
};
const es5 = fam => fam === 'bw' || fam === 'b2w2';
const esSinnoh = fam => fam === 'pt' || fam === 'dp';
const conIA4 = fam => esSinnoh(fam) || fam === 'hgss'; // v1.74
// v2.07: los 100 de relleno de Rojo Fuego y Verde Hoja, por número. Antes bastaba con llevar un Ekans de nivel 5, y el primer rival (un Pokémon de nivel 5)
// desaparecía de la lista al reabrir un hack en el que le tocaba Ekans
const RELLENO_FRLG = [[1, 6], [9, 74], [76, 88], [147, 147], [200, 200], [263, 263], [492, 497], [511, 515], [530, 530]];
const FAM_JEFES = { pt: PT, dp: DP, hgss: HG, bw: BW, b2w2: B2W2, e: { rival: E_RIVAL, equipos: E_EQUIPOS, otros: E_OTROS, t0: E_TRAMO0, t2: E_TRAMO2 }, rs: RS };
const G5 = {
  gen: 5, rutaTextos: 'a/0/0/2', personal: 'a/0/1/6', aprend: 'a/0/1/8', evos: 'a/0/1/9', movs: 'a/0/2/1',
  p: { min: 0x38, genero: 0x12, crecimiento: 0x15, habs: [0x18, 0x19, 0x1a], mt: 0x28 }, offCombate: 2,
  mo: [15, 19, 57, 70, 127, 291], tm: 92, tmExtra: 3,
};
const G4 = {
  gen: 4, rutaTextos: 'a/0/2/7', personal: 'a/0/0/2', aprend: 'a/0/3/3', evos: 'a/0/3/4', movs: 'a/0/1/1',
  p: { min: 0x2c, genero: 0x10, crecimiento: 0x13, habs: [0x16, 0x17], mt: 0x1c }, offCombate: 16,
  tm: 92, tmExtra: 0,
};
const G3 = {
  gen: 3, p: { min: 36, genero: 16, crecimiento: 19, habs: [22, 23], mt: 28 }, offCombate: 24, offNumPoke: 32, combateDoble: 1,
  tm: 50, tmExtra: 0, mo: [15, 19, 57, 70, 148, 249, 127, 291],
  personal: 'personal', aprend: 'aprend', evos: 'evos', movs: 'movs', entrenadores: 'entrenadores',
  textos: { especies: 'especies', movimientos: 'movimientos', descMov: '-', habilidades: 'habilidades', descHab: '-', objetos: 'objetos', descObj: 'descObj', tipos: 'tipos' },
  especiales: [252, 276], // huecos sin usar entre Celebi y Treecko
};
export const FAMILIAS = {
  frlg: { ...G3, nombre: 'Rojo Fuego / Verde Hoja', oficial: 'rojofuego-verdehoja', max: { especies: 411, movimientos: 354, habilidades: 77, objetos: 374 } },
  rs: { ...G3, nombre: 'Rubí / Zafiro', oficial: 'rubi-zafiro', max: { especies: 411, movimientos: 354, habilidades: 77, objetos: 348 } }, // v1.37
  e: { ...G3, nombre: 'Esmeralda', oficial: 'esmeralda', max: { especies: 411, movimientos: 354, habilidades: 77, objetos: 376 } },
  pt: {
    ...G4, nombre: 'Platino', oficial: 'platino', rutaTextos: 'msgdata/pl_msg.narc', guiones: 'fielddata/script/scr_seq.narc', eventos: 'fielddata/eventdata/zone_event.narc', fuente: 'graphic/pl_font.narc',
    personal: 'poketool/personal/pl_personal.narc', aprend: 'poketool/personal/wotbl.narc', evos: 'poketool/personal/evo.narc', movs: 'poketool/waza/pl_waza_tbl.narc',
    huevoOverlay: 5, entrenadores: 'poketool/trainer/trdata.narc', trpoke: 'poketool/trainer/trpoke.narc', encuentros: 'fielddata/encountdata/pl_enc_data.narc',
    textos: { especies: 412, movimientos: 647, descMov: 646, habilidades: 610, descHab: 612, objetos: 392, descObj: 391, tipos: 624, clasesEnt: 619, categorias: 711 }, lugares: 127,
    max: { especies: 493, movimientos: 467, habilidades: 123, objetos: 467 }, especiales: [494, 495],
    mo: [15, 19, 57, 70, 432, 249, 127, 431], combateDoble: 2,
    formas: { 386: 496, 413: 499, 487: 501, 492: 502, 479: 503 },
  },
  dp: { // v1.65
    ...G4, nombre: 'Diamante / Perla', oficial: 'diamante-perla', rutaTextos: 'msgdata/msg.narc', guiones: 'fielddata/script/scr_seq_release.narc', eventos: 'fielddata/eventdata/zone_event_release.narc', fuente: 'graphic/font.narc',
    personal: 'poketool/personal/personal.narc', aprend: 'poketool/personal/wotbl.narc', evos: 'poketool/personal/evo.narc', movs: 'poketool/waza/waza_tbl.narc',
    huevoOverlay: 5, entrenadores: 'poketool/trainer/trdata.narc', trpoke: 'poketool/trainer/trpoke.narc', encuentros: 'fielddata/encountdata/d_enc_data.narc', capsula: false,
    textos: { especies: 362, movimientos: 588, descMov: 587, habilidades: 552, descHab: 554, objetos: 344, descObj: 343, tipos: 565, clasesEnt: 560, categorias: 621 }, lugares: 112,
    max: { especies: 493, movimientos: 467, habilidades: 123, objetos: 464 }, especiales: [494, 495],
    mo: [15, 19, 57, 70, 432, 249, 127, 431], combateDoble: 2,
    formas: { 386: 496, 413: 499 },
    perla: { personal: 'poketool/personal_pearl/personal.narc', encuentros: 'fielddata/encountdata/p_enc_data.narc' }, // los dos cartuchos llevan los salvajes de ambos: cada uno usa los suyos
  },
  hgss: {
    ...G4, nombre: 'HeartGold / SoulSilver', oficial: 'heartgold-soulsilver', huevo: 'a/2/2/9', entrenadores: 'a/0/5/5', trpoke: 'a/0/5/6', encuentros: 'a/0/3/7',
    textos: { especies: 237, movimientos: 750, descMov: 749, habilidades: 720, descHab: 722, objetos: 222, descObj: 221, tipos: 735, clasesEnt: 730 },
    soul: { encuentros: 'a/1/3/6' }, // v1.74: cada cartucho lleva los salvajes de los dos y usa los suyos
    rutaTextos: 'a/0/2/7', guiones: 'a/0/1/2', eventos: 'a/0/3/2', fuente: 'a/0/1/6', lugares: 235, // v1.75
    max: { especies: 493, movimientos: 467, habilidades: 123, objetos: 536 }, especiales: [494, 495],
    mo: [15, 19, 57, 70, 250, 249, 127, 431], combateDoble: 2,
    // Formas: posición de sus datos al final de la tabla de especies
    formas: { 386: 496, 413: 499, 487: 501, 492: 502, 479: 503 },
  },
  bw: {
    ...G5,
    nombre: 'Negro / Blanco', oficial: 'negro-blanco', mapas: 'a/0/1/2', huevo: 'a/1/2/3',
    guiones: 'a/0/5/7', eventos: 'a/1/2/5', sistema: 'a/0/0/2', historia: 'a/0/0/3', letra: 'a/0/2/3', // v1.86
    entrenadores: 'a/0/9/2', trpoke: 'a/0/9/3', encuentros: 'a/1/2/6', textos: { especies: 70, movimientos: 203, descMov: 202, habilidades: 182, descHab: 183, objetos: 54, descObj: 53, tipos: 199, clasesEnt: 191 },
    max: { especies: 649, movimientos: 559, habilidades: 164, objetos: 632 }, especiales: [650, 649],
  },
  b2w2: {
    ...G5, nombre: 'Negro 2 / Blanco 2', oficial: 'negro2-blanco2', mapas: 'a/0/1/2', huevo: 'a/1/2/4',
    guiones: 'a/0/5/6', eventos: 'a/1/2/6', sistema: 'a/0/0/2', historia: 'a/0/0/3', letra: 'a/0/2/3', // v1.96
    entrenadores: 'a/0/9/1', trpoke: 'a/0/9/2', encuentros: 'a/1/2/7', textos: { especies: 90, movimientos: 403, descMov: 402, habilidades: 374, descHab: 375, objetos: 64, descObj: 63, tipos: 398, clasesEnt: 383 },
    // En Negro 2/Blanco 2 los nombres 650-686 son atrezo de los Estudios Pokéwood, no especies
    max: { especies: 649, movimientos: 559, habilidades: 164, objetos: 638 }, especiales: [650, 686],
  },
};

export const esSoul = codigo => /^IPG/i.test(codigo ?? '');
export const esBlanco2 = codigo => /^IRD/i.test(codigo ?? ''); // v1.96
export const esBlanco = codigo => /^IRA/i.test(codigo ?? ''); // v1.87
export const esPerla = codigo => /^APA/i.test(codigo ?? '');
/** Rutas y datos del juego; en Diamante y Perla dependen de la versión (v1.65) */
export const familia = (fam, codigo) => (fam === 'dp' && esPerla(codigo) ? { ...FAMILIAS.dp, ...FAMILIAS.dp.perla } : fam === 'hgss' && esSoul(codigo) ? { ...FAMILIAS.hgss, ...FAMILIAS.hgss.soul } : FAMILIAS[fam]);

export function detectarFamilia(titulo, codigo) {
  const t = (titulo || '').toUpperCase(), c = (codigo || '').slice(0, 3);
  if (/^POKEMON (HG|SS)\b/.test(t) || c === 'IPK' || c === 'IPG') return 'hgss';
  if (/^POKEMON PL\b/.test(t) || c === 'CPU') return 'pt';
  if (/^POKEMON [DP]$/.test(t.trim()) || c === 'ADA' || c === 'APA') return 'dp'; // v1.65
  if (/^POKEMON [BW]2/.test(t) || c === 'IRE' || c === 'IRD') return 'b2w2';
  if (/^POKEMON [BW]\b/.test(t) || c === 'IRB' || c === 'IRA') return 'bw';
  return null;
}

export function normalizarNombre(s) {
  return (s || '').replace(/[♀⑮]/g, 'f').replace(/[♂⑭]/g, 'm').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
}
const RELLENO = new Set(['', 'egg', 'badegg', 'huevo', 'huevomalo', 'none', 'ninguno', 'ninguna', 'nada']);
const esRelleno = s => /^[\s\-–—―?]*$/.test(s || '') || RELLENO.has(normalizarNombre(s));

/** Busca un nombre abreviado (p. ej. "Bramblghst") entre los oficiales: misma inicial y letras en orden. */
// Con un punto en el nombre («Arenas Ard.», «Tormenta Diam.») se admite que falte más texto.
function aproximado(n, tabla, abreviado = false) {
  if (n.length < 5) return null;
  const cand = [];
  for (const [k, id] of Object.entries(tabla)) {
    if (k.length < n.length || k.length - n.length > (abreviado ? 10 : 5) || k.slice(0, 3) !== n.slice(0, 3)) continue;
    let j = 0;
    for (const ch of k) if (ch === n[j]) j++;
    if (j === n.length) cand.push(id);
  }
  const unicos = [...new Set(cand)];
  return unicos.length === 1 ? unicos[0] : null;
}

/**
 * Identifica cada posición de una tabla de nombres de la ROM.
 * Devuelve array de { id, oficial } o null (relleno).
 */
function identificar(nombres, { porNombre, porIndice, max, prefijo, especiales }) {
  const usados = new Set();
  return nombres.map((nom, i) => {
    if (i === 0) return null;
    const n = normalizarNombre(nom);
    const porNom = porNombre[n] ?? null;
    let id;
    if (i <= max && porIndice[i]) {
      // Rango original: se confía en la posición (el juego abrevia nombres: "ViceGrip", "Golpe Karate"),
      // salvo que el nombre corresponda claramente a otra cosa oficial (el hack ha sustituido ese hueco)
      id = porNom && porNom !== porIndice[i] && !usados.has(porNom) ? porNom : porIndice[i];
    } else id = porNom;
    if (!id && especiales && i >= especiales[0] && i <= especiales[1]) return null;
    if (!id && esRelleno(nom)) return null;
    if (!id) id = aproximado(n, porNombre, /\./.test(nom || ''));
    if (id && !usados.has(id)) { usados.add(id); return { id, oficial: true }; }
    if (id && usados.has(id) && i <= max) return { id, oficial: true };
    // Contenido propio del hack
    let nuevo = `${prefijo}-${n || i}`, k = 2;
    while (usados.has(nuevo)) nuevo = `${prefijo}-${n || i}-${k++}`;
    usados.add(nuevo);
    return { id: nuevo, oficial: false };
  });
}

const CRECIMIENTO = ['medio', 'erratico', 'fluctuante', 'parabolico', 'rapido', 'lento'];
const CLASE = ['estado', 'fisico', 'especial'];
const CLASE4 = ['fisico', 'especial', 'estado'];
const ESTADO = { 1: 'paralizar', 2: 'dormir', 3: 'congelar', 4: 'quemar', 5: 'envenenar', 6: 'confundir' };
const GENERO = { 0: 0, 31: 0.125, 63: 0.25, 127: 0.5, 191: 0.75, 225: 0.875, 254: 1, 255: null };
const MOV_FORMA = { 'rotom-heat': 'overheat', 'rotom-wash': 'hydro-pump', 'rotom-frost': 'blizzard', 'rotom-fan': 'air-slash', 'rotom-mow': 'leaf-storm' };
const MULT = { 0: 0, 2: 0.5, 4: 1, 8: 2 };

function evolucion(met, param, ids, a = null) {
  const c = {};
  let metodo = 'subir_nivel';
  switch (met) {
    case 1: c.amistad_minima = 220; break;
    case 2: c.amistad_minima = 220; c.momento = 'dia'; break;
    case 3: c.amistad_minima = 220; c.momento = 'noche'; break;
    case 4: c.nivel_minimo = param; break;
    case 5: metodo = 'intercambio'; break;
    case 6: metodo = 'intercambio'; c.objeto_equipado = ids.obj(param); break;
    case 7: metodo = 'intercambio'; c.intercambio_por = param ? ids.esp(param) : ({ escavalier: 'shelmet', accelgor: 'karrablast' })[a] ?? ids.esp(param); break; // v2.01: el juego lo lleva a 0 (la pareja va en el código)
    case 8: metodo = 'usar_objeto'; c.objeto = ids.obj(param); break;
    case 9: c.nivel_minimo = param; c.ataque_vs_defensa = 'mayor'; break;
    case 10: c.nivel_minimo = param; c.ataque_vs_defensa = 'igual'; break;
    case 11: c.nivel_minimo = param; c.ataque_vs_defensa = 'menor'; break;
    case 12: case 13: c.nivel_minimo = param; c.detalle = 'según el valor de personalidad'; break;
    case 14: c.nivel_minimo = param; break;
    case 15: metodo = 'muda'; c.nivel_minimo = param; break;
    case 16: c.belleza_minima = param; break;
    case 17: metodo = 'usar_objeto'; c.objeto = ids.obj(param); c.genero = 'macho'; break;
    case 18: metodo = 'usar_objeto'; c.objeto = ids.obj(param); c.genero = 'hembra'; break;
    case 19: c.objeto_equipado = ids.obj(param); c.momento = 'dia'; break;
    case 20: c.objeto_equipado = ids.obj(param); c.momento = 'noche'; break;
    case 21: c.movimiento = ids.mov(param); break;
    case 22: c.especie_en_equipo = ids.esp(param); break;
    case 23: c.nivel_minimo = param; c.genero = 'macho'; break;
    case 24: c.nivel_minimo = param; c.genero = 'hembra'; break;
    case 25: c.detalle = 'en un lugar con campo magnético'; break;
    case 26: c.cerca_de_roca = true; c.detalle = 'roca musgo'; break;
    case 27: c.cerca_de_roca = true; c.detalle = 'roca hielo'; break;
    default: metodo = 'otro'; c.detalle = `método ${met} del hack (parámetro ${param})`;
  }
  return { metodo, condiciones: c };
}

/** Busca la tabla de tipos (N×N bytes con 0/2/4/8) en el código del juego. */
async function buscarTablaTipos(rom, n) {
  const fila = [4, 4, 4, 4, 4, 2, 4, 0, 2, ...Array(n - 9).fill(4)];
  const lista = await rom.overlays();
  const fuentes = [() => rom.arm9(), ...lista.map(ov => () => rom.overlay(ov))];
  for (const f of fuentes) {
    let d;
    try { d = await f(); } catch { continue; }
    outer: for (let i = 0; i + n * n <= d.length; i++) {
      for (let j = 0; j < n; j++) if (d[i + j] !== fila[j]) continue outer;
      for (let j = 0; j < n * n; j++) if (!(d[i + j] in MULT)) continue outer;
      return d.subarray(i, i + n * n);
    }
  }
  return null;
}

/** 4.ª gen: la tabla de tipos es una lista de tríos (atacante, defensor, ×10) que acaba en 0xFF. */
async function buscarTablaTipos4(rom, n) {
  const M4 = { 0: 0, 5: 0.5, 10: 1, 20: 2 };
  const inicio = [0, 5, 5, 0, 8, 5, 10, 10, 5]; // Normal→Roca ½, Normal→Acero ½, Fuego→Fuego ½
  const lista = await rom.overlays();
  const fuentes = [() => rom.arm9(), ...lista.map(ov => () => rom.overlay(ov))];
  for (const f of fuentes) {
    let d;
    try { d = await f(); } catch { continue; }
    for (let i = 0; i + 9 <= d.length; i++) {
      if (!inicio.every((x, j) => d[i + j] === x)) continue;
      const out = [];
      let o = i, ok = true;
      for (; o + 2 < d.length; o += 3) {
        const a = d[o], b = d[o + 1], v = d[o + 2];
        if (a === 0xff) break;
        if (a === 0xfe) continue; // separador (Profecía / Rastreo)
        if (a >= n || b >= n || !(v in M4)) { ok = false; break; }
        out.push([a, b, M4[v]]);
      }
      if (ok && out.length > 80) return out;
    }
  }
  return null;
}

/**
 * Lee una ROM de 5.ª generación y devuelve { paquete, info, avisos }.
 * @param leer (offset, longitud) -> Promise<Uint8Array>
 * @param mapa public/mapas/gen5.json (índices originales de Gen 5)
 * @param nombres public/mapas/nombres.json (nombres oficiales -> ids)
 * @param cargarOficial (id) -> Promise<paquete resuelto>
 */
export async function leerRomDS(leer, mapa, nombres, cargarOficial, { id, nombre } = {}) {
  // GBA (3.ª gen) o DS (4.ª y 5.ª)
  const cab = await leer(0, 0x200);
  let rom, fam, gba = null;
  if (esGB(cab)) {
    // Game Boy / Game Boy Color (1.ª y 2.ª gen): lector propio
    const datos = await leer(0, 0x400000);
    const g = abrirGB(datos);
    if (!g) throw noAdmitido(String.fromCharCode(...cab.slice(0x134, 0x143)));
    const fg = familiaGB(g);
    const r = leerGB(g, datos, { mapa: await mapa(g.gen), nombres, oficial: await cargarOficial(fg.oficial), id: id ?? `rom-${fg.fam}`, nombre: nombre ?? `ROM ${g.titulo}` });
    let sprites = null;
    if (g.gen === 1) try { sprites = extraerSprites1(datos, g, r.paquete.especies.filter(e => !e.forma_de && e.numero <= 151).map(e => ({ id: e.id, numero: e.numero, interno: g.interno(e.numero) }))); } catch { sprites = null; }
    if (g.gen === 2) try { sprites = extraerSprites2(datos, g.o.stats, r.paquete.especies.filter(e => !e.forma_de).map(e => ({ id: e.id, indice: e.numero, forma: 0 }))); } catch { sprites = null; }
    return { ...r, sprites, info: { titulo: g.titulo, codigo: g.codigo, juego: fg.nombre, familia: fg.fam, idioma: 'es', nuevos: { especies: 0, movimientos: 0, habilidades: 0 } } };
  }
  if (esGBA(cab)) {
    gba = abrirGBA(await leer(0, 0x2000000));
    rom = { titulo: gba.titulo, codigo: gba.codigo, arm9: async () => gba.datos, overlays: async () => [], overlay: async () => new Uint8Array() };
    fam = detectarGBA(gba.titulo, gba.codigo);
  } else {
    rom = await abrirNDS(leer);
    fam = detectarFamilia(rom.titulo, rom.codigo);
  }
  if (!fam) throw noAdmitido(rom.titulo);
  const F = familia(fam, rom.codigo);
  if (typeof mapa === 'function') mapa = await mapa(F.gen);
  const oficial = await cargarOficial(F.oficial);
  const avisos = [];

  // Acceso a los datos: archivos NARC en DS, tablas localizadas en GBA
  let vista = null;
  if (gba) {
    // La compatibilidad con MT se localiza con los datos oficiales de algunas especies
    const mtRom = [...Array(58)].map((_, k) => u16(gba.datos, gba.o.mt + k * 2));
    const porId = new Map(oficial.especies.map(e => [e.id, e]));
    const patrones = [];
    for (const n of [1, 2, 4, 5, 7, 8, 25, 26]) {
      const e = porId.get(mapa.especies[n]);
      if (!e) continue;
      const set = new Set(e.aprendizaje?.maquinas ?? []), bits = new Uint8Array(8);
      const idMov = k => mapa.movimientos[k];
      mtRom.forEach((m, b) => { if (set.has(idMov(m))) bits[b >> 3] |= 1 << (b & 7); });
      patrones.push([n, bits]);
    }
    const tmCompat = gba.o.mt >= 0 ? buscarTMCompat(gba.datos, patrones, gba.o.tmCompat) : -1;
    if (tmCompat < 0) avisos.push('No se encontró la compatibilidad con MT en la ROM: se usa la oficial.');
    vista = vistaGBA(gba, { tmCompat, nObj: F.max.objetos + 1 });
    vista.tmCompat = tmCompat;
  }
  const cargar = async ruta => (vista ? vista.lista(ruta) : narc(await rom.archivo(ruta)));
  const txt = vista ? [] : narc(await rom.archivo(F.rutaTextos));
  const decod = F.gen === 4 ? textosGen4 : textosGen5;
  const texto = i => (vista ? vista.textos(i) : txt[i] ? decod(txt[i]) : []);
  const T = F.textos;
  // En 3.ª y 4.ª gen muchos nombres van en mayúsculas: se muestran como nombre propio
  const MINUS = new Set(['de', 'del', 'la', 'el', 'y', 'en', 'al', 'a', 'los', 'las']);
  const propio = s0 => { const s = s0?.replace(/POKéMON/g, 'POKÉMON'); return propio0(s); };
  const propio0 = s => (F.gen <= 4 && s && s === s.toUpperCase() && /\p{Lu}/u.test(s)
    ? s.toLowerCase().replace(/(^|[\s.-])(\p{L}+)/gu, (m, a, w) => a + (a === ' ' && MINUS.has(w) ? w : w[0].toUpperCase() + w.slice(1))) : s);
  const g3 = F.gen === 3 ? propio : (x => x);
  const nEsp = texto(T.especies).map(propio), nMov = texto(T.movimientos).map(g3), dMov = texto(T.descMov);
  const nHab = texto(T.habilidades).map(g3), dHab = texto(T.descHab), nObj = texto(T.objetos).map(g3), dObj = texto(T.descObj), nTip = texto(T.tipos).map(propio);
  const personal = await cargar(F.personal);
  const aprend = await cargar(F.aprend);
  const evos = await cargar(F.evos);
  const movs = await cargar(F.movs);
  let huevos = [];
  // 4.ª gen: una tabla con bloques "especie + 20000" seguidos de sus movimientos (archivo propio en HGSS, dentro de un overlay en Platino)
  let tablaHuevo4 = null, iniHuevo4 = 0;
  try {
    if (vista) {
      if (!vista.huevo) throw new Error();
      tablaHuevo4 = vista.huevo.tabla; iniHuevo4 = vista.huevo.ini;
    } else if (F.huevoOverlay != null) {
      const ov = (await rom.overlays()).find(o => o.id === F.huevoOverlay);
      tablaHuevo4 = await rom.overlay(ov);
      iniHuevo4 = -1;
      for (let o = 0; o + 3 < tablaHuevo4.length; o += 2) if (u16(tablaHuevo4, o) === 20001 && u16(tablaHuevo4, o + 2) < 1000) { iniHuevo4 = o; break; }
      if (iniHuevo4 < 0) throw new Error();
    } else {
      huevos = narc(await rom.archivo(F.huevo));
      if (F.gen === 4) tablaHuevo4 = huevos[0];
    }
  } catch { avisos.push('No se encontraron los movimientos huevo en la ROM.'); }
  let huevos4 = null;
  if (F.gen <= 4 && tablaHuevo4) {
    huevos4 = new Map();
    const h = tablaHuevo4;
    let actual = null;
    for (let o = iniHuevo4; o + 1 < h.length; o += 2) {
      const v = u16(h, o);
      if (v === 0xffff) break;
      if (v > 20000) { actual = v - 20000; huevos4.set(actual, []); } else if (actual) huevos4.get(actual).push(v);
    }
  }

  // ---- idioma de la ROM: el que más nombres originales reconoce (movimientos, que cambian más entre idiomas que las especies)
  let idioma = 'en', mejor = -1;
  for (const l of Object.keys(nombres.movimientos)) {
    let k = 0;
    for (let i = 1; i <= F.max.movimientos && i < nMov.length; i++) if (nombres.movimientos[l][normalizarNombre(nMov[i])] === mapa.movimientos[i]) k += 2;
    for (let i = 1; i <= F.max.especies && i < nEsp.length; i++) if (nombres.especies[l][normalizarNombre(nEsp[i])] === mapa.especies[i]) k++;
    if (k > mejor) { mejor = k; idioma = l; }
  }
  const N = { especies: nombres.especies[idioma], movimientos: nombres.movimientos[idioma], habilidades: nombres.habilidades[idioma], objetos: nombres.objetos[idioma], tipos: nombres.tipos[idioma] };

  // ---- identificación por nombre
  const nomArr = arr => [...arr];
  const idEspArr = identificar(nomArr(nEsp), { porNombre: N.especies, porIndice: mapa.especies, max: F.max.especies, prefijo: 'hack', especiales: F.especiales });
  const idMovArr = identificar(nomArr(nMov), { porNombre: N.movimientos, porIndice: mapa.movimientos, max: Math.min(F.max.movimientos, movs.length - 1), prefijo: 'hack-mov' });
  const idHabArr = identificar(nomArr(nHab), { porNombre: N.habilidades, porIndice: mapa.habilidades, max: F.max.habilidades, prefijo: 'hack-hab' });
  if (F.gen === 3) {
    idHabArr[76] = null; // Cacofonía: habilidad sin usar en 3.ª gen
  }
  const idObjArr = identificar(nomArr(nObj), { porNombre: N.objetos, porIndice: mapa.objetos, max: F.max.objetos, prefijo: 'hack-obj' });
  const idTipoArr = nTip.map((t, i) => N.tipos[normalizarNombre(t)] ?? mapa.tipos[i] ?? `hack-tipo-${normalizarNombre(t) || i}`);
  // Especies cuya forma por defecto cambia según el juego (Deoxys en Rojo Fuego es la Forma Ataque): se usa la forma
  // oficial de ese juego cuyas estadísticas coinciden con las de la ROM
  {
    const ofIds = new Set(oficial.especies.map(e => e.id));
    idEspArr.forEach((ident, n) => {
      if (!ident || ofIds.has(ident.id) || !personal[n]) return;
      const raiz = ident.id.replace(/-normal$/, '');
      const st = [...personal[n].slice(0, 6)];
      const c = oficial.especies.filter(x => x.id.startsWith(raiz + '-') && x.stats && [x.stats.ps, x.stats.ataque, x.stats.defensa, x.stats.velocidad, x.stats.at_esp, x.stats.def_esp].every((v, k) => v === st[k]));
      if (c.length === 1) idEspArr[n] = { ...ident, id: c[0].id, nacional: nombres.nacional[ident.id] };
    });
  }
  const esp = i => idEspArr[i]?.id ?? `especie-${i}`;
  const mov = i => idMovArr[i]?.id ?? null;
  const hab = i => idHabArr[i]?.id ?? null;
  const obj = i => idObjArr[i]?.id ?? `objeto-${i}`;
  const tipo = i => idTipoArr[i] ?? `tipo-${i}`;
  const limpio = s => (s ?? '').replace(/\n/g, ' ').trim();
  const ids = { esp, mov: i => mov(i) ?? `movimiento-${i}`, obj };

  // Hacks con más de 255 habilidades (Boundless Black 2): el byte alto de cada una va en los bytes 0x35-0x37 de
  // los datos de especie (sin uso en el juego original: son el final del campo de MT/MO). Se comprueba que en todas
  // las especies valen 0 o 1 y que el resultado es una habilidad que existe.
  const HAB_ALTAS = [0x35, 0x36, 0x37];
  let habAltas = false, altaValida = () => false;
  if (F.gen === 5 && nHab.length > 256) {
    const validos = pp => HAB_ALTAS.every((o, k) => pp[o] <= 1 && (pp[F.p.habs[k]] + (pp[o] << 8)) < nHab.length);
    const conDatos = personal.filter(pp => pp && pp.length >= 0x38);
    const malos = conDatos.filter(pp => !validos(pp)).length, usan = conDatos.filter(pp => validos(pp) && HAB_ALTAS.some(o => pp[o])).length;
    // Se admiten unas pocas entradas raras (especies de relleno del hack): en ellas se ignora el byte alto
    habAltas = malos <= 5 && usan >= 5;
    if (habAltas) altaValida = validos;
    if (!habAltas) avisos.push(`Este hack tiene ${nHab.length - 1} habilidades: las que pasan de la 255 se guardan de una forma que la app aún no sabe leer, así que algunas habilidades pueden salir mal.`);
  } else if (nHab.length > 256) avisos.push(`Este hack tiene ${nHab.length - 1} habilidades: las que pasan de la 255 pueden salir mal.`);

  // ---- tipos y tabla de tipos
  // v1.33: en Esmeralda cada tipo lleva su categoría (regla de la 3.ª gen), para la división física/especial
  const ESP_G3 = new Set(['fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark']);
  const tipos = nTip.map((t, i) => ({ id: tipo(i), nombre: t || tipo(i), ...(fam === 'e' || fam === 'rs' ? { categoria: ESP_G3.has(tipo(i)) ? 'especial' : 'fisico' } : {}) }));
  let tabla_tipos = {};
  const tablaRom = F.gen <= 4 ? null : await buscarTablaTipos(rom, tipos.length).catch(() => null);
  const tabla4 = F.gen <= 4 ? await buscarTablaTipos4(rom, tipos.length).catch(() => null) : null;
  if (tabla4) {
    for (const [a, d, v] of tabla4) if (tipos[a] && tipos[d]) (tabla_tipos[tipos[a].id] ??= {})[tipos[d].id] = v;
  } else if (tablaRom) {
    for (let a = 0; a < tipos.length; a++) for (let d = 0; d < tipos.length; d++) {
      const v = MULT[tablaRom[a * tipos.length + d]];
      if (v !== 1) (tabla_tipos[tipos[a].id] ??= {})[tipos[d].id] = v;
    }
  } else {
    // Sin tabla legible: si el hack añade Hada se usa la tabla moderna (6.ª gen en adelante); si no, la oficial
    const conHada = tipos.some(t => t.id === 'fairy');
    if (conHada) {
      const moderna = await cargarOficial('x-y');
      tabla_tipos = structuredClone(moderna.tabla_tipos);
      avisos.push('La tabla de tipos de este hack no se pudo leer de la ROM; se usa la tabla oficial desde X/Y (con el tipo Hada).');
    } else {
      tabla_tipos = structuredClone(oficial.tabla_tipos);
      avisos.push('La tabla de tipos no se pudo leer de la ROM; se usa la oficial.');
    }
  }
  const tiposValidos = new Set(tipos.map(t => t.id));
  for (const [a, fila] of Object.entries(tabla_tipos)) {
    if (!tiposValidos.has(a)) { delete tabla_tipos[a]; continue; }
    for (const d of Object.keys(fila)) if (!tiposValidos.has(d)) delete fila[d];
  }

  // ---- movimientos
  const movimientos = [], movIds = new Set();
  for (let n = 1; n < movs.length && n < nMov.length; n++) {
    const m = movs[n], ident = idMovArr[n];
    if (!ident || m.length < (F.gen === 3 ? 12 : F.gen === 4 ? 14 : 16)) continue;
    if (F.gen === 3) {
      // 3.ª gen: efecto, potencia, tipo, precisión, PP, prob. efecto, objetivo, prioridad. La categoría depende del tipo.
      const prec = m[3], tp = tipo(m[2]);
      const ofi = ident.oficial ? oficial.movimientos.find(x => x.id === ident.id) : null;
      movimientos.push({
        // Sin división física/especial: como en los datos oficiales de 3.ª gen, solo «estado» para los que no hacen daño
        id: ident.id, nombre: nMov[n] || ident.id, tipo: tp, categoria: m[1] === 0 ? 'estado' : null,
        potencia: m[1] > 1 ? m[1] : null, precision: prec === 0 || prec > 100 ? null : prec, pp: m[4], prioridad: (m[7] << 24) >> 24,
        // v1.06: la probabilidad del efecto sí se lee de la ROM (byte 5) si el efecto oficial la tiene
        efecto: ofi?.efecto ? { ...structuredClone(ofi.efecto), ...(typeof ofi.efecto.probabilidad === 'number' && m[5] > 0 ? { probabilidad: m[5] } : {}) } : null,
        descripcion: ofi?.descripcion ?? '', descripcion_de: null, descripcion_cambio: false,
        ...(ident.oficial ? {} : { nuevo_hack: true }),
      });
      movIds.add(ident.id);
      continue;
    }
    if (F.gen === 4) {
      // 4.ª gen: efecto (u16), clase, potencia, tipo, precisión, PP, prob. efecto, objetivo (u16), prioridad
      const prec = m[5];
      const ofi = ident.oficial ? oficial.movimientos.find(x => x.id === ident.id) : null;
      movimientos.push({
        id: ident.id, nombre: nMov[n] || ident.id, tipo: tipo(m[4]), categoria: CLASE4[m[2]] ?? null,
        potencia: m[3] > 1 ? m[3] : null, precision: prec === 0 || prec > 100 ? null : prec, pp: m[6], prioridad: (m[10] << 24) >> 24,
        efecto: ofi ? structuredClone(ofi.efecto ?? null) : null,
        descripcion: limpio(dMov[n]), descripcion_de: null, descripcion_cambio: false,
        ...(ident.oficial ? {} : { nuevo_hack: true }),
      });
      movIds.add(ident.id);
      continue;
    }
    const prec = m[4], estado = u16(m, 8), prob = m[10];
    movimientos.push({
      id: ident.id, nombre: nMov[n] || ident.id, tipo: tipo(m[0]), categoria: CLASE[m[2]] ?? null,
      potencia: m[3] > 1 ? m[3] : null, precision: prec > 100 || prec === 0 ? null : prec, pp: m[5], prioridad: (m[6] << 24) >> 24,
      efecto: ESTADO[estado] ? { codigo: ESTADO[estado], probabilidad: prob || (m[2] === 0 ? 100 : null) } : m[15] ? { codigo: 'amedrentar', probabilidad: m[15] } : null,
      descripcion: limpio(dMov[n]), descripcion_de: null, descripcion_cambio: false,
      ...(ident.oficial ? {} : { nuevo_hack: true }),
    });
    movIds.add(ident.id);
  }

  // ---- lista de MT/MO (código ARM9). Tabla: MT01-92, MO01-06, MT93-95; bits: MT01-95 y MO01-06
  let listaMaq = null;
  if (vista && gba.o.mt >= 0) {
    const mt = vista.listaMT();
    listaMaq = mt.map((x, i) => i < 50
      ? { id: `tm${String(i + 1).padStart(2, '0')}`, nombre: `MT${String(i + 1).padStart(2, '0')}`, movimiento: ids.mov(x) }
      : { id: `hm${String(i - 49).padStart(2, '0')}`, nombre: `MO${String(i - 49).padStart(2, '0')}`, movimiento: ids.mov(x) });
  } else try {
    const a9 = await rom.arm9();
    const mo = F.mo, antes = F.tm * 2;
    for (let k = antes; k + mo.length * 2 + 6 <= a9.length; k += 2) {
      if (mo.every((x, i) => u16(a9, k + i * 2) === x)) {
        const mt = [...Array(F.tm)].map((_, i) => u16(a9, k - antes + i * 2)).concat([...Array(F.tmExtra)].map((_, i) => u16(a9, k + mo.length * 2 + i * 2)));
        if (mt.every(x => x > 0 && x < movs.length)) {
          listaMaq = [...mt.map((x, i) => ({ id: `tm${String(i + 1).padStart(2, '0')}`, nombre: `MT${String(i + 1).padStart(2, '0')}`, movimiento: ids.mov(x) })),
            ...mo.map((x, i) => ({ id: `hm${String(i + 1).padStart(2, '0')}`, nombre: `MO${String(i + 1).padStart(2, '0')}`, movimiento: ids.mov(x) }))];
          break;
        }
      }
    }
  } catch { /* se usa la oficial */ }
  if (listaMaq) listaMaq = listaMaq.map((m, b) => ({ ...m, bit: b })); // bit: posición en la compatibilidad de MT de cada especie
  if (!listaMaq) {
    avisos.push('No se pudo leer la lista de MT de la ROM: se usa la oficial.');
    listaMaq = [...oficial.maquinas].sort((a, b) => (a.id.startsWith('hm') - b.id.startsWith('hm')) || a.id.localeCompare(b.id, 'en', { numeric: true }));
  }

  // v1.12: tutores de Rojo Fuego / Verde Hoja
  let tut3 = null, tutores3 = -1;
  if (gba && (fam === 'frlg' || fam === 'e')) { // v1.32: también los 30 de Esmeralda
    try { tutores3 = localizarTutores3(gba.datos, rom.codigo, -1, nMov.length); if (tutores3 > 0) tut3 = leerTutores3(gba.datos, tutores3, mov, rom.codigo); } catch { tut3 = null; }
    if (!tut3) avisos.push('No se encontraron los tutores de movimientos.');
  }
  if (fam === 'pt') { // v1.55
    try { tut3 = leerTutores4(await rom.overlay((await rom.overlays()).find(o => o.id === 5)), { mov }); } catch { tut3 = null; }
    if (!tut3) avisos.push('No se encontraron los tutores de movimientos.');
  }

  if (fam === 'hgss') { // v1.75
    try { tut3 = leerTutoresHG(await rom.overlay((await rom.overlays()).find(o => o.id === 1)), await rom.archivo(RUTA_TUTORES_HG), { mov }); } catch { tut3 = null; }
    if (!tut3) avisos.push('No se encontraron los tutores de movimientos.');
  }

  if (fam === 'b2w2') { // v1.97
    try { const o = (await rom.overlays()).find(x => x.id === OV_TUTORES5); tut3 = leerTutores5({ d: await rom.overlay(o), ram: o.ram }, { mov }); } catch { tut3 = null; }
    if (!tut3) avisos.push('No se encontraron los tutores de movimientos.');
  }

  const movsHuevo = i => {
    if (huevos4) return [...new Set((huevos4.get(i) ?? []).map(mov).filter(Boolean))].filter(x => movIds.has(x)).sort();
    const h = huevos[i];
    if (!h || h.length < 2) return [];
    const k = u16(h, 0), out = [];
    for (let j = 0; j < k && 2 + j * 2 + 1 < h.length; j++) { const x = mov(u16(h, 2 + j * 2)); if (x) out.push(x); }
    return [...new Set(out)].filter(x => movIds.has(x)).sort();
  };

  // ---- especies y formas
  const especies = [], habUsadas = new Set();
  // Orden de las formas en el juego cuando no coincide con el de los datos oficiales
  const ORDEN_FORMAS = { kyurem: ['kyurem-white', 'kyurem-black'] };
  const formasOficiales = base => {
    const l = oficial.especies.filter(e => e.forma_de === base && e.tipo_forma !== 'mega' && e.tipo_forma !== 'gigamax');
    const orden = ORDEN_FORMAS[base];
    return orden ? orden.map(id => l.find(e => e.id === id)).filter(Boolean) : l;
  };
  const vistos = new Set(), paraSprites = [];
  for (let n = 1; n < nEsp.length && n < personal.length; n++) {
    const ident = idEspArr[n];
    if (!ident) continue;
    const pb = personal[n];
    if (!pb || pb.length < F.p.min || pb.slice(0, 6).every(x => x === 0)) continue;
    let fo, nf;
    if (F.gen <= 4) {
      const ini = ident.oficial ? F.formas?.[nombres.nacional[ident.id]] : null;
      const nOf = ini ? formasOficiales(ident.id).length : 0;
      fo = ini ?? 0; nf = ini ? nOf + 1 : 1;
    } else { fo = u16(pb, 0x1c); nf = pb[0x20]; }
    const ofi = ident.oficial ? formasOficiales(ident.id) : [];
    for (let f = 0; f < (fo && nf > 1 ? nf : 1); f++) {
      const idx = f === 0 ? n : fo + f - 1;
      const p = personal[idx];
      if (!p || p.length < F.p.min) continue;
      const idF = f === 0 ? ident.id : (ofi.length === nf - 1 ? ofi[f - 1].id : `${ident.id}-forma-${f}`);
      if (vistos.has(idF)) continue;
      vistos.add(idF);
      const nomBase = nEsp[n] || ident.id;
      const nomF = f === 0 ? nomBase : (ofi.length === nf - 1 ? ofi[f - 1].nombre : `${nomBase} (forma ${f})`);
      const alta = habAltas && altaValida(p);
      const hs = F.p.habs.map((o, k) => p[o] + (alta ? p[HAB_ALTAS[k]] << 8 : 0));
      const habilidades = [];
      if (hab(hs[0])) habilidades.push({ id: hab(hs[0]), oculta: false });
      if (hs[1] && hs[1] !== hs[0] && hab(hs[1])) habilidades.push({ id: hab(hs[1]), oculta: false });
      if (hs[2] && hab(hs[2])) habilidades.push({ id: hab(hs[2]), oculta: true });
      habilidades.forEach(h => habUsadas.add(h.id));
      const nivel = [];
      const a = aprend[idx] ?? new Uint8Array();
      if (F.gen <= 4) {
        for (let o = 0; o + 1 < a.length; o += 2) {
          const v = u16(a, o);
          if (v === 0xffff) break;
          const x = mov(v & 0x1ff);
          if (x) nivel.push([v >> 9, x]);
        }
      } else for (let o = 0; o + 3 < a.length; o += 4) {
        const mv = u16(a, o), lv = u16(a, o + 2);
        if (mv === 0xffff) break;
        const x = mov(mv);
        if (x) nivel.push([lv, x]);
      }
      const maquinas = [];
      for (let b = 0; b < listaMaq.length; b++) if (p[F.p.mt + (b >> 3)] & (1 << (b & 7))) maquinas.push(listaMaq[b].movimiento);
      const evoluciones = [];
      const e = evos[idx] ?? new Uint8Array();
      for (let o = 0; o + 5 < e.length; o += 6) {
        const met = u16(e, o), param = u16(e, o + 2), dest = u16(e, o + 4);
        if (!met || !dest || !idEspArr[dest]) continue;
        // 4.ª gen no tiene "intercambio por otro Pokémon" (7 en 5.ª): sus métodos desde el 7 van uno por detrás
        evoluciones.push({ a: esp(dest), ...evolucion(F.gen <= 4 && met >= 7 ? met + 1 : met, param, ids, esp(dest)) });
      }
      const g = p[F.p.genero];
      const ent = {
        id: idF, numero: nombres.nacional[ident.id] ?? ident.nacional ?? n, nombre: nomF,
        tipos: p[6] === p[7] ? [tipo(p[6])] : [tipo(p[6]), tipo(p[7])],
        stats: { ps: p[0], ataque: p[1], defensa: p[2], at_esp: p[4], def_esp: p[5], velocidad: p[3] },
        habilidades, crecimiento: CRECIMIENTO[p[F.p.crecimiento]] ?? 'medio', ratio_captura: p[8], ratio_hembra: g in GENERO ? GENERO[g] : g / 254, ciclos_huevo: p[F.p.genero + 1], // v1.28: ciclos de huevo (byte siguiente al de sexo en 3.ª a 5.ª gen)
        evoluciones, aprendizaje: { nivel, maquinas: [...new Set(maquinas)].filter(x => movIds.has(x)).sort(), huevo: movsHuevo(n), tutor: tut3?.deDatos ? tut3.deDatos(p).filter(x => movIds.has(x)).sort() : tut3 && (f === 0 || conIA4(fam)) ? tut3.deEspecie(n, f).filter(x => movIds.has(x)).sort() : [] },
        indice_juego: n, indice_personal: idx,
      };
      if (!ident.oficial) ent.nuevo_hack = true;
      // v1.06: objetos que lleva en estado salvaje (3.ª gen: común 50 %, raro 5 %; bytes 12-15)
      if (F.gen === 3) { const o1 = u16(p, 12), o2 = u16(p, 14); ent.objetos_salvaje = { comun: o1 ? obj(o1) : null, raro: o2 ? obj(o2) : null }; }
      if (f > 0) Object.assign(ent, { forma_de: ident.id, tipo_forma: 'alternativa', requiere_objeto: null, indice_forma: f });
      if (!esSinnoh(fam) && !(fam === 'hgss' && tut3) && !tut3?.deDatos && MOV_FORMA[idF] && movIds.has(MOV_FORMA[idF])) ent.aprendizaje.tutor = [MOV_FORMA[idF]];
      especies.push(ent);
      paraSprites.push({ id: idF, nacional: nombres.nacional[ident.id] ?? null, indice: f === 0 ? n : idx, forma: f });
    }
  }
  // Las evoluciones solo pueden apuntar a especies leídas
  const espIds = new Set(especies.map(e => e.id));
  for (const e of especies) e.evoluciones = e.evoluciones.filter(v => espIds.has(v.a));

  const habilidades = [];
  for (let n = 1; n < nHab.length; n++) {
    const ident = idHabArr[n];
    if (!ident) continue;
    habilidades.push({ id: ident.id, nombre: nHab[n] || ident.id, descripcion: limpio(dHab[n]) || (F.gen === 3 ? oficial.habilidades.find(x => x.id === ident.id)?.descripcion ?? '' : ''), descripcion_de: null, descripcion_cambio: false, ...(ident.oficial ? {} : { nuevo_hack: true }) });
  }

  const catOficial = new Map(oficial.objetos.map(o => [o.id, o.categoria]));
  const objetos = [], objVistos = new Set();
  let attr3 = null; // v1.03: precio y bolsillo de cada objeto en 3.ª gen (para el aleatorio de objetos y el Nuzlocke)
  if (gba) try { attr3 = atributosObjetos3(gba.datos); } catch { attr3 = null; }
  if (conIA4(fam)) try { attr3 = atributosObjetos4(await rom.arm9(), narc(await rom.archivo(fam === 'hgss' ? 'a/0/1/7' : fam === 'dp' ? 'itemtool/itemdata/item_data.narc' : 'itemtool/itemdata/pl_item_data.narc'))); } catch { attr3 = null; } // v1.54
  if (es5(fam)) try { attr3 = atributosObjetos5(narc(await rom.archivo('a/0/2/4'))); } catch { attr3 = null; } // v1.86
  for (let n = 1; n < nObj.length; n++) {
    const ident = idObjArr[n];
    if (!ident || !nObj[n] || nObj[n] === '???' || objVistos.has(ident.id)) continue;
    objVistos.add(ident.id);
    const at = attr3?.get(n);
    objetos.push({ id: ident.id, nombre: nObj[n], categoria: catOficial.get(ident.id) ?? null, descripcion: limpio(dObj[n]), descripcion_de: null, descripcion_cambio: false, ...(at ? { precio: at.precio, bolsillo: at.bolsillo } : {}) });
  }

  // ---- índices internos (para leer y escribir partidas de este juego)
  const aMapa = arr => Object.fromEntries(arr.map((x, i) => [i, x?.id]).filter(([, v]) => v));
  const bolsilloDe = idO => {
    const k = Object.entries(mapa.objetos).find(([, v]) => v === idO)?.[0];
    return (k && mapa.bolsillos[k]) || 'objetos';
  };
  const indices_juego = {
    especies: Object.fromEntries(especies.filter(e => !e.forma_de).map(e => [e.indice_juego, e.id])),
    movimientos: aMapa(idMovArr), habilidades: aMapa(idHabArr), objetos: aMapa(idObjArr), tipos: Object.fromEntries(tipos.map((t, i) => [i, t.id])),
    bolsillos: Object.fromEntries(idObjArr.map((x, i) => [i, x ? bolsilloDe(x.id) : null]).filter(([, v]) => v)),
  };

  // ---- entrenadores (de momento: nombre, tipo de combate y n.º de Pokémon)
  const entrenadores = [];
  try {
    const td = await cargar(F.entrenadores);
    // Nombres: el archivo de texto con tantas entradas como entrenadores (en GBA van dentro de cada registro)
    let nomEnt = vista ? vista.textos('entrenadores').map(propio) : [];
    const clasesEnt = vista ? vista.textos('clasesEnt').map(propio) : F.textos.clasesEnt != null ? decod(txt[F.textos.clasesEnt]).map(x => x.replace('⒆⒇', 'Pokémon').trim()) : []; // v1.53: Platino
    const sinAcentos = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (let i = 0; i < txt.length && !nomEnt.length; i++) {
      if (u16(txt[i], F.gen === 4 ? 0 : 2) !== td.length) continue;
      try { const t = decod(txt[i]); if (t.filter(x => /^[\p{L} .'&-]{2,}$/u.test(x)).length > td.length / 2) nomEnt = t; } catch { /* otro archivo */ }
    }
    const COMBATE = ['individual', 'doble', 'triple', 'rotatorio'];
    // Equipos: archivo propio por entrenador en DS; en GBA, puntero dentro del registro
    let partes = null;
    try { partes = vista ? null : narc(await rom.archivo(F.trpoke)); } catch { avisos.push('No se pudieron leer los equipos de los entrenadores.'); }
    const formaDe = new Map(especies.filter(e => e.forma_de).map(e => [`${e.forma_de}|${e.indice_forma}`, e.id]));
    td.forEach((d, i) => {
      const np = d[F.offNumPoke ?? 3];
      if (i === 0 || d.length < 4 || !np) return;
      const c = d[F.offCombate];
      const ent = { id: `entrenador-${i}`, nombre: nomEnt[i] || `Entrenador ${i}`, indice: i, combate: F.gen <= 4 ? (c ? 'doble' : 'individual') : COMBATE[c] ?? 'individual', n_pokemon: np };
      const band = d[0] & 3;
      const bytes = vista ? vista.equipo(d, np * tamMiembro(F.gen, band, F.capsula)) : partes?.[i];
      if (bytes && np <= 6 && bytes.length >= np * tamMiembro(F.gen, band, F.capsula)) {
        const miembros = leerEquipo(bytes, np, band, F.gen, F.capsula);
        if (miembros.every(m => idEspArr[m.esp])) {
          ent.con_objetos = !!(band & 2); ent.con_movimientos = !!(band & 1);
          ent.equipo = miembros.map(m => {
            const base = esp(m.esp);
            const id = m.forma ? formaDe.get(`${base}|${m.forma}`) ?? base : base;
            return {
              especie: id, nivel: m.nivel, objeto: m.obj ? obj(m.obj) : null,
              movimientos: m.movs ? m.movs.filter(Boolean).map(x => mov(x)).filter(Boolean) : null,
              iv: m.iv, crudo: { forma: m.forma, extra: m.extra ?? 0, relleno: m.relleno ?? 0, capsula: m.capsula ?? 0 },
            };
          });
        }
      }
      if (vista || conIA4(fam) || es5(fam)) { // v1.06: IA (aiFlags) y objetos de curación (4) de cada entrenador; v1.53: Platino
        const qI = vista ? 28 : 12, qO = vista ? 16 : 4;
        ent.ia = (d[qI] | (d[qI + 1] << 8) | (d[qI + 2] << 16) | (d[qI + 3] << 24)) >>> 0;
        ent.curas = [0, 1, 2, 3].map(k => d[qO + 2 * k] | (d[qO + 1 + 2 * k] << 8)).filter(Boolean).map(k => obj(k)).filter(Boolean);
      }
      if (clasesEnt.length) {
        // v0.80: clase del entrenador y marca de jefe (líderes, Alto Mando, Campeón, rival, jefe del Team Rocket)
        const cl = clasesEnt[d[1]];
        if (cl) ent.clase = cl;
        // Registros sin usar: sin nombre ni clase, o con el equipo de relleno que dejó Rojo Fuego (un Ekans de nivel 5; v1.51: solo ahí: en
        // Esmeralda, un entrenador al que le tocaba un Ekans de nivel 5 desaparecía de la lista al releer la ROM;
        // en Rojo Fuego son 100, casi todos entrenadores de Hoenn que vienen del código de Rubí/Zafiro)
        const relleno = (es5(fam) && FAM_JEFES[fam].sinUso.has(i) && (ent.equipo?.length ?? 0) <= 2) || (fam === 'hgss' && HG.sinUso.has(i) && d.length > 0) || (fam === 'dp' && DP.sinUso.has(i) && (ent.equipo?.length ?? 0) <= 2) || (fam === 'pt' && PT.sinUso.has(i) && (ent.equipo?.length ?? 0) <= (i >= 840 && i <= 842 ? 6 : 2)) || fam === 'frlg' && RELLENO_FRLG.some(([x, y]) => i >= x && i <= y) && ent.equipo?.length === 1 && ent.equipo[0].especie === 'ekans' && ent.equipo[0].nivel === 5;
        if (!nomEnt[i] || relleno) { ent.sin_uso = !cl || relleno || (!nomEnt[i] && ent.equipo?.length <= 1); if (ent.sin_uso || !nomEnt[i]) ent.nombre = ent.sin_uso ? `Sin usar (n.º ${i})` : `${cl} (n.º ${i})`; }
        const k = sinAcentos(cl ?? '').toUpperCase();
        // v1.30: en Esmeralda los rivales (Bruno/Aura), Blasco, Máximo y los líderes y administradores de los equipos Aqua y
        // Magma tienen clases propias o la genérica «ENTRENADOR»: van por número de entrenador
        const FJ = FAM_JEFES[fam]; // v1.37: Esmeralda y Rubí/Zafiro
        const jefeE = !!FJ && !ent.sin_uso && (FJ.rival.has(i) || FJ.equipos.has(i) || FJ.otros.has(i));
        const jefe = (/^(LIDER|LIDERESA|ALTO MANDO|CAMPEON|CAMPEONA|RIVAL|JEFE|BOSS|LEADER|ELITE FOUR|CHAMPION)$/.test(k) && !ent.sin_uso) || jefeE;
        const maxN = Math.max(0, ...(ent.equipo ?? []).map(m => m.nivel));
        // v1.13: en Rojo Fuego / Verde Hoja el tramo va por el número de entrenador (hasta la 3.ª medalla: rival del
        // laboratorio, Ruta 22, Puente Pepita y S.S. Anne, Brock, Misty y Surge). Por nivel, un hack hecho sobre otro con la
        // dificultad subida cambiaba de tramo al rival.
        const T0 = fam === 'frlg' ? (i >= 326 && i <= 334) || (i >= 426 && i <= 428) || (i >= 414 && i <= 416) : FJ ? FJ.t0.has(i) : null;
        const T2 = !!FJ && FJ.t2.has(i);
        if (FJ?.aliados?.has(i)) ent.aliado = true;
        if ((conIA4(fam) || es5(fam)) && FJ.rival.has(i)) ent.clase = 'Rival'; // en el juego su clase es «Entrenador»
        if (fam === 'b2w2' && /^Rival$/.test(ent.nombre) && (FJ.rival.has(i) || FJ.aliados.has(i))) ent.nombre = 'Rival (Matís)'; // v1.96: el nombre se lo pone el jugador
        if (FJ?.reto?.has(i)) ent.nombre += ' (modo Reto)';
        ent.jefe = jefe && !(fam === 'hgss' && (HG.aliados.has(i) || i === 2)) ? { // v1.74: los que luchan a tu lado no son jefes; el 2 es la demostración de captura
          ...(FJ?.rival.has(i) ? { rival: true } : {}), tramo: T2 || /^(ALTO MANDO|CAMPEON|CAMPEONA|ELITE FOUR|CHAMPION)$/.test(k) ? 2 : T0 != null ? (T0 ? 0 : 1) : maxN <= 24 ? 0 : 1, variado: /^(RIVAL|CAMPEON|CAMPEONA|CHAMPION)$/.test(k) || (!!FJ && (FJ.rival.has(i) || FJ.equipos.has(i) || FJ.otros.has(i))) } : null;
      }
      entrenadores.push(ent);
    });
  } catch { avisos.push('No se pudieron leer los entrenadores.'); }

  // ---- Pokémon salvajes
  const zonas = []; let quien5 = null;
  let salvajes3 = -1;
  try {
    if (F.gen >= 4 && F.encuentros) {
      const encs = narc(await rom.archivo(F.encuentros));
      // Nombres de lugar: el texto que contiene la primera ruta de la región
      const RUTA = F.gen === 5 ? /^(Ruta|Route|Percorso) 1$/ : /^(Ruta|Route|Percorso) (29|201)$/;
      let lugares = [];
      for (let i = 0; i < txt.length && !lugares.length; i++) {
        const n = u16(txt[i], F.gen === 5 ? 2 : 0);
        if (n < 80 || n > 400) continue;
        try { const t = decod(txt[i]); if (F.gen === 5 ? RUTA.test(t[14] ?? '') : t.some(x => RUTA.test(x))) lugares = t; } catch { /* otro */ }
      }
      const nombreDe = new Map();
      if (F.gen === 5) {
        const zd = narc(await rom.archivo('a/0/1/2'))[0];
        for (let k = 0; k + 48 <= zd.length; k += 48) {
          const e = u16(zd, k + 20) & 0x1fff;
          if (e !== 0x1fff && !nombreDe.has(e)) nombreDe.set(e, lugares[u16(zd, k + 26) & 0x3ff] || null);
        }
      } else if (lugares.length) {
        for (const c of cabecerasMapa4(await rom.arm9(), fam, encs.length, lugares.length))
          if (!nombreDe.has(c.zona)) nombreDe.set(c.zona, propio(lugares[c.lugar]) || null);
      }
      let mapasHG = null, enjambresHG = null;
      if (fam === 'hgss' && lugares.length) { mapasHG = mapasHGSS(await rom.arm9(), encs.length, lugares.length, k => propio(lugares[k])); enjambresHG = mapasHG && enjambresHGSS(await rom.arm9(), mapasHG); if (!enjambresHG) avisos.push('No se pudo leer dónde hay enjambres.'); }
      const formaDe5 = new Map(especies.filter(e => e.forma_de).map(e => [`${e.forma_de}|${e.indice_forma}`, e.id]));
      const lista = [];
      const poner = (z, i) => {
        if (!z.metodos.length) return;
        const metodos = z.metodos.map(m => ({
          clave: m.clave, nombre: m.nombre + (m.temporada != null ? ` (${TEMPORADAS[m.temporada]})` : ''), temporada: m.temporada ?? null, tasa: m.tasa,
          ...(m.nivel_unico ? { nivel_unico: true } : {}), ...(m.sin_nivel ? { sin_nivel: true } : {}), ...(m.grupo_niveles ? { grupo_niveles: m.grupo_niveles } : {}), ...(m.nivel_fijo ? { nivel_fijo: true } : {}), ...(m.condicion ? { condicion: m.condicion } : {}),
          ranuras: m.ranuras.map(r => ({ especie: r.esp ? (r.forma ? formaDe5.get(`${esp(r.esp)}|${r.forma}`) ?? esp(r.esp) : esp(r.esp)) : null, nivel_min: r.min, nivel_max: r.max, prob: r.prob, ...(r.quien ? { quien: r.quien } : {}), crudo: { forma: r.forma } })),
        }));
        lista.push({ indice: i, nombre: z.nombre ?? (nombreDe.get(i) || `Zona ${i}`), ...(z.descripcion ? { descripcion: z.descripcion } : {}), temporadas: z.temporadas, metodos });
      };
      if (esSinnoh(fam)) try { for (const z of leerSueltos4(narc(await rom.archivo(RUTA_SUELTOS4)), esPerla(rom.codigo))) poner(z, z.indice); } catch { avisos.push('No se pudieron leer los árboles de miel ni los Pokémon del día.'); } // v1.56
      let masivas = null;
      if (es5(fam)) try { // v1.85; v1.96: también Negro 2 y Blanco 2
        const o = (await rom.overlays()).find(x => x.id === (fam === 'bw' ? OV_MAPA5 : OV_MAPA5B));
        masivas = leerMasivas({ d: await rom.overlay(o), ram: o.ram }, narc(await rom.archivo(F.mapas))[0]);
        if (!masivas) avisos.push('No se pudieron leer las apariciones masivas.');
      } catch { avisos.push('No se pudieron leer las apariciones masivas.'); }
      const zona5 = (f, i) => { const z = leerZona5(f), y = masivas?.find(x => x.zona === i); if (y) z.metodos.push({ clave: 'masiva', nombre: 'Aparición masiva', temporada: null, tasa: null, condicion: 'masiva', ranuras: [{ ...y, prob: 40 }] }); return z; };
      if (fam === 'bw') quien5 = t => entrenadores.find(x => x.indice === t)?.nombre || `la persona n.º ${t}`;
      encs.forEach((f, i) => poner(F.gen === 5 ? zona5(f, i) : leerZona4(f, fam, enjambresHG?.get(i)), i));
      if (fam === 'bw' && /^IRA/.test(rom.codigo)) try { const v = vecinos5(narc(await rom.archivo(RUTA_VECINOS5))); if (!v) throw 0; const z = zonaBosque5(v, quien5); poner(z, z.indice); } catch { avisos.push('No se pudieron leer los Pokémon del Bosque Blanco.'); } // v1.95
      if (fam === 'b2w2') try { // v1.96
        const fs = narc(await rom.archivo(RUTA_CLAROS5)), L = lugaresClaros5(narc(await rom.archivo(F.eventos)), narc(await rom.archivo(F.mapas))[0]); if (!claros5(fs)) throw 0;
        for (const z of zonasClaros5(fs, esBlanco2(rom.codigo), n => lugares[L.get(n)] || `n.º ${n + 1}`)) poner(z, z.indice);
      } catch { avisos.push('No se pudieron leer los Claros Ocultos.'); }
      if (fam === 'hgss') try { // v1.74
        for (const z of leerSueltosHG({ safari: narc(await rom.archivo(RUTAS_HG.safari)), arboles: narc(await rom.archivo(RUTAS_HG.arboles)), concurso: await rom.archivo(RUTAS_HG.concurso) }, mapasHG)) poner(z, z.indice);
      } catch { avisos.push('No se pudieron leer la Zona Safari, los árboles ni el Concurso de Captura de Bichos.'); }
      const unicos = nombresUnicos(lista.map(z => z.nombre));
      lista.forEach((z, k) => zonas.push({ id: `zona-${z.indice}`, ...z, nombre: unicos[k] }));
    } else if (gba) {
      // v0.79: 3.ª gen desde la ROM (gWildMonHeaders), con el nombre del lugar de cada mapa
      const ini = localizarSalvajes3(gba.datos);
      if (ini >= 0) {
        salvajes3 = ini;
        const nombreMapa = nombresMapas3(gba.datos);
        const lista = leerSalvajes3(gba.datos, ini).filter(z => z.metodos.length).map(z => ({
          indice: z.indice, nombre: propio(nombreMapa?.(z.grupo, z.mapa) ?? '') || `Mapa ${z.grupo}.${z.mapa}`, temporadas: 1,
          metodos: z.metodos.map(m => ({ clave: m.clave, nombre: m.nombre, temporada: null, tasa: m.tasa,
            ranuras: m.ranuras.map(r => ({ especie: r.esp ? esp(r.esp) : null, nivel_min: r.min, nivel_max: r.max, prob: r.prob, crudo: { forma: 0 } })) })),
        }));
        const unicos = nombresUnicos(lista.map(z => z.nombre));
        lista.forEach((z, k) => zonas.push({ id: `zona-${z.indice}`, ...z, nombre: unicos[k] }));
      }
    }
  } catch { avisos.push('No se pudieron leer los Pokémon salvajes.'); }

  // ---- Iniciales y regalos de Rojo Fuego (v0.99)
  let regalos = null;
  if (gba && (fam === 'frlg' || fam === 'e' || fam === 'rs')) { // v1.30: también Esmeralda; v1.37: Rubí/Zafiro
    try { const r = leerRegalos3(gba.datos, { especie: esp, objeto: obj }); if (r.length) regalos = r; } catch { avisos.push('No se pudieron leer los regalos.'); }
  }

  let encuentros4 = null;
  if (esSinnoh(fam)) { // v1.53; v1.66: también Diamante y Perla
    try {
      const a9 = { d: await rom.arm9(), ram: 0x2000000 }, ov = (await rom.overlays()).find(o => o.id === OV_ELECCION[fam]);
      const r = leerRegalos4({ a9, ov: { d: await rom.overlay(ov), ram: 0 }, scr: narc(await rom.archivo(F.guiones)), juego: fam }, { especie: esp, objeto: obj });
      if (r.length) regalos = r;
    } catch { avisos.push('No se pudieron leer los iniciales y regalos.'); }
    try { // v1.56; v1.67: también Diamante y Perla
      const r = leerEncuentros4({ a9: { d: await rom.arm9(), ram: 0x2000000 }, scr: narc(await rom.archivo(F.guiones)), tratos: narc(await rom.archivo(RUTA_TRATOS4)), juego: fam, perla: esPerla(rom.codigo) }, esp);
      if (r.length) encuentros4 = r;
    } catch { avisos.push('No se pudieron leer los combates fijos.'); }
  }

  if (fam === 'hgss') try { // v1.75
    const l = await rom.overlays(), ov = new Map();
    for (const k of Object.values(OV_HG)) { const o = l.find(x => x.id === k); ov.set(k, { d: await rom.overlay(o), ram: o.ram }); }
    const r = leerRegalosHG({ a9: { d: await rom.arm9(), ram: 0x2000000 }, ov, scr: narc(await rom.archivo(F.guiones)) }, { especie: esp, objeto: obj, soul: esSoul(rom.codigo) });
    if (r.length) regalos = r;
    if (r.length !== 30) avisos.push('Faltan algunos iniciales o regalos: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los iniciales y regalos.'); }

  if (fam === 'bw') try { // v1.86
    const o = (await rom.overlays()).find(x => x.id === OV_ELECCION5);
    const r = leerRegalos5({ ov: { d: await rom.overlay(o), ram: o.ram }, scr: narc(await rom.archivo(F.guiones)) }, { especie: esp });
    if (r.length) regalos = r;
    if (r.length !== 18) avisos.push('Faltan algunos iniciales o regalos: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los iniciales y regalos.'); }

  if (fam === 'b2w2') try { // v1.97
    const o = (await rom.overlays()).find(x => x.id === OV_ELECCION5B);
    const r = leerRegalos5B({ ov: { d: await rom.overlay(o), ram: o.ram }, scr: narc(await rom.archivo(F.guiones)) }, { especie: esp, blanco: esBlanco2(rom.codigo) });
    if (r.length) regalos = r;
    if (r.length !== N_REGALOS5B) avisos.push('Faltan algunos iniciales o regalos: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los iniciales y regalos.'); }

  if (fam === 'bw') try { // v1.87
    const o = (await rom.overlays()).find(x => x.id === OV_CAMPO5);
    const r = leerEncuentros5({ ov: { d: await rom.overlay(o), ram: o.ram }, scr: narc(await rom.archivo(F.guiones)), tratos: narc(await rom.archivo(RUTA_TRATOS5)), blanco: esBlanco(rom.codigo) }, esp);
    if (r.length) encuentros4 = r;
    if (r.length !== N_ENCUENTROS5) avisos.push('Faltan algunos combates fijos o intercambios: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los combates fijos.'); }

  if (fam === 'b2w2') try { // v1.98
    const blanco = esBlanco2(rom.codigo), r = leerEncuentros5B({ scr: narc(await rom.archivo(F.guiones)), tratos: narc(await rom.archivo(RUTA_TRATOS5B)), blanco }, esp);
    if (r.length) encuentros4 = r;
    if (r.length !== nEncuentros5B(blanco)) avisos.push('Faltan algunos combates fijos o intercambios: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los combates fijos.'); }

  if (fam === 'hgss') try { // v1.76
    const r = leerEncuentrosHG({ a9: { d: await rom.arm9(), ram: 0x2000000 }, scr: narc(await rom.archivo(F.guiones)), tratos: narc(await rom.archivo(RUTA_TRATOS_HG)), soul: esSoul(rom.codigo) }, esp);
    if (r.length) encuentros4 = r;
    if (r.length !== N_ENCUENTROS_HG) avisos.push('Faltan algunos combates fijos o intercambios: no están donde se esperaba.');
  } catch { avisos.push('No se pudieron leer los combates fijos.'); }

  // ---- Combates fijos de Rojo Fuego / Verde Hoja (v1.10)
  let encuentros3 = encuentros4;
  if (gba && (fam === 'frlg' || fam === 'e' || fam === 'rs')) { // v1.32: también Esmeralda (sin premios Pokémon en su Casino); v1.37: R/Z
    try { const r = leerEncuentros3(gba.datos, esp); if (r.length) encuentros3 = etiquetarEnc3(r, null, fam === 'rs' ? (rom.codigo.startsWith('AXP') ? 'rs-z' : 'rs-r') : fam); } catch { avisos.push('No se pudieron leer los combates fijos.'); }
    if (fam === 'frlg') try {
      const ne = gba.o.nombresEsp, nombreDe = i => { const r = []; for (let k = 0; k < 11 && gba.datos[ne + i * 11 + k] !== 0xff; k++) r.push(gba.datos[ne + i * 11 + k]); return r.length ? r : null; };
      const c = ne >= 0 ? leerCasino3(gba.datos, esp, nombreDe) : [];
      if (c.length) encuentros3 = [...(encuentros3 ?? []), ...c];
    } catch { avisos.push('No se pudieron leer los premios del Casino.'); }
    try { const t = leerIntercambios3(gba.datos, esp, texto3, fam); if (t.length) encuentros3 = [...(encuentros3 ?? []), ...t]; } catch { avisos.push('No se pudieron leer los intercambios.'); }
  }

  // ---- Frente Batalla de Esmeralda (v1.35)
  let frente = null, objetosFrente = null, torreEquipos = null;
  if (gba && fam === 'e') {
    try { const r = leerFrente3(gba.datos, { especie: esp, mov, obj }, nEsp.length, nMov.length); if (r) { frente = r.lista; objetosFrente = r.objetosFrente; } } catch { avisos.push('No se pudieron leer los Pokémon del Frente Batalla.'); }
  }
  // v1.62: Frente Batalla de Platino. Los Pokémon pueden llevar cualquier objeto que no sea clave, MT, MO ni carta
  let equiposFrente = null;
  if (RUTAS_FRENTE4[fam]) { // v1.83: también HeartGold y SoulSilver
    try {
      const R4 = RUTAS_FRENTE4[fam], [mons, ent, sala] = await Promise.all([R4.mons, R4.ent, R4.sala].map(async r => r && narc(await rom.archivo(r))));
      const r = leerFrente4({ mons, ent, sala }, { esp, mov, obj }, conMetro(fam));
      if (r) { frente = r.lista; equiposFrente = r.equipos; objetosFrente = objetos.filter(o => o.bolsillo && o.bolsillo !== 'clave' && !/^(tm|hm)\d/.test(o.id) && !/-mail$|^data-card/.test(o.id)).map(o => o.id); }
    } catch { avisos.push(`No se pudieron leer los Pokémon ${fam === 'dp' ? 'de la Torre' : conMetro(fam) ? 'del Metro' : 'del Frente'} Batalla.`); }
  }
  if (fam === 'b2w2' && frente) try { // v2.00: PWT, Pokémon prestados y Rascacielos Negro o Cavernogal Blanco
    const ar = {}; for (const [k, r] of Object.entries(RUTAS_PWT5)) ar[k] = narc(await rom.archivo(r));
    const r = leerPWT5(ar, decod(txt[BANCO_PWT5]), { esp, mov, obj }, esBlanco2(rom.codigo)); if (!r) throw 0;
    frente = [...frente, ...r.lista]; equiposFrente = [...equiposFrente, ...r.equipos];
  } catch { avisos.push('No se pudieron leer los Pokémon del PWT.'); }
  // v1.40: Torre Batalla de Rubí y Zafiro (va en la misma sección `frente`, con tipo 'torre')
  if (gba && fam === 'rs') {
    try { const r = leerTorre3(gba.datos, { especie: esp, mov, obj }, nEsp.length, nMov.length); if (r) { frente = r.lista; objetosFrente = r.objetosFrente; torreEquipos = r.torreEquipos; } } catch { avisos.push('No se pudieron leer los Pokémon de la Torre Batalla.'); }
  }

  // ---- Objetos del suelo y tiendas de Rojo Fuego y Esmeralda (v1.03)
  let objetos_mapa = null, tiendas = null;
  if (conIA4(fam)) { // v1.54; v1.66: también Diamante y Perla
    try {
      let lugares = []; for (const t of txt) { try { const l = decod(t); if (l.some(x => (fam === 'hgss' ? /^(Ruta|Route|Percorso) 29$/ : /^(Ruta|Route|Percorso) 201$/).test(x)) && l.length < (fam === 'hgss' ? 300 : 200)) { lugares = l; break; } } catch { /* otro */ } }
      const nEnc = narc(await rom.archivo(F.encuentros)).length;
      const r = leerObjetos4({ a9: await rom.arm9(), scr: narc(await rom.archivo(F.guiones)), ev: narc(await rom.archivo(F.eventos)), nEnc, nLug: lugares.length, juego: fam }, { objeto: obj, lugares });
      if (r.objetos_mapa.length) objetos_mapa = r.objetos_mapa;
      if (r.tiendas.length) tiendas = r.tiendas;
      avisos.push(...r.avisos);
    } catch { avisos.push('No se pudieron leer los objetos del suelo ni las tiendas.'); }
  }
  if (fam === 'bw') try { // v1.86
    const o = (await rom.overlays()).find(x => x.id === OV_TIENDAS5);
    const r = leerObjetos5({ scr: narc(await rom.archivo(F.guiones)), ev: narc(await rom.archivo(F.eventos)), cab: narc(await rom.archivo(F.mapas))[0], ov: { d: await rom.overlay(o), ram: o.ram }, a9: await rom.arm9(), base9: 0x2004000, vec: narc(await rom.archivo(RUTA_VECINOS5)) }, { objeto: obj, lugares: textosGen5(txt[LUGARES5]), blanco: /^IRA/.test(rom.codigo), quien: quien5 });
    if (r.objetos_mapa.length) objetos_mapa = r.objetos_mapa; if (r.tiendas.length) tiendas = r.tiendas; avisos.push(...r.avisos);
  } catch { avisos.push('No se pudieron leer los objetos del suelo ni las tiendas.'); }
  if (fam === 'b2w2') try { // v1.97
    const r = leerObjetos5({ scr: narc(await rom.archivo(F.guiones)), ev: narc(await rom.archivo(F.eventos)), cab: narc(await rom.archivo(F.mapas))[0], b2: { listas: narc(await rom.archivo(RUTA_TIENDAS2)), cuentas: narc(await rom.archivo(RUTA_CUENTAS2)) } }, { objeto: obj, lugares: textosGen5(txt[LUGARES5B]) });
    if (r.objetos_mapa.length) objetos_mapa = r.objetos_mapa; if (r.tiendas.length) tiendas = r.tiendas; avisos.push(...r.avisos);
  } catch { avisos.push('No se pudieron leer los objetos del suelo ni las tiendas.'); }
  if (gba && (fam === 'frlg' || fam === 'e' || fam === 'rs')) {
    try { const r = leerObjetos3(gba.datos, { objeto: obj, prefijo: fam === 'e' ? 'em' : fam === 'rs' ? 'rs' : 'fr' }); if (r.objetos_mapa.length) objetos_mapa = r.objetos_mapa; if (r.tiendas.length) tiendas = r.tiendas; avisos.push(...r.avisos); } catch { avisos.push('No se pudieron leer los objetos del suelo ni las tiendas.'); }
  }

  // ---- sprites (solo para este dispositivo)
  let sprites = null;
  if (F.gen === 5) try { sprites = extraerSprites5(narc(await rom.archivo('a/0/0/4')), fam, paraSprites); } catch { sprites = null; }
  if (F.gen === 4) try { sprites = extraerSprites4(narc(await rom.archivo(fam === 'pt' ? 'poketool/pokegra/pl_pokegra.narc' : fam === 'dp' ? 'poketool/pokegra/pokegra.narc' : 'a/0/0/4')), paraSprites); } catch { sprites = null; }
  if (F.gen === 3) try { sprites = extraerSprites3(gba.datos, paraSprites); } catch { sprites = null; }
  if (F.gen === 3 && sprites) try { sprites.objetos = extraerIconos3(gba.datos, indices_juego.objetos); } catch { /* sin iconos: se usan los de internet */ }

  avisos.push('Naturalezas tomadas del juego oficial (no cambian en los hacks).');
  if (F.gen === 4) avisos.push(`4.ª generación: los efectos secundarios de los movimientos se toman del juego oficial${tut3 ? '' : '; los tutores aún no se leen de la ROM'}.`);
  if (F.gen === 3) avisos.push(`3.ª generación: los efectos secundarios y las descripciones de movimientos y habilidades se toman del juego oficial${tut3 || fam === 'rs' ? '' : '; los tutores aún no se leen de la ROM'}.`);
  const nuevos = { especies: especies.filter(e => e.nuevo_hack && !e.forma_de).length, movimientos: movimientos.filter(m => m.nuevo_hack).length, habilidades: habilidades.filter(h => h.nuevo_hack).length };

  // v1.14: mejoras del juego de un hack hecho por Fragua (Rojo Fuego / Verde Hoja)
  let parches3 = null;
  if (gba && (fam === 'frlg' || fam === 'e' || fam === 'rs')) { try { parches3 = leerParches3(gba.datos, gba.o.objetos); } catch { parches3 = null; } } // v1.33: Esmeralda
  if (conIA4(fam)) try { // v1.59: Platino; v1.69: Diamante y Perla; v1.77: HeartGold y SoulSilver
    const lista = await rom.overlays(), ov = async id => { const o = lista.find(x => x.id === id); return { d: await rom.overlay(o), ram: o.ram }; };
    parches3 = leerParches4({ a9: await rom.arm9(), ov5: await ov(JUEGO4[fam].campo), ov6: await ov(JUEGO4[fam].repel), ov16: await ov(JUEGO4[fam].combate), ov84: await ov(JUEGO4[fam].mochila), propios: narc(await rom.archivo(F.guiones))[JUEGO4[fam].guion], juego: fam });
  } catch { parches3 = null; }
  if (fam === 'bw' || fam === 'b2w2') try { // v1.88; v1.99: Negro 2 y Blanco 2
    const lista = await rom.overlays(), ov = async id => { const o = lista.find(x => x.id === id); return { d: await rom.overlay(o), ram: o.ram }; };
    const J = fam === 'bw' ? MEJ_BW : MEJ_B2, trozos = {}; for (const k of ['mapa', 'campo', 'objetos', 'combate', 'datos']) trozos[k] = await ov(J.ov[k]);
    parches3 = leerParches5({ a9: await rom.arm9(), ram9: 0x2004000, guiones: narc(await rom.archivo(F.guiones)), ov: trozos }, J);
  } catch { parches3 = null; }
  if (parches3?.mochilaIdx) { parches3.mochila = parches3.mochilaIdx.map(([k, n]) => ({ objeto: idObjArr[k]?.id ?? mapa.objetos?.[k], n })).filter(x => x.objeto); delete parches3.mochilaIdx; } // v1.61
  // v1.29: coste del Recordador: el índice del objeto pasa a su id
  if (parches3?.recordador?.tipo === 'objeto') { const k = parches3.recordador.objetoIdx, id = idObjArr[k]?.id ?? mapa.objetos?.[k]; parches3.recordador = id ? { tipo: 'objeto', objeto: id } : { tipo: 'gratis' }; }
  // v1.24: división física/especial puesta por Fragua: la categoría sale del byte 10 de cada movimiento
  let division3 = false;
  if (gba && (fam === 'frlg' || fam === 'e' || fam === 'rs')) { // v1.33: Esmeralda
    try {
      const nM = movs.length, cats = leerCategorias3(gba.datos, gba.o.movs, nM);
      if (cats) {
        division3 = true;
        const porId = new Map(idMovArr.map((x, n) => [x?.id, n]));
        for (const m of movimientos) if (m.categoria !== 'estado') { const n = porId.get(m.id); if (n != null) m.categoria = cats[n] >= 10 ? 'especial' : 'fisico'; }
        avisos.push('Esta ROM ya lleva la división física/especial: la categoría de cada movimiento se lee de la ROM.');
      }
    } catch { division3 = false; }
  }
  // v1.23: topes leídos del límite de nivel: si coinciden con los automáticos (equipos de esta ROM), modo automático
  if (parches3?.leidos) {
    const { caps: caps0, final } = parches3.leidos; delete parches3.leidos;
    const auto = calcularHitos({ entrenadores, manifiesto: { codigo_juego: rom.codigo } }, { reto: parches3.reto }, fam);
    const caps = capsDeRom(caps0, auto.hitos) ?? caps0; // v1.33: los hitos partidos (rival de Esmeralda) ocupan dos entradas
    if (caps.length === auto.hitos.length && caps.every((c, k) => c === auto.hitos[k].tope) && final === auto.final.tope) parches3.topes = {};
    else { parches3.topes = Object.fromEntries(auto.hitos.map((h, k) => [h.id, caps[k] ?? h.tope])); parches3.final = final; }
  }

  return {
    paquete: {
      manifiesto: { id: id ?? `rom-${rom.codigo.toLowerCase()}`, nombre: nombre ?? `ROM ${rom.titulo}`, version: '0.2.0', formato: '0.6', extiende: null,
        autor: 'Extraído de la ROM del usuario', comparar_con: F.oficial, juego_base: fam, codigo_juego: rom.codigo ?? null, // v1.08: BPRS, BPGS…
        lectura: { habilidades_dudosas: nHab.length > 256 && !habAltas, ...(habAltas ? { hab_altas: HAB_ALTAS } : {}), ...(vista ? { tmCompat: vista.tmCompat } : {}), ...(salvajes3 >= 0 ? { salvajes3 } : {}), ...(tutores3 > 0 ? { tutores3 } : {}), ...(objetosFrente ? { objetosFrente } : {}), ...(torreEquipos ? { torreEquipos } : {}), ...(equiposFrente ? { equiposFrente } : {}) }, notas: avisos.join(' ') },
      reglas: { ...structuredClone(oficial.reglas), habilidades: true, ...(parches3 ? { parches_gba: parches3 } : {}), ...(division3 ? { categoria_dano: 'por_movimiento' } : {}) },
      tipos, tabla_tipos, especies, movimientos, habilidades, entrenadores, zonas, ...(regalos ? { regalos } : {}), ...(encuentros3 ? { encuentros: encuentros3 } : {}), ...(objetos_mapa ? { objetos_mapa } : {}), ...(frente ? { frente } : {}), ...(tiendas ? { tiendas } : {}),
      naturalezas: structuredClone(oficial.naturalezas), objetos, maquinas: listaMaq.filter(m => movIds.has(m.movimiento)), ...(tut3 ? { tutores: tut3.tutores.filter(t => t.movimiento) } : {}),
      indices_juego,
    },
    sprites,
    info: { titulo: rom.titulo, codigo: rom.codigo, juego: F.nombre, familia: fam, idioma, nuevos },
    avisos,
  };
}

export const leerRomGen5 = leerRomDS;
