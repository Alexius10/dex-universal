// Resumen corto del hack para el inicio y la pantalla Generar (v0.72)
const MEJ = [['limite', 'Límite de nivel'], ['caramelo', 'Caramelo Raro infinito'], ['repelente', 'Repelente infinito'], ['correr', 'Correr con B'], ['mt', 'MT reutilizables'], ['texto', 'Texto rápido'], ['obediencia', 'Obediencia total'], ['botiquin', 'Botiquín'], ['mo', 'MO sin enseñarlas'], ['gsball', 'Celebi (GS Ball)'], ['recordador', 'Recordador de movimientos']];
const PERF = { normal: 'Normal', dificil: 'Difícil', muy_dificil: 'Muy difícil', personal: 'Personalizada' };

export function resumenHack(hack, reglas) {
  const pc = reglas.parches_cristal ?? {}, jc = reglas.jefes_cristal ?? {};
  const mejoras = MEJ.filter(([k]) => pc[k]).map(([, t]) => t);
  const pg = reglas.parches_gba ?? {}; // v1.14: Rojo Fuego / Verde Hoja
  if (pg.tickets) mejoras.push(hack.base.manifiesto.juego_base === 'rs' ? 'Ticket Eón' : 'Tickets de evento');
  if (pg.repelente) mejoras.push('Repelente infinito');
  if (pg.botiquin) mejoras.push('Botiquín');
  if (pg.caramelo) mejoras.push('Caramelo Raro infinito');
  if (pg.recordador) mejoras.push('Recordador de movimientos');
  if (pg.limite) mejoras.push('Límite de nivel');
  if (pg.dobles) mejoras.push('Combates dobles solo con 2 Pokémon');
  if (pg.mo) mejoras.push('MO sin enseñarlas');
  if (pg.correr) mejoras.push('Correr en interiores');
  if (pg.texto) mejoras.push('Texto rápido');
  if (pg.mt) mejoras.push('MT reutilizables');
  if (pg.obediencia) mejoras.push('Obediencia total');
  if (pg.tutores) mejoras.push('Tutores reutilizables');
  const nMejoras = mejoras.length; // las de «Mejoras del juego» (la IA y las curas van en Dificultad)
  if (jc.ia) mejoras.push('IA de los jefes');
  if (jc.curas) mejoras.push('Más curas de los jefes');
  if (reglas.categoria_dano === 'por_movimiento' && ['cristal', 'frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base)) mejoras.push('Físico/especial por movimiento');
  const dc = hack.hijo.receta?.dificultad ?? hack.hijo.fragua?.difCfg;
  const dificultad = dc ? (PERF[dc.perfil] ?? ((dc.perfil?.startsWith('propio:') && dc.nombre) || 'Personalizada')) : 'Original';
  const topes = pc.limite ? (Object.keys(pc.topes ?? {}).length ? 'Personalizados' : 'Automáticos') : null;
  return { mejoras, nMejoras, dificultad, jefesTramos: !!dc?.jefes, topes };
}

// ROM base verificada: CRC32 de las copias limpias que se han comprobado contra No-Intro (españolas)
const LIMPIAS = { 0x964B7A10: 'Amarillo', 0xFF0A6F8A: 'Cristal', 0x9F08064E: 'Rojo Fuego', 0x8C4D3108: 'Esmeralda', 0x2CA11D59: 'Verde Hoja' };
export const esLimpia = crc => crc != null && LIMPIAS[crc >>> 0] != null;
