// Límite de nivel de Cristal (v0.51): lista de hitos y topes.
// Los hitos y sus condiciones son regla propia de Fragua; las banderas de evento son las del juego (pret/pokecrystal,
// comprobadas en la ROM española). Los entrenadores son «cr-ent-<clase>-<n>».
// Tope automático = nivel más alto del equipo de ese combate, nunca menor que el del hito anterior.

const ent = (c, ...ns) => ns.map(n => `cr-ent-${c}-${n}`);
const RIVAL = (k) => ent(9, 3 * k - 2, 3 * k - 1, 3 * k);
// grupo: los líderes que pueden ganarse en cualquier orden comparten grupo; el n.º de medalla toma el n-ésimo nivel más bajo
// v1.50: tipo 3 = la escena del mapa (byte bajo de su dirección) ha llegado a un valor (byte alto); tipo 4 = bandera (Pozo Slowpoke
// despejado) y el rival de Pueblo Azalea ya no espera. `antes`: la bandera de los parches v0.51-v1.49, que estaba activa desde el
// principio (o, en el Campeón, se borraba al volver a la Meseta Añil). `op`: el número en Oro y Plata, si es otro.
export const HITOS_CRISTAL = [
  { id: 'johto1', tipo: 1, numero: 1, nombre: '1.ª medalla de Johto', ents: ent(1, 1) },
  { id: 'johto2', tipo: 1, numero: 2, nombre: '2.ª medalla de Johto', ents: ent(3, 1) },
  { id: 'rival-azalea', tipo: 4, numero: 43, antes: 1727, nombre: 'Rival en Pueblo Azalea', ents: RIVAL(2) },
  { id: 'johto3', tipo: 1, numero: 3, nombre: '3.ª medalla de Johto', ents: ent(2, 1) },
  { id: 'rival-torre', tipo: 0, numero: 1733, nombre: 'Rival en la Torre Quemada', ents: RIVAL(3) },
  { id: 'johto4', tipo: 1, numero: 4, nombre: '4.ª medalla de Johto', ents: ent(4, 1) },
  { id: 'johto5', tipo: 1, numero: 5, nombre: '5.ª medalla de Johto', grupo: 'johto567' },
  { id: 'johto6', tipo: 1, numero: 6, nombre: '6.ª medalla de Johto', grupo: 'johto567' },
  { id: 'escondite', tipo: 0, numero: 1396, nombre: 'Escondite Rocket (ejecutivos)', ents: [...ent(51, 4), ...ent(55, 2)] },
  { id: 'johto7', tipo: 1, numero: 7, nombre: '7.ª medalla de Johto', grupo: 'johto567' },
  { id: 'rival-subterraneo', tipo: 3, numero: 0x1b5, op: 0x1e9, antes: 1729, nombre: 'Rival en el subterráneo de Trigal', ents: RIVAL(4) },
  { id: 'torre-radio', tipo: 0, numero: 1393, nombre: 'Torre Radio (ejecutivos)', ents: [...ent(51, 1, 2, 3), ...ent(55, 1)] },
  { id: 'johto8', tipo: 1, numero: 8, nombre: '8.ª medalla de Johto', ents: ent(8, 1) },
  { id: 'rival-victoria', tipo: 3, numero: 0x1b7, op: 0x1eb, antes: 1730, nombre: 'Rival en la Calle Victoria', ents: RIVAL(5) },
  { id: 'will', tipo: 0, numero: 1464, nombre: 'Alto Mando 1', ents: ent(11, 1) },
  { id: 'koga', tipo: 0, numero: 1465, nombre: 'Alto Mando 2', ents: ent(15, 1) },
  { id: 'bruno', tipo: 0, numero: 1466, nombre: 'Alto Mando 3', ents: ent(13, 1) },
  { id: 'karen', tipo: 0, numero: 1467, nombre: 'Alto Mando 4', ents: ent(14, 1) },
  { id: 'lance', tipo: 0, numero: 68, antes: 1468, nombre: 'Campeón', ents: ent(16, 1) },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: `kanto${n}`, tipo: 2, numero: n, nombre: `${n}.ª medalla de Kanto`, grupo: 'kanto' })),
];
// Oro y Plata: las mismas banderas (pret/pokegold); la del rival de la Torre Quemada no se activa hasta mucho después, así que va por escena
export const HITOS_ORO_PLATA = HITOS_CRISTAL.map(h => (h.id === 'rival-torre' ? { ...h, tipo: 3, numero: 0x1df } : h.op ? { ...h, numero: h.op } : h));
export const hitosGen2 = juego => (juego === 'oro-plata' ? HITOS_ORO_PLATA : HITOS_CRISTAL);
/** Hito que corresponde a un registro leído de la ROM (también de los parches antiguos) */
export const hitoDeRom = (h, juego) => hitosGen2(juego).find(y => (y.tipo === h.tipo && y.numero === h.numero) || (h.tipo === 0 && y.antes === h.numero));
// v1.23: Rojo Fuego / Verde Hoja. tipo 0 = ganar a alguno de esos entrenadores (bandera 0x500 + n.º), tipo 1 = n medallas
const entG = (...ns) => ns.map(n => `entrenador-${n}`);
const R3 = a => entG(a, a + 1, a + 2);
export const HITOS_FRLG = [
  { id: 'rival-lab', tipo: 0, nombre: 'Rival en el laboratorio', ents: R3(326) },
  { id: 'rival-r22', tipo: 0, nombre: 'Rival en la Ruta 22', ents: R3(329) },
  { id: 'med1', tipo: 1, numero: 1, nombre: '1.ª medalla', grupo: 'kanto3' },
  { id: 'rival-pepita', tipo: 0, nombre: 'Rival en el Puente Pepita', ents: R3(332) },
  { id: 'med2', tipo: 1, numero: 2, nombre: '2.ª medalla', grupo: 'kanto3' },
  { id: 'rival-anne', tipo: 0, nombre: 'Rival en el S.S. Anne', ents: R3(426) },
  { id: 'med3', tipo: 1, numero: 3, nombre: '3.ª medalla', grupo: 'kanto3' },
  { id: 'rival-torre', tipo: 0, nombre: 'Rival en la Torre Pokémon', ents: R3(429) },
  { id: 'med4', tipo: 1, numero: 4, nombre: '4.ª medalla', grupo: 'kanto3' },
  { id: 'giovanni-escondite', tipo: 0, nombre: 'Giovanni en el Escondite Rocket', ents: entG(348) },
  { id: 'rival-silph', tipo: 0, nombre: 'Rival en Silph S.A.', ents: R3(432) },
  { id: 'giovanni-silph', tipo: 0, nombre: 'Giovanni en Silph S.A.', ents: entG(349) },
  { id: 'med5', tipo: 1, numero: 5, nombre: '5.ª medalla', grupo: 'kanto3' },
  { id: 'med6', tipo: 1, numero: 6, nombre: '6.ª medalla', grupo: 'kanto3' },
  { id: 'med7', tipo: 1, numero: 7, nombre: '7.ª medalla', grupo: 'kanto3' },
  { id: 'med8', tipo: 1, numero: 8, nombre: '8.ª medalla', grupo: 'kanto3' },
  { id: 'rival-r22b', tipo: 0, nombre: 'Rival en la Ruta 22 (antes de la Liga)', ents: R3(435) },
  { id: 'lorelei', tipo: 0, nombre: 'Alto Mando 1', ents: entG(410) },
  { id: 'bruno', tipo: 0, nombre: 'Alto Mando 2', ents: entG(411) },
  { id: 'agatha', tipo: 0, nombre: 'Alto Mando 3', ents: entG(412) },
  { id: 'lance', tipo: 0, nombre: 'Alto Mando 4', ents: entG(413) },
  { id: 'campeon', tipo: 0, nombre: 'Campeón', ents: R3(438) },
  { id: 'lorelei2', tipo: 0, nombre: 'Alto Mando 1 (revancha)', ents: entG(735) },
  { id: 'bruno2', tipo: 0, nombre: 'Alto Mando 2 (revancha)', ents: entG(736) },
  { id: 'agatha2', tipo: 0, nombre: 'Alto Mando 3 (revancha)', ents: entG(737) },
  { id: 'lance2', tipo: 0, nombre: 'Alto Mando 4 (revancha)', ents: entG(738) },
  { id: 'campeon2', tipo: 0, nombre: 'Campeón (revancha)', ents: R3(739) },
];
// v1.33: Esmeralda. El rival es Aura (jugando con chico) o Bruno (con chica), con tres equipos según tu inicial: cada
// hito del rival lleva los 6 entrenadores; al escribirlo en la ROM se parte en dos (ver hitosParaRom).
const RIV = (aura, bruno) => [...entG(...aura), ...entG(...bruno)];
export const HITOS_E = [
  { id: 'rival-r103', tipo: 0, nombre: 'Rival en la Ruta 103', ents: RIV([529, 532, 535], [520, 523, 526]) },
  { id: 'med1', tipo: 1, numero: 1, nombre: '1.ª medalla', ents: entG(265) },
  { id: 'rival-ferrica', tipo: 0, nombre: 'Rival en Ciudad Férrica', ents: RIV([600, 768, 769], [593, 592, 599]) },
  { id: 'med2', tipo: 1, numero: 2, nombre: '2.ª medalla', ents: entG(266) },
  { id: 'rival-r110', tipo: 0, nombre: 'Rival en la Ruta 110', ents: RIV([530, 533, 536], [521, 524, 527]) },
  { id: 'blasco1', tipo: 0, nombre: 'Blasco en Ciudad Malvalona', ents: entG(656) },
  { id: 'med3', tipo: 1, numero: 3, nombre: '3.ª medalla', ents: entG(267) },
  { id: 'magma-cenizo', tipo: 0, nombre: 'Team Magma en el Monte Cenizo', ents: entG(597, 602) },
  { id: 'med4', tipo: 1, numero: 4, nombre: '4.ª medalla', ents: entG(268) },
  { id: 'med5', tipo: 1, numero: 5, nombre: '5.ª medalla', ents: entG(269) },
  { id: 'aqua-instituto', tipo: 0, nombre: 'Team Aqua en el Instituto Meteorológico', ents: entG(32) },
  { id: 'rival-r119', tipo: 0, nombre: 'Rival en la Ruta 119', ents: RIV([531, 534, 537], [522, 525, 528]) },
  { id: 'med6', tipo: 1, numero: 6, nombre: '6.ª medalla', ents: entG(270) },
  { id: 'rival-calagua', tipo: 0, nombre: 'Rival en Ciudad Calagua', ents: RIV([664, 665, 666], [661, 662, 663]) },
  { id: 'magma-guarida', tipo: 0, nombre: 'Guarida Magma', ents: entG(732, 601) },
  { id: 'aqua-guarida', tipo: 0, nombre: 'Guarida Aqua', ents: entG(30) },
  { id: 'med7', tipo: 1, numero: 7, nombre: '7.ª medalla', ents: entG(271) },
  { id: 'espacial', tipo: 0, nombre: 'Team Magma en el Centro Espacial', ents: entG(514, 734) },
  { id: 'abisal', tipo: 0, nombre: 'Team Aqua en la Caverna Abisal', ents: entG(33, 34) },
  { id: 'med8', tipo: 1, numero: 8, nombre: '8.ª medalla', ents: entG(272) },
  { id: 'blasco2', tipo: 0, nombre: 'Blasco en la Calle Victoria', ents: entG(519) },
  { id: 'am1', tipo: 0, nombre: 'Alto Mando 1', ents: entG(261) },
  { id: 'am2', tipo: 0, nombre: 'Alto Mando 2', ents: entG(262) },
  { id: 'am3', tipo: 0, nombre: 'Alto Mando 3', ents: entG(263) },
  { id: 'am4', tipo: 0, nombre: 'Alto Mando 4', ents: entG(264) },
  { id: 'campeon', tipo: 0, nombre: 'Campeón', ents: entG(335) },
];
// v1.37: Rubí/Zafiro (pret/pokeruby). z: Zafiro (Equipo Aqua) o Rubí (Equipo Magma).
export const HITOS_RS = z => [
  { id: 'rival-r103', tipo: 0, nombre: 'Rival en la Ruta 103', ents: RIV([529, 532, 535], [520, 523, 526]) },
  { id: 'med1', tipo: 1, numero: 1, nombre: '1.ª medalla', ents: entG(265) },
  { id: 'med2', tipo: 1, numero: 2, nombre: '2.ª medalla', ents: entG(266) },
  { id: 'rival-r110', tipo: 0, nombre: 'Rival en la Ruta 110', ents: RIV([530, 533, 536], [521, 524, 527]) },
  { id: 'blasco1', tipo: 0, nombre: 'Blasco en Ciudad Malvalona', ents: entG(656) },
  { id: 'med3', tipo: 1, numero: 3, nombre: '3.ª medalla', ents: entG(267) },
  { id: 'equipo-cenizo', tipo: 0, nombre: `Equipo ${z ? 'Aqua' : 'Magma'} en el Monte Cenizo`, ents: z ? entG(31, 35) : entG(597, 602) },
  { id: 'med4', tipo: 1, numero: 4, nombre: '4.ª medalla', ents: entG(268) },
  { id: 'med5', tipo: 1, numero: 5, nombre: '5.ª medalla', ents: entG(269) },
  { id: 'equipo-instituto', tipo: 0, nombre: `Equipo ${z ? 'Aqua' : 'Magma'} en el Instituto Meteorológico`, ents: entG(z ? 32 : 599) },
  { id: 'rival-r119', tipo: 0, nombre: 'Rival en la Ruta 119', ents: RIV([531, 534, 537], [522, 525, 528]) },
  { id: 'med6', tipo: 1, numero: 6, nombre: '6.ª medalla', ents: entG(270) },
  { id: 'rival-calagua', tipo: 0, nombre: 'Rival en Ciudad Calagua', ents: RIV([664, 665, 666], [661, 662, 663]) },
  { id: 'equipo-guarida', tipo: 0, nombre: `Guarida del Equipo ${z ? 'Aqua' : 'Magma'}`, ents: entG(z ? 30 : 596) },
  { id: 'med7', tipo: 1, numero: 7, nombre: '7.ª medalla', ents: entG(271) },
  { id: 'abisal', tipo: 0, nombre: `Equipo ${z ? 'Aqua' : 'Magma'} en la Caverna Abisal`, ents: z ? entG(33, 34) : entG(600, 601) },
  { id: 'med8', tipo: 1, numero: 8, nombre: '8.ª medalla', ents: entG(272) },
  { id: 'blasco2', tipo: 0, nombre: 'Blasco en la Calle Victoria', ents: entG(519) },
  { id: 'am1', tipo: 0, nombre: 'Alto Mando 1', ents: entG(261) },
  { id: 'am2', tipo: 0, nombre: 'Alto Mando 2', ents: entG(262) },
  { id: 'am3', tipo: 0, nombre: 'Alto Mando 3', ents: entG(263) },
  { id: 'am4', tipo: 0, nombre: 'Alto Mando 4', ents: entG(264) },
  { id: 'campeon', tipo: 0, nombre: 'Campeón', ents: entG(335) },
];
// v1.61: Platino. El rival de la Ruta 201 no cuenta: si se pierde, la historia sigue y el tope se quedaría en el de su equipo.
export const HITOS_PT = [
  { id: 'rival-r203', tipo: 0, nombre: 'Rival en la Ruta 203', ents: R3(247) },
  { id: 'med1', tipo: 1, numero: 1, nombre: '1.ª medalla', ents: entG(246) },
  { id: 'eolico', tipo: 0, nombre: 'Equipo Galaxia en el Valle Eólico', ents: entG(295) },
  { id: 'med2', tipo: 1, numero: 2, nombre: '2.ª medalla', ents: entG(315) },
  { id: 'edificio-vetusta', tipo: 0, nombre: 'Equipo Galaxia en Ciudad Vetusta', ents: entG(406) },
  { id: 'med3', tipo: 1, numero: 3, nombre: '3.ª medalla', ents: entG(318) },
  { id: 'rival-r209', tipo: 0, nombre: 'Rival en la Ruta 209', ents: R3(470) },
  { id: 'med4', tipo: 1, numero: 4, nombre: '4.ª medalla', ents: entG(317) },
  { id: 'med5', tipo: 1, numero: 5, nombre: '5.ª medalla', ents: entG(316) },
  { id: 'rival-pradera', tipo: 0, nombre: 'Rival en Ciudad Pradera', ents: R3(473) },
  { id: 'caelestis', tipo: 0, nombre: 'Helio en Pueblo Caelestis', ents: entG(913) },
  { id: 'rival-canal', tipo: 0, nombre: 'Rival en Ciudad Canal', ents: R3(476) },
  { id: 'med6', tipo: 1, numero: 6, nombre: '6.ª medalla', ents: entG(250) },
  { id: 'lago-valor', tipo: 0, nombre: 'Equipo Galaxia en el Lago Valor', ents: entG(408) },
  { id: 'lago-veraz', tipo: 0, nombre: 'Equipo Galaxia en el Lago Veraz', ents: entG(405) },
  { id: 'med7', tipo: 1, numero: 7, nombre: '7.ª medalla', ents: entG(319) },
  { id: 'helio-rocavelo', tipo: 0, nombre: 'Helio en Ciudad Rocavelo', ents: entG(403) },
  { id: 'saturno', tipo: 0, nombre: 'Saturno en Ciudad Rocavelo', ents: entG(409) },
  { id: 'columna-lanza', tipo: 0, nombre: 'Equipo Galaxia en la Columna Lanza', ents: entG(528, 407) },
  { id: 'distorsion', tipo: 0, nombre: 'Helio en el Mundo Distorsión', ents: entG(404) },
  { id: 'med8', tipo: 1, numero: 8, nombre: '8.ª medalla', ents: entG(320) },
  { id: 'rival-liga', tipo: 0, nombre: 'Rival en la Liga Pokémon', ents: R3(479) },
  { id: 'am1', tipo: 0, nombre: 'Alto Mando 1', ents: entG(261) },
  { id: 'am2', tipo: 0, nombre: 'Alto Mando 2', ents: entG(262) },
  { id: 'am3', tipo: 0, nombre: 'Alto Mando 3', ents: entG(263) },
  { id: 'am4', tipo: 0, nombre: 'Alto Mando 4', ents: entG(264) },
  { id: 'campeon', tipo: 0, nombre: 'Campeona', ents: entG(267) },
];
// v1.69: Diamante y Perla: los mismos combates con los mismos números, sin los que solo tiene Platino; Fantina es la 5.ª medalla y Brega la 3.ª
const HP = id => HITOS_PT.find(h => h.id === id);
export const HITOS_DP = [HP('rival-r203'), HP('med1'), HP('eolico'), HP('med2'), HP('edificio-vetusta'), HP('rival-r209'), { ...HP('med3'), ents: entG(317) }, { ...HP('med4'), ents: entG(316) }, HP('rival-pradera'), { ...HP('med5'), ents: entG(318) },
  HP('rival-canal'), HP('med6'), HP('lago-valor'), HP('lago-veraz'), HP('med7'), HP('helio-rocavelo'), HP('saturno'), { ...HP('columna-lanza') }, { ...HP('distorsion'), id: 'helio-lanza', nombre: 'Helio en la Columna Lanza' }, HP('med8'), HP('rival-liga'), HP('am1'), HP('am2'), HP('am3'), HP('am4'), HP('campeon')];
