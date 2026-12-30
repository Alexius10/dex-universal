// v1.95: Bosque Blanco (Blanco) y tienda de Ciudad Negra (Negro). uso: node bw-vecinos.mjs negro|blanco
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'blanco', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { aplicarReceta } = await import(L + 'receta.js').catch(() => ({})), { azarSalvajes, generador } = await import(L + 'aleatorio.js'), { azarSueloReceta } = await import(L + 'objetosAzar.js'), { obtenibles } = await import(L + 'obtenibles.js'), { verificarRom } = await import(L + 'verificarRom.js');
const Z = b.zonas.find(z => z.nombre === 'Bosque Blanco'), S = b.objetos_mapa.filter(x => /^Bosque Blanco, si vive/.test(x.lugar)), V = b.objetos_mapa.filter(x => x.precio != null);
const prueba = async (n, e, cuantos, vuelta = true) => {
  const w = escribir(r, b, { ...b, ...e }), l = await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length, `${n}: ${w.noAplicados.slice(0, 2)}`);
  for (const s of ['zonas', 'objetos_mapa', 'tiendas', 'entrenadores', 'encuentros', 'frente', 'especies']) ok(J(l[s]) === J((e[s] ?? b[s])), `${n}: relectura de ${s}`);
  const v = verificarRom(b, { ...b, ...e }, l); ok(!v.mal.length && !v.extra.length && v.total === cuantos, `${n}: comprobación ${v.total}/${cuantos} ${v.mal.slice(0, 2)} ${v.extra.slice(0, 2)}`);
  if (!vuelta) return; // las formas (Deerling, Basculin) solo se conservan partiendo de la ROM original
  const w2 = escribir(new Uint8Array(w.rom), l, { ...l, zonas: b.zonas, objetos_mapa: b.objetos_mapa }), l2 = await leer(new Uint8Array(w2.rom)); ok(!w2.noAplicados.length && J(l2.zonas) === J(b.zonas) && J(l2.objetos_mapa) === J(b.objetos_mapa), `${n}: vuelta al original`);
};
ok(new Set(b.objetos_mapa.map(x => x.id)).size === b.objetos_mapa.length, 'sin id repetidos');
if (g === 'blanco') {
  ok(b.zonas.length === 113 && b.zonas.at(-1) === Z && Z.metodos.length === 3 && Z.metodos.every(m => m.ranuras.length === 30 && m.condicion === 'vecinos'), 'zona con 3 formas de encuentro y 30 personas');
  const p = Z.metodos.map(m => m.ranuras.find(x => x.quien === 'Pietro')); ok(p[0].especie === 'pidgey' && p[2].especie === 'surskit' && p[0].nivel_min === 5, `Pietro: ${J(p)}`);
  ok(Z.metodos.every(m => Math.abs(m.ranuras.reduce((s, x) => s + x.prob, 0) - 100) < 1.5), 'porcentajes'); ok(S.length === 30 && !V.length, `objetos del suelo ${S.length}`); ok(S[0].objeto === 'stardust', S[0].objeto);
  const o = obtenibles(b); ok(o.get('togepi').salvaje.includes('Bosque Blanco, si vive Carme') && !obtenibles(b, { seguro: true }).get('togepi').salvaje.length, 'cuenta en la Pokédex');
  const zonas = structuredClone(b.zonas), z = zonas.at(-1); z.metodos[0].ranuras.forEach((x, i) => Object.assign(x, { especie: ['mew', 'magikarp', 'snorlax'][i % 3], nivel_min: 20 + i, nivel_max: 20 + i })); z.metodos[2].ranuras[29] = { ...z.metodos[2].ranuras[29], especie: 'lapras', nivel_min: 40, nivel_max: 40 };
  await prueba('zona', { zonas }, 1); await prueba('zona y suelo', { zonas, objetos_mapa: b.objetos_mapa.map(x => x.id === S[3].id ? { ...x, objeto: 'master-ball' } : x) }, 2);
  { const { calcularReceta } = await import(L + 'receta.js'), { viaPrincipal } = await import(L + 'obtenibles.js'); for (const semilla of [3, 44]) { const x = calcularReceta(b, { aleatorio: { v: 2, semilla, salv: true, todos: true } }), R = x.p ?? x.R ?? x.resultado ?? x, ob = obtenibles({ ...b, ...R }, { seguro: true }); const sin = b.especies.filter(e => !e.forma_de && !(['salvaje', 'regalo', 'otro', 'evolucion', 'cria'].includes(viaPrincipal(ob.get(e.id))))); console.log('sin conseguir sin contar el Bosque:', sin.length, sin.slice(0, 12).map(e => e.id).join()); } }
  for (const modo of ['zona', 'global', 'hueco']) { const a = azarSalvajes(b, b.zonas, generador(7), { modo }); await prueba('azar ' + modo, { zonas: a }, a.filter((x, i) => J(x) !== J(b.zonas[i])).length, false); }
} else {
  ok(b.zonas.length === 112 && !S.length && V.length === 30, `a la venta ${V.length}`); ok(V[0].objeto === 'stardust' && V[0].precio === 10000 && /Pietro/.test(V[0].lugar), J(V[0]));
  const c = (i, q) => b.objetos_mapa.map(x => x.id === `bw-venta-${i}` ? { ...x, ...q } : x);
  await prueba('objeto', { objetos_mapa: c(0, { objeto: 'rare-candy' }) }, 1); await prueba('precio', { objetos_mapa: c(29, { precio: 65535 }) }, 1);
  for (const precio of [0, 65536, null]) { const w = escribir(r, b, { ...b, objetos_mapa: c(3, { precio }) }); ok(w.noAplicados.length === 1 && /precio/.test(w.noAplicados[0]), `precio ${precio}: ${w.noAplicados}`); }
  const a = azarSueloReceta(b, b.objetos_mapa, generador(5), { libre: true }); ok(a.filter(x => x.precio != null).every((x, i) => J(x) === J(V[i])), 'el azar del suelo no toca lo que se vende');
}
fin();
