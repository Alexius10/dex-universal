// Resumen de jefes (v0.69, Cristal): los jefes en el orden habitual de la partida, con el tramo de la dificultad y el tope del
// límite de nivel que tienes cuando llegas a ellos. Los combates del rival tienen tres variantes según el inicial que elijas.
import { calcularHitos } from './nivelmax.js';
import { tramoCristal } from './dificultad.js';

const e = (c, n) => `cr-ent-${c}-${n}`;
const rival = (k, v) => e(9, 3 * k - 3 + v); // v = 1..3
// [etiqueta, lista de ids (o función por variante del rival), id del hito del límite]
export const ORDEN_JEFES = [
  { lugar: 'Ciudad Cerezo', ids: v => [rival(1, v)], hito: 'johto1' },
  { lugar: 'Gimnasio de Ciudad Malva', ids: () => [e(1, 1)], hito: 'johto1' },
  { lugar: 'Gimnasio de Pueblo Azalea', ids: () => [e(3, 1)], hito: 'johto2' },
  { lugar: 'Pueblo Azalea', ids: v => [rival(2, v)], hito: 'rival-azalea' },
  { lugar: 'Gimnasio de Ciudad Trigal', ids: () => [e(2, 1)], hito: 'johto3' },
  { lugar: 'Torre Quemada', ids: v => [rival(3, v)], hito: 'rival-torre' },
  { lugar: 'Gimnasio de Ciudad Iris', ids: () => [e(4, 1)], hito: 'johto4' },
  { lugar: 'Gimnasio de Ciudad Orquídea', ids: () => [e(7, 1)], hito: 'johto5' },
  { lugar: 'Gimnasio de Ciudad Olivo', ids: () => [e(6, 1)], hito: 'johto5' },
  { lugar: 'Gimnasio de Pueblo Caoba', ids: () => [e(5, 1)], hito: 'johto5' },
  { lugar: 'Escondite Rocket', ids: () => [e(51, 4), e(55, 2)], hito: 'escondite' },
  { lugar: 'Subterráneo de Trigal', ids: v => [rival(4, v)], hito: 'rival-subterraneo' },
  { lugar: 'Torre Radio', ids: () => [e(51, 1), e(51, 2), e(51, 3), e(55, 1)], hito: 'torre-radio' },
  { lugar: 'Gimnasio de Ciudad Endrino', ids: () => [e(8, 1)], hito: 'johto8' },
  { lugar: 'Calle Victoria', ids: v => [rival(5, v)], hito: 'rival-victoria' },
  { lugar: 'Alto Mando', ids: () => [e(11, 1), e(15, 1), e(13, 1), e(14, 1), e(16, 1)], hito: 'will' },
  // v0.74: el rival del Monte Moon antes que los líderes de Kanto (se suele encontrar pronto en Kanto)
  { lugar: 'Monte Moon (rival)', ids: v => [e(42, v)], hito: 'kanto1' },
  { lugar: 'Kanto', ids: () => [17, 18, 19, 21, 26, 35, 46, 64].map(c => e(c, 1)), hito: 'kanto1' },
  { lugar: 'Monte Plateado', ids: () => [e(63, 1)], hito: null },
];
// Líderes que se pueden ganar en cualquier orden: el tope es el del n-ésimo hito de su grupo, por nivel (como el límite)
const GRUPO = [
  { ids: [e(7, 1), e(6, 1), e(5, 1)], pre: 'johto', desde: 5 },
  { ids: [17, 18, 19, 21, 26, 35, 46, 64].map(c => e(c, 1)), pre: 'kanto', desde: 1 },
];
const HITO_DE = { 'cr-ent-11-1': 'will', 'cr-ent-15-1': 'koga', 'cr-ent-13-1': 'bruno', 'cr-ent-14-1': 'karen', 'cr-ent-16-1': 'lance' };

