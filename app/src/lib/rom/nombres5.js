// v1.87: nombres de Pokémon y movimientos de Negro y Blanco. Van en varios bancos de los textos del sistema:
// - Pokémon: 70 (normales) y 284 (en mayúsculas). Las descripciones de la Pokédex (235 y 236) nombran a otros, y los personajes también.
// - Movimientos: 203, 286 (en mayúsculas) y 13 («¡X ha usado Lanzallamas!», tres frases por movimiento).
// Las palabras del chat fácil (bancos 101 a 124) no se tocan: van en orden alfabético.
import { abrirTextos5, cerrarTextos5, cambiarTrozo5, codificar5, ajustar5, plano5 } from './textos5.js';

const BANCOS = { ESP: 70, ESP_MAY: 284, POKEDEX: [235, 236], MOTES: 35, MOV: 203, MOV_MAY: 286, USA: 13 };
export const BANCOS_B2 = { ESP: 90, ESP_MAY: 486, POKEDEX: [442, 449], MOTES: 37, MOV: 403, MOV_MAY: 488, USA: 16 }; // v1.98: Negro 2 y Blanco 2
const LARGO_ESP = 10, LARGO_MOV = 12, ANCHO_MOV = 72; // el más ancho del original («Fuegosagrado»)
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Cambia todos los nombres de m (viejo → nuevo) que haya en la línea, a la vez. Un espacio del nombre puede ser un salto de línea. null si no hay ninguno */
export function renombrar5(c, m, re) {
  const puestos = []; let r = c;
  for (let v; (v = cambiarTrozo5(r, re, q => { puestos.push(m.get(q[1].replace('\n', ' '))); return String.fromCharCode(0xe000 + puestos.length - 1); })); r = v);
  puestos.forEach((n, k) => { r = cambiarTrozo5(r, new RegExp(String.fromCharCode(0xe000 + k)), n); });
  return puestos.length ? r : null;
}
export const reNombres5 = l => new RegExp(`(?<![\\p{L}])(${[...l].sort((a, b) => b.length - a.length).map(n => esc(n).replaceAll(' ', '[ \\n]')).join('|')})(?![\\p{L}])`, 'u');

/** sis e his: { n, banco, poner } de los textos del sistema y de la historia; vale: letra que el juego sabe dibujar; ancho: su anchura */
export function escribirNombres5({ sis, his, ancho, vale }, especies, movimientos, { ESP, ESP_MAY, POKEDEX, MOTES, MOV, MOV_MAY, USA } = BANCOS) {
  const cambios = [], noAplicados = [], abiertos = new Map(), tocados = new Set();
  const banco = k => { if (!abiertos.has(k)) abiertos.set(k, abrirTextos5(sis.banco(k))); return abiertos.get(k); };
  const poner = (k, i, s) => { const t = banco(k); if (!t[i]) return; const c = [...codificar5(s), 0xffff]; c.marca = t[i].marca; t[i] = c; tocados.add(k); };
  const revisa = (x, largo) => { const n = x.nombre.trim(); if (!n || [...n].length > largo) throw new Error(`el nombre debe tener entre 1 y ${largo} letras`); if (codificar5(n + n.toUpperCase()).some(v => !vale(v))) throw new Error('el nombre tiene letras que el juego no puede escribir'); return n; };
  const m = new Map();
  for (const x of especies) try {
    const n = revisa(x, LARGO_ESP), viejo = plano5(banco(ESP)[x.n]).s;
    poner(ESP, x.n, n); poner(ESP_MAY, x.n, n.toUpperCase()); if (!m.has(viejo)) m.set(viejo, n); cambios.push(`${x.antes} → ${n}: nombre`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  if (m.size) {
    const re = reNombres5(m.keys());
    banco(MOTES).forEach((c, i, t) => { const r = renombrar5(c, m, re); if (r) { t[i] = r; tocados.add(MOTES); } }); // el mote de los Pokémon de los intercambios
    for (const k of POKEDEX) banco(k).forEach((c, i, t) => { const r = renombrar5(c, m, re); if (r) { t[i] = ajustar5(r, ancho, 240, false); tocados.add(k); } });
    for (let k = 0; k < his.n; k++) {
      let t; try { t = abrirTextos5(his.banco(k)); } catch { continue; }
      let hay = false; t.forEach((c, i) => { const r = renombrar5(c, m, re); if (r) { t[i] = ajustar5(r, ancho); hay = true; } });
      if (hay) his.poner(k, cerrarTextos5(t));
    }
  }
  const mide = s => codificar5(s).reduce((a, c) => a + ancho(c), 0), tope = movimientos.length ? Math.max(ANCHO_MOV, ...banco(MOV).map(c => mide(plano5(c).s))) : 0;
  for (const x of movimientos) try {
    const n = revisa(x, LARGO_MOV); if (mide(n) > tope) throw new Error('el nombre es demasiado ancho para las pantallas del juego');
    poner(MOV, x.n, n); poner(MOV_MAY, x.n, n.toUpperCase());
    for (let v = 0; v < 3; v++) { const t = banco(USA), i = 3 * x.n + v, r = t[i] && cambiarTrozo5(t[i], /(?<=usado\s)[^\u0001!]+(?=!)/u, n); if (r) { t[i] = r; tocados.add(USA); } } // aquí algunos van sin abreviar («Ataque Rápido»)
    cambios.push(`${x.antes} → ${n}: nombre`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  for (const k of tocados) sis.poner(k, cerrarTextos5(abiertos.get(k)));
  return { cambios, noAplicados };
}
