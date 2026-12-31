// v1.98: Negro 2 y Blanco 2: combates fijos, intercambios, exclusivos y nombres. uso: node b2-encuentros.mjs negro2|blanco2 todo|otros|exclusivos|nombres [semilla] (por partes: cada ROM ocupa 512 MB)
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro2', P = process.argv[3] ?? 'todo', B = g === 'blanco2', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
let k = +(process.argv[4] ?? 7); const azar = n => (k = (k * 1103515245 + 12345) % 2147483648) % n, esp = b.especies.filter(e => !e.forma_de).map(e => e.id), otro = (x, l = esp) => { let y; do y = l[azar(l.length)]; while (y === x); return y; };
const { abrirNDS, narc, u16, u32 } = await import(L + 'rom/nds.js'), { ordenes5, entradas5, B2W2 } = await import(L + 'rom/guiones5.js'), { abrirTextos5, plano5 } = await import(L + 'rom/textos5.js'), { verificarRom } = await import(L + 'verificarRom.js');
const dentro = async d => { const R = await abrirNDS(async (o, n) => d.slice(o, o + n)), q = {}; for (const [n, a] of Object.entries({ s: 'a/0/5/6', t: 'a/0/0/3', sis: 'a/0/0/2', tr: 'a/1/6/3', ev: 'a/1/2/6', mod: 'a/0/4/8', tab: 'a/0/4/7', cab: 'a/0/1/2' })) q[n] = narc(await R.archivo(a)); q.txt = n => abrirTextos5(q.t[n]).map(c => plano5(c).s); q.si = n => abrirTextos5(q.sis[n]).map(c => plano5(c).s); return q; }, X0 = await dentro(r);
const nom = id => b.especies.find(e => e.id === id).nombre, num = id => b.indices_juego?.especies?.[id] ?? b.especies.find(e => e.id === id).numero;
// ---- lo que se lee
ok(b.encuentros.length === 52 && !b.encuentros.some(x => x.tipo === 'errante'), `${b.encuentros.length} encuentros`);
const E = id => b.encuentros.find(x => x.id === 'b2-' + id);
ok(E(B ? 'fijo-braviary' : 'fijo-mandibuzz')?.nivel === 25 && !E(B ? 'fijo-mandibuzz' : 'fijo-braviary') && E(B ? 'fijo-reshiram' : 'fijo-zekrom')?.nivel === 70 && E(B ? 'fijo-latias' : 'fijo-latios')?.nivel === 68, 'los de cada versión');
ok(E('trato-ruta4').especie === (B ? 'cottonee' : 'petilil') && E('trato-ruta4').pide === (B ? 'petilil' : 'cottonee') && E('trato-noria-23').especie === 'togepi' && !E('trato-noria-0').pide, 'intercambios');
{ const { amigosTrato5 } = await import(L + 'tratos5.js'), x = structuredClone(E('trato-terracota')), y = structuredClone(E('trato-terracota-2')); x.pide = 'rattata'; y.pide = 'gible'; const a = amigosTrato5(b, [x, y], b.entrenadores); ok(J(a.map(t => [t.indice, t.equipo[0].especie, t.equipo.length])) === '[[699,"rattata",1],[700,"gible",3]]' && a[1].equipo[0].movimientos.length === 4, 'Corina en la lista de entrenadores'); }
ok(b.entrenadores.filter(t => [699, 700].includes(t.indice)).every(t => t.nombre === 'Corina' && !t.sin_uso), 'Corina no está «sin usar»');
// ---- todo cambiado, releer y comparar
async function caso(nombre, base, romBase, e) {
  const w = escribir(romBase, base, e), d = new Uint8Array(w.rom), q = await leer(d), x = await dentro(d); ok(!w.noAplicados.length, `${nombre}: ${w.cambios.length} cambios; ${w.noAplicados}`);
  ok(J(q.encuentros) === J(e.encuentros), `${nombre}: encuentros como se pidió`); const v = verificarRom(base, e, q); ok(!v.mal.length && !v.extra.length, `${nombre}: comprobación ${v.bien}/${v.total} ${J(v.mal).slice(0, 300)} ${J(v.extra).slice(0, 300)}`);
  x.s.forEach((s, n) => { if (J([...s]) !== J([...X0.s[n]])) { const en = entradas5(s), O = ordenes5(s, B2W2, n), S = new Set(O?.map(o => o.o)); ok(s.length === X0.s[n].length && O && en.every(o => S.has(o)), `${nombre}: guion ${n} legible y del mismo tamaño`); } });
  return { d, q, x, w };
}
if (P === 'todo') {
const e = structuredClone(b), usados = new Set(); for (const x of e.encuentros) { let y; do y = otro(x.especie); while (usados.has(y)); usados.add(y); x.especie = y; if (x.pide) x.pide = otro(y); if (x.nivel) x.nivel = 5 + azar(60); }
const uno = await caso('todo', b, r, e), cam = new Map(b.encuentros.map((x, i) => [x.id, [x, e.encuentros[i]]]));
{ // frases: el nombre viejo ya no está y el nuevo sí
  const F = { 'fijo-uxie': [[22, 2], [401, 4], [401, 9]], 'fijo-mesprit': [[554, 2], [401, 6]], 'fijo-azelf': [[606, 2], [401, 8]], 'fijo-volcarona': [[240, 1]], 'fijo-regigigas': [[262, 3]], 'fijo-kyurem': [[294, 62]], 'fijo-heatran': [[322, 4], [328, 4]], 'fijo-cresselia': [[430, 2]], 'fijo-crustle': [[399, 11]], 'fijo-haxorus': [[403, 1]], 'fijo-cobalion': [[582, 1], [543, 3]], 'fijo-terrakion': [[605, 1]], 'fijo-virizion': [[577, 1]], 'fijo-regirock': [[384, 2]], 'fijo-regice': [[385, 2]], 'fijo-registeel': [[386, 2]],
    'trato-ruta7': [[555, 0], [555, 2]], 'trato-marga': [[193, 0]], 'trato-ruta15': [[594, 2]], 'trato-terracota': [[628, 4], [628, 6]], 'trato-terracota-2': [[628, 12], [628, 14]], ...(B ? { 'fijo-reshiram': [[272, 9]], 'fijo-latias': [[210, 5]], 'fijo-braviary': [[540, 12]], 'fijo-jellicent': [[305, 3]], 'trato-ruta4': [[537, 2]] } : { 'fijo-zekrom': [[272, 4]], 'fijo-latios': [[210, 2]], 'fijo-mandibuzz': [[525, 12]], 'fijo-jellicent': [[305, 1]], 'trato-ruta4': [[529, 2]] }) };
  for (const [id, l] of Object.entries(F)) { const [v, n] = cam.get('b2-' + id); for (const [t, i] of l) { const s = uno.x.txt(t)[i].replace(/\n/g, ' '); ok(s.includes(nom(n.especie).replace(/-.*/, '')), `${id}: ${t}.${i} «${s.slice(0, 90)}»`); if (id !== 'fijo-haxorus') ok(!new RegExp(`(?<!\\p{L})${nom(v.especie).replace(/ .*/, '')}(?!\\p{L})`, 'u').test(s) || [...cam.values()].some(([, y]) => nom(y.especie) === nom(v.especie) || y.pide === v.especie), `${id}: queda el viejo en ${t}.${i}`); } }
  ok(!/negro/.test(uno.x.txt(403)[1]) && !/Maquinación/.test(uno.x.txt(628)[6]) && !/Psico-corte/.test(uno.x.txt(628)[14]), 'sin lo que ya no es verdad');
}
{ // ningún grito ni combate con el Pokémon viejo en los guiones de los combates
  const sobra = []; for (const n of [32, 684, 950, 1034, 364, 526, 730, 740, 662, 948, 1018, 1068, 1080, 1168, 1222, 1224, 1226]) ordenes5(uno.x.s[n], B2W2, n).forEach(o => { if ([0xab, 0x174, 0x297, 0x114].includes(o.c)) { const v = u16(X0.s[n], o.a), a = u16(uno.x.s[n], o.a); if (v >= 1 && v <= 649 && a === v) sobra.push([n, o.o.toString(16), v]); } }); ok(!sobra.length, 'gritos y combates: ' + J(sobra));
}
{ // Corina lucha con lo que le das: la especie está en el código
  const lee = async d => { const a = await (await abrirNDS(async (o, n) => d.slice(o, o + n))).arm9(), p = [0x03, 0x29, 0x12, 0xd8, 0x48, 0x18, 0x78, 0x44, 0xc0, 0x88]; const o = Buffer.from(a).indexOf(Buffer.from(p)); return [u32(a, o + 0x34), u32(a, o + 0x38)]; };
  const n = i => u32(uno.x.tr[i], 92); ok(J(await lee(r)) === '[530,450]' && J(await lee(uno.d)) === J([n(29), n(30)]), 'combates de Corina: ' + await lee(uno.d));
}
// ---- volver al original deja la ROM con los mismos guiones, textos, mapas e intercambios
const v = structuredClone(uno.q); v.encuentros = structuredClone(b.encuentros); const dos = await caso('de vuelta', uno.q, uno.d, v);
for (const [n, l] of [['s', 'guiones'], ['ev', 'mapas']]) { const mal = dos.x[n].map((q, i) => (J([...q]) === J([...X0[n][i]]) ? -1 : i)).filter(i => i >= 0); ok(!mal.length || (n === 's' && J(mal) === '[1273]'), `de vuelta: ${l} ${mal}`); } // 1273: las falsas Poké Balls se quedan con el nivel fijo
{ const m = []; X0.tr.forEach((d, i) => { if (u32(d, 4) !== u32(dos.x.tr[i], 4) || u32(d, 92) !== u32(dos.x.tr[i], 92) && i >= 24) m.push(i); }); ok(!m.length && J(dos.x.si(37)) === J(X0.si(37)), `de vuelta: intercambios ${m} y sus motes`); }
ok(dos.x.txt(403)[1].replace(/\s/g, '') === X0.txt(403)[1].replace(/\s/g, '') && dos.x.txt(628)[6].replace(/\s/g, '') === X0.txt(628)[6].replace(/\s/g, ''), 'de vuelta: «' + dos.x.txt(403)[1] + '»');
}
if (P === 'otros') {
// ---- dos que se cambian el sitio, los más raros y los que no valen
{ const s = structuredClone(b), f = id => s.encuentros.find(x => x.id === 'b2-fijo-' + id); f('uxie').especie = 'azelf'; f('azelf').especie = 'uxie'; f('regice').especie = 'regirock'; f('regirock').especie = 'regice'; f('volcarona').nivel = 90; f('cobalion').especie = 'shedinja'; f('heatran').especie = 'unown'; f('cresselia').especie = 'wormadam-plant'; f(B ? 'reshiram' : 'zekrom').especie = B ? 'zekrom' : 'reshiram';
  if (!esp.includes('wormadam-plant')) f('cresselia').especie = 'wormadam'; const t = await caso('cruzados', b, r, s); ok(/Azelf/.test(t.x.txt(22)[2]) && /Uxie/.test(t.x.txt(606)[2]) && /Azelf, Mesprit y\s?\s?Uxie/.test(t.x.txt(401)[12].replace(/\s+/g, ' ')), 'cruzados: «' + t.x.txt(401)[12].slice(0, 70) + '»'); }
{ const s = structuredClone(b); s.encuentros[0].nivel = 0; s.encuentros.find(x => x.pide).especie = s.encuentros.find(x => x.pide).pide; const w = escribir(r, b, s); ok(w.noAplicados.length === 2, 'no valen: ' + w.noAplicados.join(' | ')); }
// ---- el Zorua de N también cambia su dibujo
{ const s = structuredClone(b); s.regalos.find(x => x.id === 'b2-zorua').especie = 'pikachu'; const d = new Uint8Array(escribir(r, b, s).rom), x = await dentro(d), ev = x.ev[u16(x.cab[0], 104 * 48 + 22)]; ok(u16(ev, 8 + ev[4] * 20 + 36 + 2) === 4121 && J(x.ev.map(q => q.length)) === J(X0.ev.map(q => q.length)), 'dibujo del regalo'); }
}
// ---- exclusivos
if (P === 'exclusivos') { const { otraVersion, ponerExclusivos } = await import(L + 'exclusivos.js'), o = otraVersion(b.manifiesto), pon = m => { const p = structuredClone(b), y = ponerExclusivos(b.zonas, o, m); p.zonas = p.zonas.map(z => y.zonas.find(q => q.id === z.id) ?? z); return [p, y]; };
  ok(o.esta === (B ? 'Blanco 2' : 'Negro 2'), o.esta); const [p2, y2] = pon('dos'), hay = new Set(p2.zonas.flatMap(z => z.metodos.flatMap(m => m.ranuras.map(q => q.especie)))); ok(!y2.sinSitio.length && [...o.solo, ...o.soloOtra].every(i => hay.has(i)), `las dos: ${y2.cambiadas} zonas; sin sitio ${y2.sinSitio}`); await caso('las dos versiones', b, r, p2);
  const [p3] = pon('otra'), c = await leer(rom(`ds/nb/${B ? 'negro2' : 'blanco2'}.nds`)), dif = []; p3.zonas.forEach((z, i) => z.metodos.forEach(m => { const q = c.zonas[i].metodos.find(y => y.clave === m.clave && y.temporada === m.temporada); m.ranuras.forEach((a, j) => { if (a.especie !== q.ranuras[j].especie) dif.push(z.id + m.clave + j); }); })); ok(!dif.length, 'como la otra versión: ' + dif.slice(0, 5)); }
