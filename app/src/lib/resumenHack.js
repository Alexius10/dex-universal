// Resumen corto del hack para el inicio y la pantalla Generar (v0.72)
import { OBJ_EVENTO } from './mejoras.js';
import { textoVario } from './rom/variocolor.js';
const MEJ = [['limite', 'Límite de nivel'], ['caramelo', 'Caramelo Raro infinito'], ['repelente', 'Repelente infinito'], ['correr', 'Correr con B'], ['mt', 'MT reutilizables'], ['texto', 'Texto rápido'], ['obediencia', 'Obediencia total'], ['botiquin', 'Botiquín'], ['mo', 'MO sin enseñarlas'], ['gsball', 'Celebi (GS Ball)'], ['recordador', 'Recordador de movimientos']];
const PERF = { normal: 'Normal', dificil: 'Difícil', muy_dificil: 'Muy difícil', personal: 'Personalizada' };

export function resumenHack(hack, reglas) {
  const pc = reglas.parches_cristal ?? {}, jc = reglas.jefes_cristal ?? {};
  const mejoras = MEJ.filter(([k]) => pc[k]).map(([, t]) => t);
  const pg = reglas.parches_gba ?? {}; // v1.14: Rojo Fuego / Verde Hoja
  if (pg.tickets) mejoras.push(hack.base.manifiesto.juego_base === 'rs' ? 'Ticket Eón' : OBJ_EVENTO.includes(hack.base.manifiesto.juego_base) ? 'Objetos de evento' : 'Tickets de evento');
  if (pg.repelente) mejoras.push('Repelente infinito');
  if (pg.botiquin) mejoras.push('Botiquín');
  if (pg.caramelo) mejoras.push('Caramelo Raro infinito');
  if (pg.recordador) mejoras.push('Recordador de movimientos');
  if (pg.reto) mejoras.push('Modo Reto desde el principio'); // v1.99
  if (pg.claves) mejoras.push('Sistema Clave abierto');
  if (pg.sinTriples) mejoras.push('Triples y rotatorios a individuales');
  if (pg.sinDobles) mejoras.push('Dobles a individuales');
  if (pg.limite) mejoras.push('Límite de nivel');
  if (pg.dobles) mejoras.push('Combates dobles solo con 2 Pokémon');
  if (pg.mo) mejoras.push('MO sin enseñarlas');
  if (pg.correr) mejoras.push('Correr en interiores');
  if (pg.texto) mejoras.push('Texto rápido');
  if (pg.mt) mejoras.push('MT reutilizables');
  if (pg.obediencia) mejoras.push('Obediencia total');
  if (pg.tutores) mejoras.push('Tutores reutilizables');
  for (const [k, t] of [['evonac', 'Evolucionar sin la Pokédex Nacional'], ['vida', 'Barra de vida rápida'], ['miel', 'Árboles de miel sin espera'], ['feebas', 'Feebas en todo su lago'], ['ivev', 'Naturaleza, IV y EV a la vista']]) if (pg[k]) mejoras.push(t); // v1.64
  if (pg.mochila?.length) mejoras.push('Objetos en la mochila al empezar'); // v1.61
  if (pc.variocolor || pg.variocolor) mejoras.push(`Variocolor: ${textoVario(pc.variocolor ?? pg.variocolor)}`); // v2.03
  const nMejoras = mejoras.length; // las de «Mejoras del juego» (la IA y las curas van en Dificultad)
  if (jc.ia) mejoras.push('IA de los jefes');
  if (jc.curas) mejoras.push('Más curas de los jefes');
  if (reglas.categoria_dano === 'por_movimiento' && ['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base)) mejoras.push('Físico/especial por movimiento');
  const dc = hack.hijo.receta?.dificultad ?? hack.hijo.fragua?.difCfg;
  const dificultad = dc ? (PERF[dc.perfil] ?? ((dc.perfil?.startsWith('propio:') && dc.nombre) || 'Personalizada')) : 'Original';
  const topes = pc.limite ? (Object.keys(pc.topes ?? {}).length ? 'Personalizados' : 'Automáticos') : null;
  return { mejoras, nMejoras, dificultad, jefesTramos: !!dc?.jefes, topes };
}

// ROM base verificada: CRC32 de las ediciones españolas originales según las listas públicas de No-Intro (v1.45: todas las admitidas)
const LIMPIAS = {
  0x964B7A10: 'Amarillo', 0x3434A92B: 'Oro', 0x1D9FAAC5: 'Plata', 0xFF0A6F8A: 'Cristal', 0xEB0729CF: 'Rubí', 0xB980FFF5: 'Rubí (rev. 1)', 0xA04F5F0B: 'Zafiro', 0xF2C88931: 'Zafiro (rev. 1)',
  0x8C4D3108: 'Esmeralda', 0x9F08064E: 'Rojo Fuego', 0x2CA11D59: 'Verde Hoja', 0x9B4C38AE: 'Platino', 0xAA3E6B39: 'Diamante', 0x4B3E6450: 'Perla', 0x0E3670CD: 'HeartGold', 0x50238ECB: 'SoulSilver',
  0x2CA88FAA: 'Negro', 0x32657121: 'Blanco', 0x06CE7DD3: 'Negro 2', 0xEA70C572: 'Blanco 2',
};
export const esLimpia = crc => crc != null && LIMPIAS[crc >>> 0] != null;