// v0.98: Rojo Fuego / Verde Hoja. Los combates del rival van de tres en tres (según el inicial del jugador), en el mismo
// orden en todos. Koga, Sabrina y Blaine se pueden hacer en otro orden; se ponen en el más habitual.
const f = n => `entrenador-${n}`;
const rivalF = n => v => [f(n + v - 1)];
export const ORDEN_FRLG = [
  { lugar: 'Pueblo Paleta (Laboratorio del Prof. Oak)', ids: rivalF(326) },
  { lugar: 'Ruta 22', ids: rivalF(329) },
  { lugar: 'Gimnasio de Ciudad Plateada', ids: () => [f(414)] },
  { lugar: 'Puente Pepita', ids: rivalF(332) },
  { lugar: 'Gimnasio de Ciudad Celeste', ids: () => [f(415)] },
  { lugar: 'S.S. Anne', ids: rivalF(426) },
  { lugar: 'Gimnasio de Ciudad Carmín', ids: () => [f(416)] },
  { lugar: 'Torre Pokémon', ids: rivalF(429) },
  { lugar: 'Gimnasio de Ciudad Azulona', ids: () => [f(417)] },
  { lugar: 'Ciudad Azulona (Team Rocket)', ids: () => [f(348)] },
  { lugar: 'Silph S.A.', ids: v => [f(432 + v - 1), f(349)] },
  { lugar: 'Gimnasio de Ciudad Fucsia', ids: () => [f(418)] },
  { lugar: 'Gimnasio de Ciudad Azafrán', ids: () => [f(420)] },
  { lugar: 'Gimnasio de Isla Canela', ids: () => [f(419)] },
  { lugar: 'Gimnasio de Ciudad Verde', ids: () => [f(350)] },
  { lugar: 'Ruta 22 (antes de la Liga)', ids: rivalF(435) },
  { lugar: 'Alto Mando', ids: v => [f(410), f(411), f(412), f(413), f(438 + v - 1)] },
  { lugar: 'Alto Mando (revancha)', ids: v => [f(735), f(736), f(737), f(738), f(739 + v - 1)] },
];
// v1.30: Esmeralda. El rival es Aura (si juegas con chica, Bruno con los mismos equipos); sus combates van según su
// inicial: Mudkip, Treecko y Torchic. Orden habitual de la historia.
const rivalE = (...ns) => v => [f(ns[v - 1])];
export const ORDEN_E = [
  { lugar: 'Ruta 103 (rival)', ids: rivalE(529, 532, 535) },
  { lugar: 'Gimnasio de Ciudad Férrica', ids: () => [f(265)] },
  { lugar: 'Ciudad Férrica (rival)', ids: rivalE(600, 768, 769) },
  { lugar: 'Gimnasio de Pueblo Azuliza', ids: () => [f(266)] },
  { lugar: 'Ruta 110 (rival)', ids: rivalE(530, 533, 536) },
  { lugar: 'Ciudad Malvalona (Blasco)', ids: () => [f(656)] },
  { lugar: 'Gimnasio de Ciudad Malvalona', ids: () => [f(267)] },
  { lugar: 'Monte Cenizo (Team Magma)', ids: () => [f(597), f(602)] },
  { lugar: 'Gimnasio de Pueblo Lavacalda', ids: () => [f(268)] },
  { lugar: 'Gimnasio de Ciudad Petalia', ids: () => [f(269)] },
  { lugar: 'Instituto Meteorológico (Team Aqua)', ids: () => [f(32)] },
  { lugar: 'Ruta 119 (rival)', ids: rivalE(531, 534, 537) },
  { lugar: 'Gimnasio de Ciudad Arborada', ids: () => [f(270)] },
  { lugar: 'Ciudad Calagua (rival)', ids: rivalE(664, 665, 666) },
  { lugar: 'Guarida Magma', ids: () => [f(732), f(601)] },
  { lugar: 'Guarida Aqua', ids: () => [f(30)] },
  { lugar: 'Gimnasio de Ciudad Algaria', ids: () => [f(271)] },
  { lugar: 'Centro Espacial (Team Magma)', ids: () => [f(514), f(734)] },
  { lugar: 'Caverna Abisal (Team Aqua)', ids: () => [f(33), f(34)] },
  { lugar: 'Gimnasio de Arrecípolis', ids: () => [f(272)] },
  { lugar: 'Calle Victoria (Blasco)', ids: () => [f(519)] },
  { lugar: 'Liga Pokémon', ids: () => [f(261), f(262), f(263), f(264), f(335)] },
  { lugar: 'Cascada Meteoro (Máximo)', ids: () => [f(804)] },
];
// v1.37: Rubí/Zafiro (pret/pokeruby). Rival: Aura (Bruno si juegas con chica), mismos equipos; en Rubí luchas contra el
// Equipo Magma y en Zafiro contra el Aqua.
const ORDEN_RS = z => [
  { lugar: 'Ruta 103 (rival)', ids: rivalE(529, 532, 535) },
  { lugar: 'Gimnasio de Ciudad Férrica', ids: () => [f(265)] },
  { lugar: 'Gimnasio de Pueblo Azuliza', ids: () => [f(266)] },
  { lugar: 'Ruta 110 (rival)', ids: rivalE(530, 533, 536) },
  { lugar: 'Ciudad Malvalona (Blasco)', ids: () => [f(656)] },
  { lugar: 'Gimnasio de Ciudad Malvalona', ids: () => [f(267)] },
  { lugar: `Monte Cenizo (Equipo ${z ? 'Aqua' : 'Magma'})`, ids: () => (z ? [f(31), f(35)] : [f(597), f(602)]) },
  { lugar: 'Gimnasio de Pueblo Lavacalda', ids: () => [f(268)] },
  { lugar: 'Gimnasio de Ciudad Petalia', ids: () => [f(269)] },
  { lugar: `Instituto Meteorológico (Equipo ${z ? 'Aqua' : 'Magma'})`, ids: () => [f(z ? 32 : 599)] },
  { lugar: 'Ruta 119 (rival)', ids: rivalE(531, 534, 537) },
  { lugar: 'Gimnasio de Ciudad Arborada', ids: () => [f(270)] },
  { lugar: 'Ciudad Calagua (rival)', ids: rivalE(664, 665, 666) },
  { lugar: `Guarida del Equipo ${z ? 'Aqua' : 'Magma'}`, ids: () => [f(z ? 30 : 596)] },
  { lugar: 'Gimnasio de Ciudad Algaria', ids: () => [f(271)] },
  { lugar: `Caverna Abisal (Equipo ${z ? 'Aqua' : 'Magma'})`, ids: () => (z ? [f(33), f(34)] : [f(600), f(601)]) },
  { lugar: 'Gimnasio de Arrecípolis', ids: () => [f(272)] },
  { lugar: 'Calle Victoria (Blasco)', ids: () => [f(519)] },
  { lugar: 'Liga Pokémon', ids: () => [f(261), f(262), f(263), f(264), f(335)] },
];
// v1.53: Platino (pret/pokeplatinum). Los combates del rival van de tres en tres. Orden de la historia.
export const ORDEN_PT = [
  { lugar: 'Ruta 201 (rival)', ids: rivalF(850) },
  { lugar: 'Ruta 203 (rival)', ids: rivalF(247) },
  { lugar: 'Gimnasio de Ciudad Pirita', ids: () => [f(246)] },
  { lugar: 'Valle Eólico (Equipo Galaxia)', ids: () => [f(295)] },
  { lugar: 'Gimnasio de Ciudad Vetusta', ids: () => [f(315)] },
  { lugar: 'Edificio Galaxia de Ciudad Vetusta', ids: () => [f(406)] },
  { lugar: 'Gimnasio de Ciudad Corazón', ids: () => [f(318)] },
  { lugar: 'Ruta 209 (rival)', ids: rivalF(470) },
  { lugar: 'Gimnasio de Ciudad Rocavelo', ids: () => [f(317)] },
  { lugar: 'Gimnasio de Ciudad Pradera', ids: () => [f(316)] },
  { lugar: 'Ciudad Pradera (rival)', ids: rivalF(473) },
  { lugar: 'Pueblo Caelestis (Equipo Galaxia)', ids: () => [f(913)] },
  { lugar: 'Ciudad Canal (rival)', ids: rivalF(476) },
  { lugar: 'Gimnasio de Ciudad Canal', ids: () => [f(250)] },
  { lugar: 'Lago Valor (Equipo Galaxia)', ids: () => [f(408)] },
  { lugar: 'Lago Veraz (Equipo Galaxia)', ids: () => [f(405)] },
  { lugar: 'Gimnasio de Ciudad Puntaneva', ids: () => [f(319)] },
  { lugar: 'Edificio Galaxia de Ciudad Rocavelo', ids: () => [f(403), f(409)] },
  { lugar: 'Columna Lanza (Equipo Galaxia)', ids: () => [f(528), f(407)] },
  { lugar: 'Mundo Distorsión', ids: () => [f(404)] },
  { lugar: 'Gimnasio de Ciudad Marina', ids: () => [f(320)] },
  { lugar: 'Liga Pokémon (rival)', ids: rivalF(479) },
  { lugar: 'Alto Mando', ids: () => [f(261), f(262), f(263), f(264), f(267)] },
  { lugar: 'Zona de Combate', ids: () => [f(921), f(922)] },
  { lugar: 'Montaña Dura (Equipo Galaxia)', ids: () => [f(926), f(927)] },
  { lugar: 'Zona Sobrevivir (rival)', ids: rivalF(837) },
  { lugar: 'Café Revancha (revanchas)', ids: () => [858, 857, 860, 854, 859, 856, 853, 855].map(f) },
  { lugar: 'Alto Mando (revancha)', ids: () => [866, 867, 868, 869, 870].map(f) },
  { lugar: 'Zona Sobrevivir (rival, tras 20 victorias en la Liga)', ids: rivalF(871) },
];
// v1.65: Diamante y Perla
export const ORDEN_DP = [
  { lugar: 'Ruta 203 (rival)', ids: rivalF(247) },
  { lugar: 'Gimnasio de Ciudad Pirita', ids: () => [f(246)] },
  { lugar: 'Valle Eólico (Equipo Galaxia)', ids: () => [f(295)] },
  { lugar: 'Gimnasio de Ciudad Vetusta', ids: () => [f(315)] },
  { lugar: 'Edificio Galaxia de Ciudad Vetusta', ids: () => [f(406)] },
  { lugar: 'Ruta 209 (rival)', ids: rivalF(470) },
  { lugar: 'Gimnasio de Ciudad Rocavelo', ids: () => [f(317)] },
  { lugar: 'Gimnasio de Ciudad Pradera', ids: () => [f(316)] },
  { lugar: 'Ciudad Pradera (rival)', ids: rivalF(473) },
  { lugar: 'Gimnasio de Ciudad Corazón', ids: () => [f(318)] },
  { lugar: 'Ciudad Canal (rival)', ids: rivalF(476) },
  { lugar: 'Gimnasio de Ciudad Canal', ids: () => [f(250)] },
  { lugar: 'Lago Valor (Equipo Galaxia)', ids: () => [f(408)] },
  { lugar: 'Lago Veraz (Equipo Galaxia)', ids: () => [f(405)] },
  { lugar: 'Gimnasio de Ciudad Puntaneva', ids: () => [f(319)] },
  { lugar: 'Edificio Galaxia de Ciudad Rocavelo', ids: () => [f(403), f(409)] },
  { lugar: 'Columna Lanza (Equipo Galaxia)', ids: () => [f(528), f(407), f(404)] },
  { lugar: 'Gimnasio de Ciudad Marina', ids: () => [f(320)] },
  { lugar: 'Liga Pokémon (rival)', ids: rivalF(479) },
  { lugar: 'Alto Mando', ids: () => [f(261), f(262), f(263), f(264), f(267)] },
  { lugar: 'Zona de Combate (rival)', ids: rivalF(837) },
  { lugar: 'Zona de Combate (rival, tras 20 victorias en la Liga)', ids: rivalF(840) },
];
// v1.74: HeartGold y SoulSilver. Variantes del rival: con Chikorita, Cyndaquil o Totodile
const rivalH = (...ns) => v => [f(ns[v - 1])];
export const ORDEN_HGSS = [
  { lugar: 'Ciudad Cerezo (rival)', ids: rivalH(495, 496, 497) },
  { lugar: 'Gimnasio de Ciudad Malva', ids: () => [f(20)] },
  { lugar: 'Pozo Slowpoke (Team Rocket)', ids: () => [f(486)] },
  { lugar: 'Gimnasio de Pueblo Azalea', ids: () => [f(21)] },
  { lugar: 'Pueblo Azalea (rival)', ids: rivalH(1, 266, 269) },
  { lugar: 'Gimnasio de Ciudad Trigal', ids: () => [f(30)] },
  { lugar: 'Torre Quemada (rival)', ids: rivalH(263, 267, 270) },
  { lugar: 'Gimnasio de Ciudad Iris', ids: () => [f(31)] },
  { lugar: 'Ciudad Orquídea (Eusine)', ids: () => [f(498)] },
  { lugar: 'Gimnasio de Ciudad Orquídea', ids: () => [f(34)] },
  { lugar: 'Gimnasio de Ciudad Olivo', ids: () => [f(33)] },
  { lugar: 'Escondite Rocket de Pueblo Caoba', ids: () => [f(488), f(479)] },
  { lugar: 'Gimnasio de Pueblo Caoba', ids: () => [f(32)] },
  { lugar: 'Torre Radio (Petrel)', ids: () => [f(487)] },
  { lugar: 'Subterráneo de Trigal (rival)', ids: rivalH(288, 289, 271) },
  { lugar: 'Torre Radio (Team Rocket)', ids: () => [f(706), f(478), f(485)] },
  { lugar: 'Gimnasio de Ciudad Endrino', ids: () => [f(35)] },
  { lugar: 'Calle Victoria (rival)', ids: rivalH(264, 268, 272) },
  { lugar: 'Alto Mando', ids: () => [245, 247, 418, 246, 244].map(f) },
  { lugar: 'Kanto', ids: () => [255, 258, 256, 257, 254, 253, 259, 261].map(f) },
  { lugar: 'Monte Moon (rival)', ids: rivalH(285, 286, 287) },
  { lugar: 'Guarida Dragón (Lance y Débora)', ids: () => [f(733), f(734)] },
  { lugar: 'Meseta Añil (rival)', ids: rivalH(489, 490, 491) },
  { lugar: 'Alto Mando (revancha)', ids: () => [702, 703, 704, 705, 701].map(f) },
  { lugar: 'Dojo Karate de Ciudad Azafrán (revanchas)', ids: () => [712, 713, 714, 715, 716, 717, 718, 719, 720, 721, 722, 723, 724, 725, 726, 727].map(f) },
  { lugar: 'Monte Plateado (Rojo)', ids: () => [f(260)] },
  { lugar: 'Cataratas Tohjo (Giovanni, evento)', ids: () => [f(700)] },
];
// v1.85: Negro y Blanco. Variantes de Cheren y Bel según tu inicial: Snivy, Tepig u Oshawott
const rivalB = (...ns) => v => ns.map(n => f(n + v - 1));
export const ORDEN_BW = blanco => [
  { lugar: 'Pueblo Arcilla (Bel y Cheren)', ids: rivalB(59, 53) },
  { lugar: 'Pueblo Terracota (N)', ids: () => [f(64)] },
  { lugar: 'Ruta 2 (Bel)', ids: rivalB(498) },
  { lugar: 'Ciudad Gres (Cheren)', ids: rivalB(287) },
  { lugar: 'Gimnasio de Ciudad Gres', ids: v => [f([11, 13, 12][v - 1])] },
  { lugar: 'Ruta 3 (Cheren)', ids: rivalB(56) },
  { lugar: 'Ciudad Esmalte (N)', ids: () => [f(65)] },
  { lugar: 'Gimnasio de Ciudad Esmalte', ids: () => [f(21)] },
  { lugar: 'Gimnasio de Ciudad Porcelana', ids: () => [f(22)] },
  { lugar: 'Acceso de Ciudad Porcelana (Bel)', ids: rivalB(507) },
  { lugar: 'Ruta 4 (Cheren)', ids: rivalB(403) },
  { lugar: 'Ciudad Mayólica (N)', ids: () => [f(89)] },
  { lugar: 'Gimnasio de Ciudad Mayólica', ids: () => [f(23)] },
  { lugar: 'Ruta 5 (Cheren)', ids: rivalB(90) },
  { lugar: 'Ciudad Fayenza (Bel)', ids: rivalB(491) },
  { lugar: 'Gimnasio de Ciudad Fayenza', ids: () => [f(24)] },
  { lugar: 'Cueva Electrorroca (N)', ids: () => [f(218)] },
  { lugar: 'Gimnasio de Ciudad Loza', ids: () => [f(25)] },
  { lugar: 'Monte Tuerca (Cheren)', ids: rivalB(539) },
  { lugar: 'Gimnasio de Ciudad Teja', ids: () => [f(131)] },
  { lugar: 'Ruta 8 (Bel)', ids: rivalB(494) },
  { lugar: 'Gimnasio de Ciudad Caolín', ids: () => [f(blanco ? 132 : 133)] },
  { lugar: 'Ruta 10 (Cheren)', ids: rivalB(588) },
  { lugar: 'Alto Mando', ids: () => [228, 229, 230, 231].map(f) },
  { lugar: 'Palacio de N', ids: () => [f(blanco ? 586 : 587), f(232)] },
  { lugar: 'Pueblo Arenisca (Cintia)', ids: () => [f(567)] },
  { lugar: 'Pueblo Arcilla (Bel, tras la Liga)', ids: rivalB(594) },
  { lugar: 'Calle Victoria (Cheren, tras la Liga)', ids: rivalB(591) },
  { lugar: 'Alto Mando (revancha) y Mirto', ids: () => [563, 564, 565, 566, 407].map(f) },
  { lugar: 'Ciudad Porcelana (GAME FREAK)', ids: () => [f(542)] },
];
// v1.96: Negro 2 y Blanco 2. Variantes de Matís según tu inicial: Snivy, Tepig u Oshawott. Los del modo Reto son registros aparte
export const ORDEN_B2W2 = blanco => [
  { lugar: 'Ciudad Engobe (Matís)', ids: rivalB(161) },
  { lugar: 'Rancho Ocre (Matís)', ids: rivalB(166) },
  { lugar: 'Gimnasio de Ciudad Engobe', ids: () => [f(156), f(764)] },
  { lugar: 'Gimnasio de Ciudad Hormigón', ids: () => [f(157), f(765)] },
  { lugar: 'Ciudad Porcelana (GAME FREAK)', ids: () => [f(592), f(357)] },
  { lugar: 'Gimnasio de Ciudad Porcelana', ids: () => [f(154), f(766)] },
  { lugar: 'Ruta 4 (Acromo)', ids: () => [f(358)] },
  { lugar: 'Gimnasio de Ciudad Mayólica', ids: () => [f(153), f(767)] },
  { lugar: 'Ciudad Fayenza (Ruga)', ids: () => [f(346)] },
  { lugar: 'Gimnasio de Ciudad Fayenza', ids: () => [f(158), f(768)] },
  { lugar: 'Gimnasio de Ciudad Loza', ids: () => [f(155), f(769)] },
  { lugar: 'Pueblo Arenisca (Matís)', ids: rivalB(378) },
  { lugar: 'Pueblo Ladrillo (Menek)', ids: () => [f(704)] },
  { lugar: 'Gimnasio de Ciudad Caolín', ids: () => [f(159), f(770)] },
  { lugar: 'Ciudad Caolín (Equipo Plasma)', ids: () => [f(584), f(583)] },
  { lugar: 'Gimnasio de Ciudad Marga', ids: () => [f(160), f(771)] },
  { lugar: 'Fragata Plasma', ids: () => [497, 347, 348, 498, 499, 344].map(f) },
  { lugar: 'Boquete Gigante (Ghechis)', ids: () => [f(345)] },
  { lugar: 'Calle Victoria (Matís)', ids: rivalB(684) },
  { lugar: 'Alto Mando', ids: () => [38, 40, 39, 41, 341].map(f) },
  { lugar: 'Alto Mando (modo Reto)', ids: () => [772, 773, 774, 775, 776].map(f) },
  { lugar: 'Pueblo Ocre (Mirto)', ids: () => [f(582)] },
  { lugar: 'Pueblo Arenisca (Matís, tras la Liga)', ids: rivalB(693) },
  { lugar: 'Ciudad Fayenza (Matís, tras la Liga)', ids: rivalB(696) },
  { lugar: 'Ciudad Gres (Zeo, Maíz y Millo)', ids: () => [f(494), f(495), f(496)] },
  { lugar: 'Ciudad Teja (Trío Sombrío)', ids: () => [f(687), f(688), f(689)] },
  { lugar: 'Fragata Plasma (Acromo, tras la Liga)', ids: () => [f(813)] },
  { lugar: 'Palacio de N (N)', ids: () => [blanco ? 6 : 5, 782, 783, 784, 785].map(f) },
  { lugar: 'Alto Mando (revancha)', ids: () => [143, 145, 144, 146, 536].map(f) },
  { lugar: 'Alto Mando (revancha, modo Reto)', ids: () => [777, 778, 779, 780, 781].map(f) },
  { lugar: 'Pueblo Arenisca (Cintia)', ids: () => [f(456)] },
  { lugar: 'Ciudad Porcelana (GAME FREAK, tras la Liga)', ids: () => [f(140), f(591)] },
];
const esZafiro = p => /^AXP/.test(p.manifiesto?.codigo_juego ?? '');
const esFR = p => ['frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(p.manifiesto?.juego_base);

/**
 * p: paquete del hack; variante: 1-3 (inicial del jugador para el rival).
 * Devuelve [{ lugar, entrenadores: [{ t, tramo, tope }] }]
 */
export function resumenJefes(p, variante = 1) {
  const E = new Map((p.entrenadores ?? []).map(t => [t.id, t]));
  const pc = p.reglas?.parches_cristal;
  const hit = pc?.limite ? calcularHitos(p, pc) : null;
  const tope = id => (id == null ? hit?.final.tope : hit?.hitos.find(h => h.id === id)?.tope) ?? null;
  const maxNv = id => Math.max(0, ...(E.get(id)?.equipo ?? []).map(m => m.nivel ?? 0));
  const rango = (ids, id) => [...ids].sort((a, b) => maxNv(a) - maxNv(b)).indexOf(id);
  const out = [];
  if (esFR(p)) {
    // v1.29: tope del límite de nivel de Rojo Fuego / Verde Hoja: el del hito de ese combate; los líderes por su orden de nivel
    const pg = p.reglas?.parches_gba;
    const jb = p.manifiesto?.juego_base;
    const hf = pg?.limite ? calcularHitos(p, pg, jb) : null; // v1.33: también Esmeralda (sus líderes van en orden fijo y tienen su hito)
    const lideres = jb === 'e' || jb === 'rs' || jb === 'pt' || jb === 'dp' || jb === 'hgss' || jb === 'bw' || jb === 'b2w2' ? [] : [414, 415, 416, 417, 418, 420, 419, 350].map(f);
    const topeFR = id => {
      if (!hf) return null;
      const h = hf.hitos.find(x => x.ents?.includes(id) || (jb === 'hgss' && x.de?.includes(id))) ?? (lideres.includes(id) ? hf.hitos.find(x => x.id === `med${rango(lideres, id) + 1}`) : null);
      return h?.tope ?? null;
    };
    for (const b of jb === 'e' ? ORDEN_E : jb === 'rs' ? ORDEN_RS(esZafiro(p)) : jb === 'pt' ? ORDEN_PT : jb === 'dp' ? ORDEN_DP : jb === 'hgss' ? ORDEN_HGSS : jb === 'bw' ? ORDEN_BW(/^IRA/.test(p.manifiesto?.codigo_juego ?? '')) : jb === 'b2w2' ? ORDEN_B2W2(/^IRD/.test(p.manifiesto?.codigo_juego ?? '')) : ORDEN_FRLG) {
      const ents = b.ids(variante).map(id => E.get(id)).filter(t => t?.equipo?.length).map(t => ({ t, tramo: t.jefe?.tramo ?? null, tope: topeFR(t.id) }));
      if (ents.length) out.push({ lugar: b.lugar, entrenadores: ents });
    }
    return out;
  }
  for (const b of ORDEN_JEFES) {
    const ents = [];
    for (const id of b.ids(variante)) {
      const t = E.get(id);
      if (!t?.equipo?.length) continue;
      // los líderes de Kanto y los de Orquídea/Olivo/Caoba pueden ganarse en otro orden: se toma su propio hito
      let h = HITO_DE[id] ?? b.hito;
      const g = GRUPO.find(x => x.ids.includes(id));
      if (g) h = `${g.pre}${g.desde + rango(g.ids, id)}`;
      ents.push({ t, tramo: tramoCristal(t), tope: hit ? tope(h) : null });
    }
    if (ents.length) out.push({ lugar: b.lugar, entrenadores: ents });
  }
  return out;
}

/** Nombre del inicial con el que el rival sale en la variante v (su primer combate) */
export function inicialRival(p, v) {
  const t = (p.entrenadores ?? []).find(x => x.id === (['e', 'rs'].includes(p.manifiesto?.juego_base) ? f([529, 532, 535][v - 1]) : p.manifiesto?.juego_base === 'dp' ? f(247 + v - 1) : p.manifiesto?.juego_base === 'bw' ? f(53 + v - 1) : p.manifiesto?.juego_base === 'b2w2' ? f(161 + v - 1) : p.manifiesto?.juego_base === 'hgss' ? f(495 + v - 1) : p.manifiesto?.juego_base === 'pt' ? f(850 + v - 1) : esFR(p) ? f(326 + v - 1) : rival(1, v)));
  return t?.equipo?.at(-1)?.especie ?? null;
}
