// v2.06: los movimientos de los datos oficiales frente a los de la ROM (PP, potencia, precisión, tipo, categoría). uso: pp206.mjs <rom>
import { leer, rom, cargar } from './base.mjs'; const f = process.argv[2], r = rom(f), b = await leer(r), jb = b.manifiesto.juego_base;
const OF = { bw: 'negro-blanco', b2w2: 'negro2-blanco2', pt: 'platino', dp: 'diamante-perla', hgss: 'heartgold-soulsilver', frlg: 'rojofuego-verdehoja', e: 'esmeralda', rs: 'rubi-zafiro', cristal: 'cristal', 'oro-plata': 'oro-plata', amarillo: 'amarillo' };
const o = cargar(OF[jb] ?? jb), id = o.manifiesto.id, mv = new Map(o.movimientos.map(m => [m.id, m]));
let n = 0; const d = []; for (const m of b.movimientos) { const q = mv.get(m.id); if (!q) { d.push(m.id + ' falta'); continue; } n++; for (const k of ['pp', 'potencia', 'precision', 'tipo', 'categoria']) if ((m[k] ?? null) !== (q[k] ?? null) && !(k === 'precision' && q[k] == null)) d.push(`${m.nombre}.${k}: rom ${m[k]} oficial ${q[k]}`); }
console.log(jb, id, 'comparados', n, 'distintos', d.length); console.log(d.join('\n')); process.exit(d.length ? 1 : 0);
