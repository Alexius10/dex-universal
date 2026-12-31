// v1.87: en Negro y Blanco, dos de los que intercambian contigo (Geles y Bertín) te retan después con el Pokémon que les diste, ya evolucionado.
// Al cambiar lo que piden, cambia también el de su equipo.
import { mejoresMovimientos, movsDe } from './dificultad.js';
const AMIGOS_B2 = { 'b2-trato-terracota': () => 699, 'b2-trato-terracota-2': () => 700 }; // v1.98: Corina, de Pueblo Terracota, saca el mismo que le has dado, a nivel 65 o más
const AMIGOS = { 'bw-trato-esmalte': m => (/^IRA/i.test(m?.codigo_juego ?? '') ? 516 : 517), 'bw-trato-fayenza': () => 515 };

/** Entrenadores que hay que cambiar para que lleven lo que piden los intercambios de la lista: [entrenador nuevo…] */
export function amigosTrato5(p, encuentros, entrenadores) {
  const b2 = p.manifiesto?.juego_base === 'b2w2', quien = b2 ? AMIGOS_B2 : AMIGOS; if (!b2 && p.manifiesto?.juego_base !== 'bw') return [];
  const E = new Map(p.especies.map(e => [e.id, e])), out = [];
  for (const x of encuentros ?? []) {
    const n = x.pide && quien[x.id]?.(p.manifiesto), t0 = n && (entrenadores ?? []).find(t => t.indice === n); if (!t0?.equipo?.length) continue;
    const especie = ((b2 ? null : E.get(x.pide)?.evoluciones) ?? []).find(v => E.has(v.a))?.a ?? x.pide; if (t0.equipo[0].especie === especie) continue;
    const t = structuredClone(t0), m = t.equipo[0]; m.especie = especie; if (m.crudo) m.crudo = { ...m.crudo, forma: 0 };
    if (t.con_movimientos) m.movimientos = mejoresMovimientos(E.get(especie), b2 ? 65 : m.nivel, movsDe(p));
    out.push(t);
  }
  return out;
}
