// v1.59: comprobación tras generar: la ROM nueva se vuelve a leer desde cero, como si fuera de otro, y se compara con el hack.
// Dice cuántos cambios están y cuáles no. No dice si el juego los usa bien: eso solo se ve jugando.
import { calcularHitos } from './nivelmax.js';
import { conCombateReal } from './mejoras.js';
import { nombreFrente } from './rom/frente4.js';
import { sinRepetidos4 } from './rom/zonas.js';
const SEC = [['especies', 'Pokémon'], ['movimientos', 'Movimiento'], ['entrenadores', 'Entrenador'], ['zonas', 'Salvajes'], ['regalos', 'Regalo'], ['encuentros', 'Combate fijo o intercambio'], ['objetos_mapa', 'Objeto del suelo'], ['tiendas', 'Tienda'], ['maquinas', 'MT'], ['tutores', 'Tutor'], ['frente', 'Frente Batalla']];
const CAMPOS = { stats: 'estadísticas', tipos: 'tipos', habilidades: 'habilidades', habilidad_oculta: 'habilidad', aprendizaje: 'movimientos que aprende', evoluciones: 'evoluciones', nombre: 'nombre', ratio_captura: 'ratio de captura', equipo: 'equipo', objetos: 'objetos', combate: 'tipo de combate', metodos: 'Pokémon', ranuras: 'Pokémon', especie: 'Pokémon', nivel: 'nivel', objeto: 'objeto', movimiento: 'movimiento', potencia: 'potencia', precision: 'precisión', pp: 'PP', tipo: 'tipo', categoria: 'categoría', prioridad: 'prioridad', ia: 'inteligencia' };
const MEJ = { reto: 'Modo Reto desde el principio', claves: 'Sistema Clave abierto', sinTriples: 'Triples y rotatorios a individuales', sinDobles: 'Dobles a individuales', limite: 'Límite de nivel', caramelo: 'Caramelo Raro infinito', repelente: 'Repelente infinito', correr: 'Correr', mt: 'MT reutilizables', texto: 'Texto rápido', obediencia: 'Obediencia total', botiquin: 'Botiquín', mo: 'MO sin enseñarlas', recordador: 'Recordador de movimientos', tickets: 'Tickets u objetos de evento', mochila: 'Objetos en la mochila', dobles: 'Combates dobles solo con 2 Pokémon', tutores: 'Tutores reutilizables', gsball: 'GS Ball', evonac: 'Evolucionar sin la Pokédex Nacional', vida: 'Barra de vida rápida', miel: 'Árboles de miel sin espera', feebas: 'Feebas en todo su lago', ivev: 'Naturaleza, IV y EV a la vista', variocolor: 'Probabilidad de variocolor' };
// lo que no es un cambio del juego: datos internos de lectura y textos que Fragua toma del juego oficial
const FUERA = new Set(['id', 'crudo', 'descripcion', 'descripcion_de', 'descripcion_cambio']);
const orden = v => (Array.isArray(v) ? v.map(orden) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter(k => v[k] !== undefined).map(k => [k, orden(v[k])])) : v);
function claro(s, x) {
  const y = {};
  for (const [k, v] of Object.entries(x)) if (!FUERA.has(k) && !(s === 'tiendas' && k === 'nombre')) y[k] = v;
  if (s === 'tiendas' && y.objetos) y.objetos = [...y.objetos.filter(o => !/^tm\d/.test(o)), ...y.objetos.filter(o => /^tm\d/.test(o))]; // v1.86: al escribir, las MT pasan al final de la lista
  if (s === 'zonas' && y.metodos) y.metodos = sinRepetidos4(y.metodos);
  // v1.88: el dibujo de estación (Deerling, Sawsbuck) lo decide el juego: si el azar repite la misma especie, se conserva
  if (s === 'zonas' && y.metodos) y.metodos = y.metodos.map(m => ({ ...m, ranuras: (m.ranuras ?? []).map(r => (r.crudo ? { ...r, crudo: { ...r.crudo, forma: 0 } } : r)) }));
  if (s === 'entrenadores' && y.equipo) y.equipo = y.equipo.map(({ crudo, iv, ...m }) => m);
  return y;
}
const J = v => JSON.stringify(orden(v)) ?? '';