// v1.78: HeartGold y SoulSilver. Las medallas de Johto y Kanto van en la misma cuenta (de 1 a 16). Fuera: el rival de Ciudad Cerezo (si se
// pierde, la historia sigue), Eusine, el rival del Monte Moon y las revanchas, que se pueden saltar. El tope final es el equipo de Rojo.
export const HITOS_HG = [
  { id: 'med1', tipo: 1, numero: 1, nombre: '1.ª medalla de Johto', ents: entG(20) },
  { id: 'pozo', tipo: 0, nombre: 'Team Rocket en el Pozo Slowpoke', ents: entG(486) },
  { id: 'med2', tipo: 1, numero: 2, nombre: '2.ª medalla de Johto', ents: entG(21) },
  { id: 'rival-azalea', tipo: 0, nombre: 'Rival en Pueblo Azalea', ents: entG(1, 266, 269) },
  { id: 'med3', tipo: 1, numero: 3, nombre: '3.ª medalla de Johto', ents: entG(30) },
  { id: 'rival-torre', tipo: 0, nombre: 'Rival en la Torre Quemada', ents: entG(263, 267, 270) },
  { id: 'med4', tipo: 1, numero: 4, nombre: '4.ª medalla de Johto', ents: entG(31) },
  { id: 'med5', tipo: 1, numero: 5, nombre: '5.ª medalla de Johto', grupo: 'johtoHG' },
  { id: 'med6', tipo: 1, numero: 6, nombre: '6.ª medalla de Johto', grupo: 'johtoHG' },
  { id: 'escondite', tipo: 0, nombre: 'Escondite Rocket de Pueblo Caoba', ents: entG(479) },
  { id: 'med7', tipo: 1, numero: 7, nombre: '7.ª medalla de Johto', grupo: 'johtoHG' },
  { id: 'petrel', tipo: 0, nombre: 'Petrel en la Torre Radio', ents: entG(487) },
  { id: 'rival-subterraneo', tipo: 0, nombre: 'Rival en el subterráneo de Ciudad Trigal', ents: entG(288, 289, 271) },
  { id: 'torre-radio', tipo: 0, nombre: 'Team Rocket en la Torre Radio', ents: entG(485) },
  { id: 'med8', tipo: 1, numero: 8, nombre: '8.ª medalla de Johto', ents: entG(35) },
  { id: 'rival-victoria', tipo: 0, nombre: 'Rival en la Calle Victoria', ents: entG(264, 268, 272) },
  ...[245, 247, 418, 246].map((n, k) => ({ id: `am${k + 1}`, tipo: 0, nombre: `Alto Mando ${k + 1}`, ents: entG(n) })),
  { id: 'campeon', tipo: 0, nombre: 'Campeón', ents: entG(244) },
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(n => ({ id: `kanto${n}`, tipo: 1, numero: 8 + n, nombre: `${n}.ª medalla de Kanto`, grupo: 'kantoHG' })),
];
const FINAL_HG = entG(260);
// v1.89: Negro y Blanco. Fuera: los combates de tu habitación (si pierdes, la historia sigue) y todo lo de después de la historia. Cheren y Bel, sus tres variantes
const RB = (id, nombre, n) => ({ id, tipo: 0, nombre, ents: entG(n, n + 1, n + 2) }), MB = (k, ...n) => ({ id: `med${k}`, tipo: 1, numero: k, nombre: `${k}.ª medalla`, ents: entG(...n) }), NB = (id, nombre, ...n) => ({ id, tipo: 0, nombre, ents: entG(...n) });
export const HITOS_BW = blanco => [
  NB('n-terracota', 'N en Pueblo Terracota', 64), RB('bel-r2', 'Bel en la Ruta 2', 498), RB('cheren-gres', 'Cheren en Ciudad Gres', 287), MB(1, 11, 12, 13), RB('cheren-r3', 'Cheren en la Ruta 3', 56), NB('n-esmalte', 'N en Ciudad Esmalte', 65),
  MB(2, 21), MB(3, 22), RB('bel-r4', 'Bel en el acceso a la Ruta 4', 507), RB('cheren-r4', 'Cheren en la Ruta 4', 403), NB('n-mayolica', 'N en Ciudad Mayólica', 89), MB(4, 23), RB('cheren-r5', 'Cheren en la Ruta 5', 90), RB('bel-fayenza', 'Bel en Ciudad Fayenza', 491),
  MB(5, 24), NB('n-electrorroca', 'N en la Cueva Electrorroca', 218), MB(6, 25), RB('cheren-tuerca', 'Cheren en el Monte Tuerca', 539), MB(7, 131), RB('bel-r8', 'Bel en la Ruta 8', 494), MB(8, blanco ? 132 : 133), RB('cheren-r10', 'Cheren en la Ruta 10', 588),
  { id: 'am', tipo: 2, nombre: 'Alto Mando (los cuatro, en el orden que quieras)', ents: entG(228, 229, 230, 231) }, NB('n-palacio', 'N en su palacio', blanco ? 586 : 587), NB('ghechis', 'Ghechis', 232),
];
/** v1.99: Negro 2 y Blanco 2. Fuera: el rival de Ciudad Engobe (si pierdes, la historia sigue), los combates que te puedes saltar y todo lo de después de la Liga.
 *  En el modo Reto, los líderes, el Alto Mando y la Campeona son registros aparte: valen los dos para dar por ganado el combate; el tope sale del que toque. En Reto
 *  el juego sube además a cada entrenador lo que diga el sitio (de 1 a 5 niveles; «mas») */
