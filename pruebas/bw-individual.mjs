// v1.90: «Solo combates individuales» en Negro y Blanco. uso: node bw-individual.mjs negro|blanco
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', r = rom(`ds/nb/${g}.nds`), b = await leer(r);
const { verificarRom } = await import(L + 'verificarRom.js');
const T = p => p.entrenadores.filter(t => t.combate !== 'individual').length, e = structuredClone(b); e.reglas = { ...e.reglas, parches_gba: { individual: true, salvo: ['entrenador-513'] } }; e.entrenadores.find(t => t.id === 'entrenador-506').combate = 'rotatorio'; e.entrenadores.find(t => t.id === 'entrenador-1').equipo[0].nivel = 9;
const w = escribir(r, b, e), r2 = new Uint8Array(w.rom), q = await leer(r2); ok(!w.noAplicados.length, 'sin avisos ' + w.noAplicados); ok(T(b) === 41 && T(q) === 2, `de ${T(b)} a ${T(q)}`);
ok(q.entrenadores.find(t => t.id === 'entrenador-513').combate === 'rotatorio' && q.entrenadores.find(t => t.id === 'entrenador-506').combate === 'rotatorio', 'los elegidos a mano se respetan');
ok(q.reglas.parches_gba?.individual === true && Object.keys(q.reglas.parches_gba).length === 1, 'se reconoce al abrir'); const v = verificarRom(b, e, q); ok(!v.mal.length && !v.extra.length, `comprobación: ${v.bien}/${v.total} ${v.mal} ${v.extra.slice(0, 3)}`);
for (const s of ['zonas', 'regalos', 'encuentros', 'objetos_mapa', 'tiendas', 'especies', 'movimientos']) ok(JSON.stringify(q[s]) === JSON.stringify(b[s]), s + ' igual');
// encima de ese hack: triple a mano, y no se vuelve a tocar
const n = structuredClone(q); n.entrenadores.find(t => t.id === 'entrenador-528').combate = 'triple'; const z = escribir(r2, q, n), y = await leer(new Uint8Array(z.rom)); ok(T(y) === 3 && !z.noAplicados.length, `encima: ${T(y)} ${z.noAplicados}`);
const a = structuredClone(q); delete a.reglas.parches_gba; ok(escribir(r2, q, a).noAplicados.length === 1, 'no se puede quitar de una ROM que ya la lleva'); 
// un doble que va solo y un hack de la v1.89 que ya lo trae: llevan el arreglo; sin tipos cambiados, no
const { sitio5 } = await import(L + 'rom/parches5.js'), con = x => x.cambios.some(c => /otro tipo de combate/.test(c)), d = structuredClone(b), t1 = d.entrenadores.find(t => t.id === 'entrenador-1'); t1.combate = 'doble'; t1.equipo.push(structuredClone(t1.equipo[0])); t1.n_pokemon = 2;
const k = escribir(r, b, d); ok(con(k) && !k.noAplicados.length, 'doble que va solo: arreglado'); const kb = new Uint8Array(k.rom), kq = await leer(kb), ke = structuredClone(kq); ke.especies[0].stats.hp++; ok(!con(escribir(kb, kq, ke)), 'encima, no se repite');
const s0 = structuredClone(b); s0.especies[0].stats.hp++; ok(!con(escribir(r, b, s0)), 'sin tipos cambiados, nada'); fin();