// ---- nombres
if (P === 'nombres') { const s = structuredClone(b), pk = i => s.especies.find(x => x.id === i), mv = i => s.movimientos.find(x => x.id === i); pk('snivy').nombre = 'Hojita'; pk('uxie').nombre = 'Sabio'; pk('petilil').nombre = 'Flor'; mv('tackle').nombre = 'Topetón'; mv('sacred-fire').nombre = 'Golpe 0';
  const w = escribir(r, b, s), d = new Uint8Array(w.rom), q = await leer(d), x = await dentro(d); ok(!w.noAplicados.length && ['snivy', 'uxie', 'petilil'].every(i => q.especies.find(y => y.id === i).nombre === pk(i).nombre) && q.movimientos.find(y => y.id === 'tackle').nombre === 'Topetón', 'nombres: ' + w.noAplicados);
  ok(x.si(486)[480] === 'SABIO' && /Sabio se ha ido/.test(x.txt(22)[2]) && !/Petilil/.test(x.txt(529)[2]) && x.si(16)[99].includes('Topetón') && x.si(488)[33] === 'TOPETÓN', 'en mayúsculas, frases y combate: ' + [x.si(16)[99], x.si(486)[480]]);
  const h = structuredClone(q); for (const y of h.especies) y.nombre = b.especies.find(z => z.id === y.id).nombre; for (const y of h.movimientos) y.nombre = b.movimientos.find(z => z.id === y.id).nombre; const y = await leer(new Uint8Array(escribir(d, q, h).rom)); ok(J(y.movimientos) === J(b.movimientos) && J(y.especies) === J(b.especies), 'nombres de vuelta'); }
fin();