const JB = (id, nombre, mas, ents, reto) => ({ id, tipo: 0, nombre, ents: entG(...ents, ...(reto ?? [])), niv: entG(...ents), nivReto: entG(...(reto ?? ents)), mas });
const MB2 = (k, mas, n) => ({ ...JB(`med${k}`, `${k}.ª medalla`, mas, [n], [763 + k]), tipo: 1, numero: k });
export const HITOS_B2W2 = () => [
  JB('rival-rancho', 'Rival en el Rancho Ocre', 1, [166, 167, 168]), MB2(1, 1, 156), MB2(2, 1, 157), MB2(3, 2, 154), JB('acromo-r4', 'Acromo en la Ruta 4', 2, [358]), MB2(4, 2, 153), JB('ruga', 'Ruga en Ciudad Fayenza', 3, [346]), MB2(5, 3, 158), MB2(6, 3, 155),
  JB('rival-arenisca', 'Rival en Pueblo Arenisca', 4, [378, 379, 380]), JB('menek-ladrillo', 'Menek en Pueblo Ladrillo', 4, [704]), MB2(7, 4, 159), JB('plasma-caolin', 'Equipo Plasma en Ciudad Caolín', 4, [584]), MB2(8, 4, 160),
  JB('acromo-fragata', 'Acromo en la Fragata Plasma', 4, [344]), JB('ghechis', 'Ghechis en el Boquete Gigante', 4, [345]), JB('rival-victoria', 'Rival en la Calle Victoria', 4, [684, 685, 686]),
  { ...JB('am', 'Alto Mando (los cuatro, en el orden que quieras)', 4, [38, 39, 40, 41], [772, 773, 774, 775]), tipo: 2, ents: entG(38, 39, 40, 41), otros: entG(772, 773, 774, 775) }, JB('campeona', 'Campeona', 4, [341], [776]),
];
/** v1.33: hitos para la tabla de la ROM (3.ª gen): cada entrada admite 3 entrenadores. Un hito con más (el rival de
 *  Esmeralda: Aura y Bruno) se parte en dos entradas seguidas: la segunda lleva el tope del hito siguiente, así que ganar
 *  a cualquiera de los dos deja el tope del siguiente hito (la rutina toma el tope de la entrada siguiente a la última ganada). */
