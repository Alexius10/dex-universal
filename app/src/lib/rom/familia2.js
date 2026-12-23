// v1.49: qué juego de 2.ª generación es la ROM. Oro y Plata comparten casi todo el motor con Cristal; aquí van las
// diferencias que afectan a los datos (pret/pokegold, comprobadas en las ROM españolas).

/** 'cristal', 'oro' o 'plata', por el título y el código de la cabecera */
export function version2(d) {
  const t = String.fromCharCode(...d.subarray(0x134, 0x143)).toUpperCase();
  if (/CRYSTAL|BYT/.test(t)) return 'cristal';
  return /SLV|AAX/.test(t) ? 'plata' : 'oro';
}
export const esOroPlata = d => version2(d) !== 'cristal';

/** Los juegos que comparten las herramientas de la 2.ª generación */
export const esGen2 = juego => juego === 'cristal' || juego === 'oro-plata';

/** N.º de un comando de script: Cristal añadió uno en el 0x52, así que en Oro y Plata los siguientes van uno antes */
export const cmd2 = (d, n) => (n > 0x52 && esOroPlata(d) ? n - 1 : n);

// v1.50: direcciones de RAM que usan las mejoras del juego. El código de Oro y Plata es casi el mismo que el de Cristal, pero la
// memoria está en otro sitio (símbolos de pret/pokecrystal y pret/pokegold; en las ediciones españolas son iguales, comprobado).
// Cada una, como los dos bytes de la instrucción (bajo, alto).
const w = x => [x & 255, x >> 8];
const CRISTAL = {
  curInput: 0xd03e, curItem: 0xd106, curPartySpecies: 0xd108, curPartyMon: 0xd109, curPartyLevel: 0xd143, tempMonSpecies: 0xd10e, tempMonLevel: 0xd12d,
  putativeMove: 0xd262, namedObject: 0xd265, forceEvolution: 0xd1e9, options: 0xcfcc, alreadyDisobeyed: 0xc6f4, linkMode: 0xc2dc,
  repel: 0xdca1, wildSpecies: 0xd22e, partySpecies: 0xdcd8, partyMoves: 0xdce1, partyHP: 0xdd01, eventos: 0xda72, medallas: 0xd857,
  textoBuffer1: 0xd073, listaLibre: 0xd2a0, escenaAzalea: 0xd990,
};
const ORO_PLATA = {
  curInput: 0xcf29, curItem: 0xd002, curPartySpecies: 0xd004, curPartyMon: 0xd005, curPartyLevel: 0xd040, tempMonSpecies: 0xd00b, tempMonLevel: 0xd02a,
  putativeMove: 0xd14d, namedObject: 0xd151, forceEvolution: 0xd0d2, options: 0xd199, alreadyDisobeyed: 0xcbd2, linkMode: 0xd042,
  repel: 0xd9eb, wildSpecies: 0xd117, partySpecies: 0xda23, partyMoves: 0xda2c, partyHP: 0xda4c, eventos: 0xd7b7, medallas: 0xd57c,
  textoBuffer1: 0xcf6b, listaLibre: 0xdd80, escenaAzalea: 0xd6d4,
};
const bytes = t => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, w(v)]));
const RAM = {
  cristal: { ...bytes(CRISTAL), errantes: [w(0xdfcf), w(0xdfd6)], hRomBank: 0x9d, hTurno: 0xe4, num: CRISTAL, op: false },
  op: { ...bytes(ORO_PLATA), errantes: [w(0xdd1a), w(0xdd21), w(0xdd28)], hRomBank: 0x9f, hTurno: 0xe6, num: ORO_PLATA, op: true },
};
export const ram2 = d => (esOroPlata(d) ? RAM.op : RAM.cristal);
// Final del banco 0, donde van las rutinas de Físico/Especial y del Caramelo Raro: en Oro y Plata el hueco empieza en 0x3F8F
export const BANCO0 = d => (esOroPlata(d) ? { categorias: 0x3f90, caramelo: 0x3fcc } : { categorias: 0x3f84, caramelo: 0x3fc0 });
