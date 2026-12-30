// v1.94: Metro Batalla de Negro y Blanco. uso: node bw-metro.mjs negro|blanco
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { azarFrente, generador } = await import(L + 'aleatorio.js'), { frenteViable4, ASES5 } = await import(L + 'rom/frente4.js'), { verificarRom } = await import(L + 'verificarRom.js');
const F = b.frente, eq = b.manifiesto.lectura.equiposFrente, de = p => F.filter(x => x.id.startsWith(p)), es = l => l.map(x => x.especie).join();
ok(F.filter(x => x.tipo === 'frente').length === 988 && F.length === 988 + 22, `cuántos: ${F.length}`);
ok(F.every(x => x.especie && x.movimientos.some(Boolean) && x.naturaleza), 'todos con especie, ataques y naturaleza');
ok(es(de('as-0-0-')) === 'garbodor,crustle,klinklang' && es(de('as-0-1-')) === 'chandelure,excadrill,haxorus', `Fero ${es(de('as-0-'))}`);
ok(de('as-1-0-').length === 4 && de('as-1-1-').length === 4, `Caril ${es(de('as-1-'))}`);
ok(es([...de('as-2-1-'), ...de('as-3-1-')]) === 'excadrill,haxorus,eelektross,archeops', `Súper Multi ${es([...de('as-2-1-'), ...de('as-3-1-')])}`);
ok(eq.reduce((n, x) => n + x[0], 0) === 306 && Math.min(...eq.map(x => x.length - 1)) === 7, 'listas de rivales'); ok(!frenteViable4(F, eq).length, 'el original es válido');
const prueba = async (nombre, frente, n) => {
  const e = { ...b, frente }, w = escribir(r, b, e), l = await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length, `${nombre}: ${w.noAplicados.slice(0, 2)}`);
  const mal = frente.filter((x, i) => J(x) !== J(l.frente[i])); ok(!mal.length && l.frente.length === F.length, `${nombre}: relectura, ${mal.length} distintos ${J(mal[0] ?? '')}`);
  for (const s of ['especies', 'entrenadores', 'zonas', 'encuentros', 'objetos_mapa']) ok(J(l[s]) === J(b[s]), `${nombre}: ${s} intacto`);
  const v = verificarRom(b, e, l); ok(!v.mal.length && !v.extra.length && v.total === n, `${nombre}: comprobación ${v.total} ${v.mal.slice(0, 2)} ${v.extra.slice(0, 2)}`);
  const w2 = escribir(new Uint8Array(w.rom), l, { ...l, frente: l.frente.map(x => x.id === 'as-0-0-0' ? { ...x, especie: 'bulbasaur' } : x) }); ok(!w2.noAplicados.length, `${nombre}: segunda vuelta ${w2.noAplicados}`);
  const l2 = await leer(new Uint8Array(w2.rom)); ok(J(l2.frente.filter(x => x.id !== 'as-0-0-0')) === J(l.frente.filter(x => x.id !== 'as-0-0-0')) && l2.frente.find(x => x.id === 'as-0-0-0').especie === 'bulbasaur', `${nombre}: segunda vuelta, solo cambia uno`);
};
// Uno de cada: el Jefe no arrastra a los rivales ni al revés
const cam = (id, q) => F.map(x => x.id === id ? { ...x, ...q } : x);
await prueba('un Jefe', cam('as-2-1-0', { especie: 'pikachu', movimientos: ['thunderbolt', null, null, null], objeto: null }), 1);
await prueba('un rival', cam('bf-988', { especie: 'mew', evs: 63 }), 1);
await prueba('sin tocar', F, 0);
// Lo que colgaría al juego no se escribe
for (const [n, f] of [['Jefe con dos iguales', cam('as-0-0-0', { especie: 'crustle' })], ['los dos Jefes con el mismo', cam('as-3-1-0', { especie: 'haxorus' })], ['todos iguales', F.map(x => x.tipo === 'frente' ? { ...x, especie: 'mew' } : x)]]) { const w = escribir(r, b, { ...b, frente: f }); ok(w.noAplicados.length === 1 && /^Metro Batalla: no se escribe/.test(w.noAplicados[0]) && !w.cambios.length, `${n}: ${w.noAplicados}`); }
for (let s = 1; s <= 6; s++) { const f = azarFrente(b, F, generador(s), { libre: s % 2 === 0, equiposFrente: eq }); ok(!frenteViable4(f, eq).length, `azar ${s} válido`); ok(f.every((x, i) => x.objeto === F[i].objeto), 'conserva objetos'); if (s < 3) await prueba('azar ' + s, f, f.filter((x, i) => J(x) !== J(F[i])).length); }
fin();