export function hitosParaRom(hitos, final) {
  const out = [];
  hitos.forEach((h, k) => {
    const idx = h.tipo === 0 ? h.ents.map(id => Number(id.replace('entrenador-', ''))) : [];
    if (h.tipo === 2) { const l = h.ents.map(id => Number(id.replace('entrenador-', ''))); out.push({ tipo: 2, tope: h.tope, indices: [l[0], l.length, ...(h.otros ? [Number(h.otros[0].replace('entrenador-', ''))] : [])] }); return; } // v1.89: hay que ganar a todos (números seguidos)
    if (idx.length <= 3) { out.push({ tipo: h.tipo, numero: h.numero, tope: h.tope, indices: idx }); return; }
    const sig = hitos[k + 1]?.tope ?? final;
    out.push({ tipo: 0, tope: h.tope, indices: idx.slice(0, 3) }, { tipo: 0, tope: sig, indices: idx.slice(3, 6) });
  });
  return out;
}
/** v1.33: topes leídos de la ROM → uno por hito (se salta la segunda entrada de los hitos partidos) */
export function capsDeRom(caps, lista) {
  const r = []; let k = 0;
  for (const h of lista) { r.push(caps[k]); k += h.tipo === 0 && (h.ents?.length ?? 0) > 3 ? 2 : 1; }
  return k === caps.length ? r : null;
}
const GRUPOS = { johtoHG: entG(34, 33, 32), kantoHG: entG(255, 258, 256, 257, 254, 253, 259, 261), kanto3: entG(414, 415, 416, 417, 418, 420, 419, 350), johto567: [...ent(7, 1), ...ent(6, 1), ...ent(5, 1)], kanto: [17, 18, 19, 21, 26, 35, 46, 64].flatMap(c => ent(c, 1)) };
const FINAL = ent(63, 1); // Rojo, en el Monte Plateado

