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
