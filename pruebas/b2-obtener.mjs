// v1.97: Negro 2 y Blanco 2: node b2-obtener.mjs negro2|blanco2. Iniciales, regalos, objetos del suelo, tiendas, MT y tutores: escribir todo, releer y volver
import { leer, escribir, rom, cuenta } from './base.mjs'; import fs from 'node:fs'; const { ok, fin } = cuenta(); const g = process.argv[2], blanco = g === 'blanco2';
const L = '/home/claude/dex-universal/app/src/lib/rom/', { narc, textosGen5, u16, u32 } = await import(L + 'nds.js'), { abrirRomDS } = await import(L + 'nds.js').catch(() => ({}));
const r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify, esp = b.especies.filter(e => !e.forma_de).map(e => e.id), objs = b.objetos.map(o => o.id), movs = b.movimientos.map(m => m.id), nombre = id => b.especies.find(e => e.id === id).nombre;
// ---- lo que se lee
const R = id => b.regalos.find(x => x.id === id); ok(b.regalos.length === 18 && !!R('b2-gible') === !blanco && !!R('b2-dratini') === blanco, '18 regalos; ' + (blanco ? 'Dratini' : 'Gible') + ' según la versión');
const of = { 'inicial-1': ['snivy', 5], 'inicial-2': ['tepig', 5], 'inicial-3': ['oshawott', 5], magikarp: ['magikarp', 5], deerling: ['deerling', 30], zorua: ['zorua', 25], eevee: ['eevee', 10], 'huevo-happiny': ['happiny', 1], 'fosil-aerodactyl': ['aerodactyl', 25], 'fosil-archen': ['archen', 25], 'fosil-cranidos': ['cranidos', 25] };
ok(Object.entries(of).every(([k, [e, n]]) => R('b2-' + k)?.especie === e && R('b2-' + k).nivel === n), 'especie y nivel de los originales');
ok(b.objetos_mapa.length === 596 && b.objetos_mapa.filter(x => x.oculto).length > 150 && b.objetos_mapa.every(x => x.lugar !== 'Sin nombre'), `${b.objetos_mapa.length} objetos, ${b.objetos_mapa.filter(x => x.oculto).length} ocultos`);
const T = id => b.tiendas.find(t => t.id === 'b2-tienda-' + id); ok(b.tiendas.length === 32 && J(T(0).objetos) === '["poke-ball","potion"]' && J(T(12).objetos) === '["tm07","tm11","tm18","tm37"]' && T(21).objetos.includes('energy-root') && T(26).objetos.includes('protein'), '32 tiendas');
ok(b.maquinas.length === 101 && b.maquinas.find(m => m.id === 'tm26').movimiento === 'earthquake', '95 MT y 6 MO'); ok(b.tutores.length === 60 && b.tutores[0].movimiento === 'bug-bite' && b.tutores[0].coste.roja === 2 && b.tutores[59].coste.verde === 12, '60 tutores');
const tu = id => b.especies.find(e => e.id === id).aprendizaje.tutor; ok(J(tu('bulbasaur')) === J(['bind', 'giga-drain', 'knock-off', 'seed-bomb', 'sleep-talk', 'snore', 'synthesis', 'worry-seed']) && tu('mew').length === 60 && !tu('ditto').length, 'quién aprende de los tutores');
// ---- todo cambiado
const e = structuredClone(b); let k = 7; const otro = (l, x) => { let y; do { k = (k * 1103515245 + 12345) % 2147483648; y = l[k % l.length]; } while (y === x); return y; };
for (const x of e.regalos) { x.especie = otro(esp, x.especie); if (!x.sin_nivel) x.nivel = x.nivel_comun === 'iniciales' ? 9 : x.nivel_comun ? 33 : 41; }
const vende = objs.filter(o => !/^(tm|hm)/.test(o)); for (const x of e.objetos_mapa) x.objeto = otro(vende, x.objeto);
for (const [i, t] of e.tiendas.entries()) { const l = new Set(); while (l.size < (i % 3 === 0 ? 24 : i % 3 === 1 ? 1 : 11)) l.add(otro(vende)); t.objetos = [...l]; }
{ const u = new Set(); for (const m of [...e.maquinas.filter(m => /^tm/.test(m.id)), ...e.tutores]) { let y; do y = otro(movs, m.movimiento); while (u.has(y) || b.maquinas.some(q => /^hm/.test(q.id) && q.movimiento === y)); u.add(y); m.nuevo = y; } }
const cam = new Map([...e.maquinas, ...e.tutores].filter(m => m.nuevo).map(m => [m.movimiento, m.nuevo])), camM = new Map(e.maquinas.filter(m => m.nuevo).map(m => [m.movimiento, m.nuevo])), camT = new Map(e.tutores.map(m => [m.movimiento, m.nuevo]));
for (const x of e.especies) { x.aprendizaje.maquinas = [...new Set(x.aprendizaje.maquinas.map(m => camM.get(m) ?? m))].sort(); x.aprendizaje.tutor = [...new Set(x.aprendizaje.tutor.map(m => camT.get(m) ?? m))].sort(); }
for (const m of [...e.maquinas, ...e.tutores]) if (m.nuevo) { m.movimiento = m.nuevo; delete m.nuevo; } for (const t of e.tutores) for (const c in t.coste) t.coste[c] = 1 + (t.bit * 7) % 99;
const w = escribir(r, b, e), h = new Uint8Array(w.rom); ok(!w.noAplicados.length, 'todo aplicado ' + w.noAplicados.slice(0, 5)); const n = await leer(h);
for (const s of ['regalos', 'objetos_mapa', 'tutores']) ok(J(n[s]) === J(e[s]), s + ' como se escribieron'); ok(n.tiendas.every((t, i) => J(t.objetos) === J(e.tiendas[i].objetos)), 'tiendas'); ok(J(n.maquinas.map(m => m.movimiento)) === J(e.maquinas.map(m => m.movimiento)), 'MT');
ok(n.especies.every((x, i) => J(x.aprendizaje.maquinas) === J(e.especies[i].aprendizaje.maquinas) && J(x.aprendizaje.tutor) === J(e.especies[i].aprendizaje.tutor)), 'compatibilidad'); ok(['entrenadores', 'zonas', 'movimientos'].every(s => J(n[s]) === J(e[s])), 'lo demás, igual');
fs.writeFileSync('/tmp/b2ob_' + g + '.json', J(e.regalos)); if (process.argv[3]) fs.writeFileSync(process.argv[3], h);
// ---- volver al original sobre el hack
{ const v = structuredClone(n); for (const s of ['regalos', 'objetos_mapa', 'tiendas', 'maquinas', 'tutores']) v[s] = structuredClone(b[s]); v.especies = v.especies.map((x, i) => ({ ...x, aprendizaje: structuredClone(b.especies[i].aprendizaje) })); const y = escribir(h, n, v), q = await leer(new Uint8Array(y.rom)); ok(!y.noAplicados.length && ['regalos', 'objetos_mapa', 'tiendas', 'maquinas', 'tutores', 'especies'].every(s => J(q[s]) === J(b[s])), 'vuelta al original ' + y.noAplicados.slice(0, 3)); }
// ---- errores
{ const v = structuredClone(b); v.tutores[0].coste.roja = 0; v.tiendas[0].objetos = []; v.regalos[0].nivel = 0; const y = escribir(r, b, v); ok(y.noAplicados.length >= 3, 'valores imposibles: ' + y.noAplicados.join(' | ')); }
fin();
