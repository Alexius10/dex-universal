// v1.93: objetos de evento en Negro y Blanco (Victini, Zorua, Zoroark, Landorus). uso: node bw-eventos.mjs negro|blanco
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { verificarRom } = await import(L + 'verificarRom.js'), { abrirNDS, narc } = await import(L + 'rom/nds.js'), { ordenes5, entradas5 } = await import(L + 'rom/guiones5.js'), { abrirTextos5, plano5 } = await import(L + 'rom/textos5.js');
const con = (q, pg, f) => { const e = structuredClone(q); e.reglas = { ...e.reglas, parches_gba: { ...(e.reglas?.parches_gba ?? {}), ...pg } }; f?.(e); return e; }, TOCA = [72, 94, 474, 752, 770];
const dentro = async d => { const R = await abrirNDS(async (o, n) => d.slice(o, o + n)); const s = narc(await R.archivo('a/0/5/7')), t = narc(await R.archivo('a/0/0/3')); return { s, t: n => abrirTextos5(t[n]).map(x => plano5(x).s) }; }, x0 = await dentro(r);
async function caso(nombre, rb, base, e, estricto = true) {
  const w = escribir(rb, base, e), d = new Uint8Array(w.rom), q = await leer(d), x = await dentro(d); ok(!w.noAplicados.length, `${nombre}: ${w.cambios} | ${w.noAplicados}`);
  ok(q.reglas.parches_gba?.tickets === true && J(q.reglas.parches_gba.mochila) === J(e.reglas.parches_gba.mochila), `${nombre}: al abrir ${J(q.reglas.parches_gba)}`);
  const v = verificarRom(base, e, q); ok(!v.mal.length && !v.extra.length, `${nombre}: comprobación ${v.bien}/${v.total} ${J(v.mal)} ${J(v.extra)}`);
  for (const s of ['regalos', 'encuentros', 'objetos_mapa', 'entrenadores']) ok(J(q[s]) === J(e[s]), `${nombre}: ${s} como se pidió`);
  for (const n of TOCA) { const E = entradas5(x.s[n]), O = new Set(ordenes5(x.s[n]).map(o => o.o)); ok(E.every(o => O.has(o)) && x.s[n].length === x0.s[n].length, `${nombre}: guion ${n} legible y del mismo tamaño`); }
  if (estricto) for (let n = 0; n < x.s.length; n++) if (!TOCA.includes(n) && J([...x.s[n]]) !== J([...x0.s[n]])) ok(false, `${nombre}: cambia el guion ${n}`);
  const t = x.t(52); ok(![12, 18, 19, 20, 28, 29].some(n => /Celebi/.test(t[n])) && /^¡Algo se agita/.test(x.t(408)[13]) && /los Pokémon que llevabas/.test(x.t(417)[6]), `${nombre}: textos sin el evento`);
  return { d, q };
}
const uno = await caso('solo eventos', r, b, con(b, { tickets: true }));
const z = structuredClone(uno.q), y = z.especies[0].stats; y[Object.keys(y)[0]]++; const n = escribir(uno.d, uno.q, z); ok(n.cambios.every(c => !/evento|Mochila/i.test(c)) && !n.noAplicados.length, 'encima, no se repite: ' + n.cambios);
const cambia = e => { for (const x of e.regalos) if (x.id === 'bw-zorua') x.especie = b.especies[24].id; for (const [id, k] of [['bw-fijo-victini', 132], ['bw-fijo-zoroark', 142], ['bw-fijo-landorus', 148]]) e.encuentros.find(x => x.id === id).especie = b.especies[k].id; };
await caso('con otros Pokémon en los cuatro', r, b, con(b, { tickets: true, mochila: [{ objeto: 'potion', n: 5 }] }, cambia), false);
const dos = escribir(r, b, con(b, {}, cambia)), qd = await leer(new Uint8Array(dos.rom)); await caso('eventos encima de una ROM con otros Pokémon', new Uint8Array(dos.rom), qd, con(qd, { tickets: true }), false);
await caso('encima, otros Pokémon', uno.d, uno.q, con(uno.q, {}, cambia), false);
const { obtenibles } = await import(L + 'obtenibles.js'), N = ['Victini', 'Zorua', 'Zoroark', 'Landorus'].map(n => b.especies.find(e => e.nombre === n).id), via = p => { const o = obtenibles(p); return N.map(i => { const x = o.get(i); return !!(x.regalo.length || x.otro.length); }); };
ok(J(via(b)) === '[false,false,false,false]' && J(via(uno.q)) === '[true,true,true,true]', 'comprobador de Pokédex: ' + J([via(b), via(uno.q)]));
fin();
