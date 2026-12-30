// v1.96: Negro 2 y Blanco 2: node b2-datos.mjs negro2|blanco2. Claros Ocultos, apariciones masivas, equipos (también los del modo Reto) y tipos de combate
import { leer, escribir, rom, cuenta } from './base.mjs'; const { ok, fin } = cuenta(); const g = process.argv[2], blanco = g === 'blanco2';
const { combateOriginal5B } = await import('/home/claude/dex-universal/app/src/lib/rom/parches5.js');
const r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify, Z = (p, n) => p.zonas.find(z => z.nombre === n), T = (p, n) => p.entrenadores.find(t => t.indice === n);
const cl = b.zonas.filter(z => z.metodos.some(m => m.condicion === 'claro')), ma = b.zonas.filter(z => z.metodos.some(m => m.clave === 'masiva'));
ok(cl.length === 20 && cl.every(z => z.metodos.length === 3 && z.metodos.every(m => m.ranuras.length === 4 && m.ranuras.every(x => x.nivel_min >= 1 && x.nivel_min <= x.nivel_max && x.nivel_max <= 100))), '20 Claros con 3 grupos de 4'); ok(ma.length === 19, '19 rutas con aparición masiva: ' + ma.length);
ok(T(b, 156).equipo.length === 2 && T(b, 764).equipo.length === 3 && /Reto/.test(T(b, 764).nombre), 'Cheren normal y Reto: ' + T(b, 764).nombre);
const mal = b.entrenadores.filter(t => t.indice && t.equipo.length && t.combate !== combateOriginal5B(t.indice)); ok(!mal.length, 'lista de dobles, triples y rotatorios igual que la ROM ' + mal.map(t => t.indice));
{ const w = escribir(r, b, structuredClone(b)); ok(Buffer.from(w.rom).equals(Buffer.from(r)), 'sin cambios, la misma ROM'); }
const e = structuredClone(b), pon = (z, k, l) => Z(e, z).metodos.find(m => m.clave === k).ranuras.forEach((x, i) => { const [s, a, c] = l[i % l.length]; x.especie = s; x.nivel_min = a; x.nivel_max = c ?? a; x.crudo = { forma: 0 }; });
const cz = cl[7].nombre, mz = ma[5].nombre; pon(cz, 'claro_1', [['gengar', 44], ['mew', 1], ['chansey', 46, 60], ['tauros', 100]]); pon(cz, 'claro_3', [['foongus', 100]]); pon(mz, 'masiva', [['lapras', 50]]);
const eq = (n, c, l) => { const t = T(e, n), m = t.equipo[0]; t.combate = c; t.equipo = l.map(([s, v]) => ({ ...structuredClone(m), especie: s, nivel: v })); };
eq(156, 'individual', [['gengar', 15], ['tauros', 16]]); eq(764, 'individual', [['mewtwo', 18], ['ditto', 16]]); eq(394, 'triple', [['ditto', 5], ['magikarp', 6], ['pidgey', 7]]); eq(399, 'doble', [['abra', 5], ['ditto', 6]]); eq(400, 'rotatorio', [['ditto', 5], ['abra', 6], ['pidgey', 7]]); T(e, 252).combate = 'individual';
const w = escribir(r, b, e); ok(!w.noAplicados.length, 'todo aplicado ' + w.noAplicados); ok(w.cambios.some(x => /con pocos Pokémon, individuales/.test(x)) && w.cambios.some(x => /luchen y hablen bien/.test(x)), 'arreglos de combate puestos');
const h = new Uint8Array(w.rom), n = await leer(h), corta = m => m.ranuras.map(x => [x.especie, x.nivel_min, x.nivel_max]);
ok(b.zonas.every(z => { const a = Z(e, z.nombre), c = Z(n, z.nombre); return z.indice !== undefined || J(a.metodos.map(corta)) === J(c.metodos.map(corta)); }), 'salvajes, Claros y masivas leídos como se escribieron (y los demás, intactos)');
const v = t => [t.combate, t.equipo.map(m => [m.especie, m.nivel])]; ok(b.entrenadores.every(t => J(v(T(e, t.indice))) === J(v(T(n, t.indice)))), 'entrenadores igual');
{ // el bloque de la otra versión y los objetos no se tocan: el archivo de los Claros (20 de 220 bytes) antes y después
  const busca = d => { const B = Buffer.from(d); for (let i = B.indexOf('NARC'); i >= 0; i = B.indexOf('NARC', i + 4)) if (B.readUInt32LE(i + 24) === 20 && B.readUInt32LE(i + 32) === 220 && B.readUInt32LE(i + 28 + 19 * 8 + 4) === 4400) { const q = i + 16 + B.readUInt32LE(i + 20); return B.subarray(q + B.readUInt32LE(q + 4) + 8).subarray(0, 4400); } };
  const x = busca(r), y = busca(h), N = 7, ini = N * 220 + (blanco ? 0 : 78), dif = [...x.keys()].filter(i => x[i] !== y[i]); ok(dif.length > 10 && dif.every(i => i >= ini && i < ini + 78), 'solo cambia el bloque de esta versión de ese Claro: ' + dif.length + ' bytes'); }
{ const w2 = escribir(h, n, structuredClone(n)); ok(!w2.noAplicados.length && Buffer.from(w2.rom).equals(Buffer.from(h)), 'el hack abierto y guardado sin cambios es idéntico'); }
{ const q = structuredClone(b), z = q.zonas.find(x => x.nombre === cz).metodos.find(m => m.clave === 'claro_2').ranuras[0]; z.nivel_min = 60; z.nivel_max = 20; const y = escribir(r, b, q); const c = Z(await leer(new Uint8Array(y.rom)), cz).metodos.find(m => m.clave === 'claro_2').ranuras[0]; ok(y.noAplicados.length || c.nivel_min <= c.nivel_max, `niveles al revés: ${y.noAplicados[0] ?? [c.nivel_min, c.nivel_max]}`); }
fin();
