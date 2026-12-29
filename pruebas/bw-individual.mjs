// v1.91: «Triples y rotatorios a individuales» y «Dobles a individuales» en Negro y Blanco. uso: node bw-individual.mjs negro|blanco [ROM hecha con la v1.90]
import fs from 'node:fs'; import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', v190 = process.argv[3], r = rom(`ds/nb/${g}.nds`), b = await leer(r);
const { verificarRom } = await import(L + 'verificarRom.js'), { alDia } = await import(L + 'mejoras.js');
const N = p => ['individual', 'doble', 'triple', 'rotatorio'].map(c => p.entrenadores.filter(t => t.combate === c).length).join(), con = (pg, f) => { const e = structuredClone(b); e.reglas = { ...e.reglas, parches_gba: pg }; f?.(e); return e; }, ent = (e, n) => e.entrenadores.find(t => t.id === 'entrenador-' + n), J = JSON.stringify;
const PS = e => { const s = e.especies[0].stats; s[Object.keys(s)[0]]++; };
ok(N(b) === '574,26,7,8', 'original ' + N(b));
async function caso(nombre, e, esperado, base = b, rb = r) {
  const w = escribir(rb, base, e), d = new Uint8Array(w.rom), q = await leer(d); ok(!w.noAplicados.length && N(q) === esperado, `${nombre}: ${N(q)} ${w.noAplicados}`);
  ok(['sinTriples', 'sinDobles'].every(k => !!q.reglas.parches_gba?.[k] === !!e.reglas.parches_gba?.[k]), nombre + ': se reconoce al abrir'); const v = verificarRom(base, e, q); ok(!v.mal.length && !v.extra.length, `${nombre}: comprobación ${v.bien}/${v.total} ${v.mal} ${v.extra.slice(0, 3)}`);
  for (const s of ['zonas', 'regalos', 'encuentros', 'objetos_mapa', 'tiendas']) if (J(q[s]) !== J(b[s])) ok(false, nombre + ': ' + s + ' cambia'); return { w, d, q };
}
if (!v190) {
  await caso('triples', con({ sinTriples: true }), '589,26,0,0'); const m = await caso('dobles', con({ sinDobles: true }), '600,0,7,8');
  await caso('las dos, con uno a mano y otro como estaba', con({ sinTriples: true, sinDobles: true, salvo: ['entrenador-513'] }, e => { ent(e, 506).combate = 'doble'; }), '613,1,0,1');
  await caso('encima de «dobles», triples', { ...structuredClone(m.q), reglas: { ...m.q.reglas, parches_gba: { sinDobles: true, sinTriples: true } } }, '615,0,0,0', m.q, m.d);
  const a = structuredClone(m.q); delete a.reglas.parches_gba; ok(escribir(m.d, m.q, a).noAplicados.length === 1, 'no se puede quitar de una ROM que ya la lleva');
  const x = alDia({ reglas: { parches_gba: { individual: true } } }).reglas.parches_gba; ok(x.sinTriples && x.sinDobles && !('individual' in x), 'un hack de la v1.90 queda con las dos');
  const tipo = x => x.cambios.some(c => /otro tipo de combate/.test(c)), d = structuredClone(b), t1 = ent(d, 1); t1.combate = 'doble'; t1.equipo.push(structuredClone(t1.equipo[0])); t1.n_pokemon = 2;
  const k = escribir(r, b, d); ok(tipo(k) && !k.noAplicados.length, 'doble que va solo: arreglado'); const kb = new Uint8Array(k.rom), kq = await leer(kb), ke = structuredClone(kq); PS(ke); ok(!tipo(escribir(kb, kq, ke)), 'encima, no se repite');
  const s0 = structuredClone(b); PS(s0); ok(!tipo(escribir(r, b, s0)), 'sin tipos cambiados, nada');
} else {
  const d = new Uint8Array(fs.readFileSync(v190)), q = await leer(d); ok(q.reglas.parches_gba?.sinTriples && q.reglas.parches_gba?.sinDobles && !q.reglas.parches_gba.individual, 'ROM de la v1.90: las dos'); const e = structuredClone(q); PS(e);
  const z = await caso('encima de la v1.90', e, N(q), q, d); ok(z.w.cambios.some(c => /^Hierba oscura/.test(c)), 'la hierba oscura vuelve al original'); const y = structuredClone(z.q); PS(y); ok(!escribir(z.d, z.q, y).cambios.some(c => /^Hierba oscura/.test(c)), 'una sola vez');
}
fin();