/** base: la ROM de partida; hack: lo que se pidió; leido: lo que hay en la ROM nueva. { total, bien, mal: [texto], extra: [texto] } */
export function verificarRom(base, hack, leido) {
  if (hack.reglas?.parches_gba) hack = { ...hack, entrenadores: conCombateReal(hack.entrenadores, base.entrenadores, hack.reglas, base.reglas) }; // v1.90
  let total = 0; const mal = [], extra = [];
  for (const [s, que] of SEC) {
    if (!hack[s]?.length) continue;
    const B = new Map((base[s] ?? []).map(x => [x.id, x])), N = new Map((leido[s] ?? []).map(x => [x.id, x]));
    for (const x of hack[s]) {
      const b = B.get(x.id); if (!b) continue;
      let n = N.get(x.id);
      // una tienda que crece se cambia de sitio en la ROM y con él su identificador: se busca por lo que vende
      if (!n && s === 'tiendas') n = leido.tiendas.find(t => !B.has(t.id) && J(t.objetos) === J(x.objetos));
      const cx = claro(s, x), cb = claro(s, b), cn = n ? claro(s, n) : null, ks = [...new Set([...Object.keys(cx), ...Object.keys(cb)])];
      const cambiados = ks.filter(k => J(cx[k]) !== J(cb[k]));
      if (cambiados.length) total++;
      const nombre = `${s === 'frente' ? nombreFrente(base.manifiesto?.juego_base) : que}: ${x.nombre ?? x.lugar ?? x.id}`;
      if (!cn) { (cambiados.length ? mal : extra).push(`${nombre} (no aparece)`); continue; }
      const no = cambiados.filter(k => J(cn[k]) !== J(cx[k])), otros = ks.filter(k => !cambiados.includes(k) && J(cn[k]) !== J(cb[k]));
      const di = l => l.map(k => CAMPOS[k] ?? k.replaceAll('_', ' ')).join(', ');
      if (no.length) mal.push(`${nombre} (${di(no)})`);
      else if (otros.length) extra.push(`${nombre} (${di(otros)})`);
    }
  }
  for (const r of ['parches_gba', 'parches_cristal']) {
    const h = hack.reglas?.[r] ?? {}, b = base.reglas?.[r] ?? {}, n = leido.reglas?.[r] ?? {};
    // el coste del Recordador, los objetos de la mochila y los topes cuentan además de si la mejora está puesta
    const topes = (p, x) => { try { const c = calcularHitos({ ...p, manifiesto: base.manifiesto }, x, r === 'parches_gba' ? base.manifiesto?.juego_base : undefined); return J([c.hitos.map(y => y.tope), c.final.tope]); } catch { return ''; } };
    const V = (p, x, k) => (!x[k] ? '' : k === 'limite' ? topes(p, x) : k === 'recordador' || k === 'mochila' || k === 'variocolor' ? J(x[k]) : '1');
    const ks = Object.keys(MEJ), no = ks.filter(k => V(hack, h, k) !== V(base, b, k)); // las mejoras cuentan como un cambio, igual que en el resto de la app
    const fallan = ks.filter(k => V(leido, n, k) !== V(hack, h, k)).map(k => MEJ[k]);
    if (no.length || fallan.length) total++;
    if (fallan.length) mal.push(`Mejoras del juego: ${fallan.join(', ')}`);
  }
  if ((hack.reglas?.categoria_dano ?? '') !== (base.reglas?.categoria_dano ?? '')) { total++; if ((leido.reglas?.categoria_dano ?? '') !== (hack.reglas?.categoria_dano ?? '')) mal.push('División física/especial'); }
  return { total, bien: total - mal.length, mal, extra };
}