const maxNv = t => Math.max(0, ...(t?.equipo ?? []).map(m => m.nivel ?? 0));

/**
 * Hitos con su tope automático y el efectivo.
 * cfg = { topes: {id: n}, final: n|null } (reglas.parches_cristal). Devuelve { hitos: [...], final: {auto, tope, quien} }.
 */
export function calcularHitos(p, cfg = {}, juego = 'cristal') {
  const LISTA = juego === 'hgss' ? HITOS_HG : juego === 'pt' ? HITOS_PT : juego === 'dp' ? HITOS_DP : juego === 'b2w2' ? HITOS_B2W2() : juego === 'bw' ? HITOS_BW(/^IRA/.test(p.manifiesto?.codigo_juego ?? '')) : juego === 'frlg' ? HITOS_FRLG : juego === 'e' ? HITOS_E : juego === 'rs' ? HITOS_RS(/^AXP/.test(p.manifiesto?.codigo_juego ?? '')) : hitosGen2(p.manifiesto?.juego_base), FIN = ['frlg', 'e', 'rs', 'pt', 'dp', 'bw', 'b2w2'].includes(juego) ? [] : juego === 'hgss' ? FINAL_HG : FINAL;
  const E = new Map((p.entrenadores ?? []).map(t => [t.id, t]));
  const nombreDe = ids => [...new Set(ids.map(id => E.get(id)?.nombre).filter(Boolean))].map(n => n.replace(/ n\.º.*$/, '')).join(' / ');
  // Grupos: el n-ésimo de cada grupo es el n-ésimo combate más flojo
  const ordenGrupo = Object.fromEntries(Object.entries(GRUPOS).map(([g, ids]) => [g, ids.map(id => ({ id, nv: maxNv(E.get(id)) })).filter(x => E.has(x.id)).sort((a, b) => a.nv - b.nv)]));
  const usados = {};
  let previo = 0;
  const hitos = LISTA.map(h => {
    let ids = h.ents ?? [];
    if (h.grupo) { const k = usados[h.grupo] = (usados[h.grupo] ?? 0) + 1; const x = ordenGrupo[h.grupo][k - 1]; ids = x ? [x.id] : []; }
    if (h.niv) ids = cfg.reto ? h.nivReto : h.niv; // v1.99
    const suyo = Math.max(0, ...ids.map(id => maxNv(E.get(id)))), nv = suyo && Math.min(100, suyo + (cfg.reto && h.mas ? h.mas : 0));
    const auto = Math.max(previo, nv || previo);
    const manual = cfg.topes?.[h.id];
    const tope = Number.isInteger(manual) ? manual : auto;
    const baja = tope < previo;
    previo = Math.max(previo, tope);
    return { ...h, de: ids, baja, quien: h.grupo ? `${nombreDe(ids)}${h.grupo === 'johto567' || h.grupo === 'johtoHG' || h.grupo === 'kantoHG' || h.grupo === 'kanto3' ? ' (en orden de nivel)' : ''}` : nombreDe(ids), nivelEquipo: nv, auto, tope, manual: Number.isInteger(manual) };
  });
  const nvFinal = Math.max(...FIN.map(id => maxNv(E.get(id))), 0);
  const autoF = Math.max(previo, nvFinal || 100);
  const tf = Number.isInteger(cfg.final) ? cfg.final : autoF;
  return { hitos, final: { auto: autoF, tope: tf, manual: Number.isInteger(cfg.final), quien: nombreDe(FIN) } };
}
