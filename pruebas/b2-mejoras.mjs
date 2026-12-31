// v1.99. Negro 2 y Blanco 2: mejoras del juego, límite de nivel y combates con pocos Pokémon. uso: node b2-mejoras.mjs negro2|blanco2 mejoras|sola1|sola2|nivel (por partes: cada ROM ocupa 512 MB)
import { leer, escribir, L, rom, cuenta } from './base.mjs';
const { abrirNDS, narc } = await import(L + 'rom/nds.js'), { codigoNDS } = await import(L + 'rom/codigo-nds.js'), { romEditable } = await import(L + 'rom/nds-escritura.js'), { datosRepelente3, MEJORAS_B2 } = await import(L + 'mejoras.js'), { calcularHitos } = await import(L + 'nivelmax.js');
const JG = process.argv[2] ?? 'negro2', parte = process.argv[3], { ok, fin } = cuenta(), r0 = rom(`ds/nb/${JG}.nds`), p = await leer(r0);
const ab = r => abrirNDS(async (a, n) => r.subarray(a, a + n)), igual = (a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)) === 0, cod = r => codigoNDS(romEditable(r.slice().buffer)), U = w => new Uint8Array(w.rom);
const con = (pg, f) => { const e = structuredClone(p); e.reglas = { ...e.reglas, parches_gba: pg }; f?.(e); return e; }, SIN = MEJORAS_B2.filter(k => k !== 'limite'), V = k => (k === 'recordador' ? { tipo: 'gratis' } : true), todo = { ...Object.fromEntries(SIN.map(k => [k, V(k)])), mochila: [{ objeto: 'potion', n: 20 }, { objeto: 'master-ball', n: 5 }, { objeto: 'tm26', n: 1 }] };
ok(!p.reglas.parches_gba, 'el original no lleva ninguna');
if (parte === 'mejoras') {
  const e = con(todo, x => { const d = datosRepelente3(x); for (const o of d.objetos_mapa) Object.assign(x.objetos_mapa.find(y => y.id === o.id), o); for (const t of d.tiendas) Object.assign(x.tiendas.find(y => y.id === t.id), t); });
  const w = escribir(r0, p, e), rA = U(w), q = await leer(rA); ok(!w.noAplicados.length, 'todo se aplica: ' + w.noAplicados); ok(SIN.every(k => JSON.stringify(q.reglas.parches_gba[k]) === JSON.stringify(V(k))) && JSON.stringify(q.reglas.parches_gba.mochila) === JSON.stringify(todo.mochila), 'se releen ' + JSON.stringify(q.reglas.parches_gba));
  ok(q.objetos.find(o => o.id === 'repel').bolsillo === 'clave' && !q.objetos_mapa.some(o => o.objeto === 'repel') && !q.tiendas.some(t => t.objetos.includes('repel')), 'Repelente, objeto clave y fuera del suelo y las tiendas');
  ok(igual(U(escribir(rA, q, structuredClone(q))), rA), 'el hack sin cambios sale idéntico');
}
if (/^sola/.test(parte)) {
  for (const k of SIN.filter((_, i) => i % 2 === (parte === 'sola1' ? 0 : 1))) { const w5 = escribir(r0, p, con({ [k]: V(k) })), y = await leer(U(w5)); global.gc?.(); ok(!w5.noAplicados.length && JSON.stringify(y.reglas.parches_gba) === JSON.stringify({ [k]: V(k) }), 'sola: ' + k); }
}
if (parte === 'nivel') {
  const z = structuredClone(p); z.entrenadores.find(x => x.combate === 'individual' && x.equipo.length > 1).combate = 'doble'; const w7 = escribir(r0, p, z), r7 = U(w7), O = cod(r0).overlay(12).d, N = cod(r7).overlay(12).d; let d = 0; for (let i = 0; i < O.length; i++) if (O[i] !== N[i]) d++;
  ok(!w7.noAplicados.length && w7.cambios.some(x => /individuales/.test(x)) && d > 0 && d <= 8, 'pocos Pokémon: dos llamadas, ' + d + ' bytes'); ok(!escribir(r0, p, con({ texto: true })).cambios.some(x => /individuales/.test(x)), 'sin entrenadores cambiados, no se pone');
  const h = calcularHitos(p, {}, 'b2w2'); ok(h.hitos.length === 19 && h.final.tope === 100 && h.hitos.every((x, i) => !i || x.tope >= h.hitos[i - 1].tope), '19 combates: ' + h.hitos.map(x => x.tope)); ok(h.hitos.at(-1).quien === 'Iris' && h.hitos.at(-1).tope === 59, 'la Campeona, la última');
  const hr = calcularHitos(p, { reto: true }, 'b2w2'); ok(hr.hitos.every((x, i) => x.tope >= h.hitos[i].tope + 1), 'modo Reto: topes con los equipos y la subida del sitio: ' + hr.hitos.map(x => x.tope));
  { const w = escribir(r0, p, con({ limite: true, topes: {}, reto: true })), r = U(w), q = await leer(r); ok(!w.noAplicados.length && JSON.stringify(q.reglas.parches_gba) === '{"reto":true,"limite":true,"topes":{}}', 'Reto y límite automático, se releen: ' + JSON.stringify(q.reglas.parches_gba)); }
  const w9 = escribir(r0, p, con({ limite: true, topes: {} })), r9 = U(w9), q9 = await leer(r9); ok(!w9.noAplicados.length && JSON.stringify(q9.reglas.parches_gba) === '{"limite":true,"topes":{}}', 'automático, se relee'); ok(igual(U(escribir(r9, q9, structuredClone(q9))), r9), 'sin cambios, idéntico');
  const v = structuredClone(q9); v.reglas.parches_gba = { limite: true, topes: Object.fromEntries(h.hitos.map((x, i) => [x.id, 10 + i])), final: 60 }; const wv = escribir(r9, q9, v), qv = await leer(U(wv)); ok(!wv.noAplicados.length && qv.reglas.parches_gba.final === 60 && qv.reglas.parches_gba.topes.am === 10 + h.hitos.findIndex(x => x.id === 'am'), 'topes propios sobre un hack');
  const k = structuredClone(p); k.entrenadores.find(x => x.combate === 'individual' && x.equipo.length > 2).combate = 'triple'; k.reglas = { ...k.reglas, parches_gba: { ...todo, limite: true, topes: {} } }; ok(!escribir(r0, p, k).noAplicados.length, 'todo junto');
}
fin();
