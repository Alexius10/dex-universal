// v2.00: Metro Batalla, PWT y Rascacielos Negro o Cavernogal Blanco. uso: node --expose-gc b2-metro.mjs negro2|blanco2 mano|azar
import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), [g = 'negro2', parte = 'mano'] = process.argv.slice(2), r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { azarFrente, generador } = await import(L + 'aleatorio.js'), { frenteViable4 } = await import(L + 'rom/frente4.js'), { verificarRom } = await import(L + 'verificarRom.js'), { GRUPOS_PWT5, RUTAS_PWT5 } = await import(L + 'rom/pwt5.js'), { abrirNDS, narc } = await import(L + 'rom/nds.js');
const F = b.frente, eq = b.manifiesto.lectura.equiposFrente, de = f => F.filter(f), deQ = (q, gr) => F.filter(x => x.lugar === q && x.grupo === gr), es = l => l.map(x => x.especie).join(), E = new Map(b.especies.map(e => [e.id, e]));
const prueba = async (nombre, frente, n) => {
  const e = { ...b, frente }, w = escribir(r, b, e), nueva = new Uint8Array(w.rom); w.rom = null; globalThis.gc?.(); const l = await leer(nueva); ok(!w.noAplicados.length, `${nombre}: ${w.noAplicados.slice(0, 2)}`);
  const mal = frente.filter((x, i) => J(x) !== J(l.frente[i])); ok(!mal.length && l.frente.length === F.length, `${nombre}: relectura, ${mal.length} distintos ${J(mal[0] ?? '')}`);
  for (const s of ['especies', 'entrenadores', 'zonas', 'encuentros', 'objetos_mapa', 'regalos']) ok(J(l[s]) === J(b[s]), `${nombre}: ${s} intacto`);
  const v = verificarRom(b, e, l); ok(!v.mal.length && !v.extra.length && v.total === n, `${nombre}: comprobación ${v.total} ${v.mal.slice(0, 2)} ${v.extra.slice(0, 2)}`); console.log('  ', w.cambios.join(' | ')); return [nueva, l];
};
const cam = (id, q) => F.map(x => x.id === id ? { ...x, ...q } : x);
if (parte === 'mano') {
  ok(de(x => x.tipo === 'frente').length === 988 && de(x => x.tipo === 'as').length === 22 && de(x => x.tipo === 'pwt').length === 762 && de(x => x.tipo === 'prestado').length === 908 && de(x => x.tipo === 'rasca').length === 369, `cuántos: ${F.length}`);
  ok(F.every(x => x.especie && x.movimientos.some(Boolean) && x.naturaleza) && new Set(F.map(x => x.id)).size === F.length, 'todos con especie, ataques y naturaleza, sin repetir id'); ok(!b.manifiesto.avisos?.some?.(a => /PWT|Metro/.test(a)), 'sin avisos');
  ok(es(deQ('Rojo', 'pc')) === 'venusaur,charizard,blastoise,pikachu,snorlax,lapras' && es(deQ('Cintia', 'pc')).startsWith('garchomp,spiritomb'), 'Rojo y Cintia'); ok(es(deQ('Brock', 'p6')).startsWith('onix,golem'), 'Brock'); ok(es(deQ('Acromo', 'p0')) === 'magneton,klink,elgyem', 'Acromo ' + es(deQ('Acromo', 'p0')));
  ok(GRUPOS_PWT5.map(([k]) => new Set(de(x => x.grupo === k).map(x => x.lugar)).size).join() === '17,13,8,8,9,8,57,7', 'rivales por torneo: ' + GRUPOS_PWT5.map(([k]) => new Set(de(x => x.grupo === k).map(x => x.lugar)).size));
  // Las especialidades salen de los datos: los de cada Líder son de su tipo (casi todos) en los torneos regionales
  const T = de(x => /^p[5-9]$/.test(x.grupo) && x.tema), si = T.filter(x => E.get(x.especie).tipos.includes(x.tema)).length; ok(si / T.length > 0.9, `son de su tipo ${si} de ${T.length}`);
  ok(de(x => x.lugar === (g === 'blanco2' ? 'Cavernogal Blanco' : 'Rascacielos Negro')).length === 369, 'nombre del sitio'); ok(!frenteViable4(F, eq).length, 'el original es válido ' + frenteViable4(F, eq).slice(0, 2).map(m => m.texto));
  const uno = F.map(x => x.id === 'as-0-0-0' ? { ...x, especie: 'pikachu' } : x.id === 'bf-5' ? { ...x, especie: 'mew' } : x === deQ('Brock', 'p6')[0] ? { ...x, especie: 'gyarados', movimientos: ['waterfall', null, null, null], objeto: null, naturaleza: 'jolly', evs: 10 } : x.id === 'pr-133' ? { ...x, especie: 'mewtwo' } : x.id === 'ra-20' ? { ...x, especie: 'magikarp' } : x);
  const [nueva] = await prueba('uno de cada', uno, 5);
  { const abre = d => async (o, n) => d.slice(o, o + n); // en los archivos solo cambian esos registros
    const a = await abrirNDS(abre(r)), c = await abrirNDS(abre(nueva)); for (const [k, ruta] of Object.entries(RUTAS_PWT5)) { const x = narc(await a.archivo(ruta)), y = narc(await c.archivo(ruta)), d = x.filter((q, i) => J([...q]) !== J([...y[i]])).length; ok(x.length === y.length && d === ({ m1: 1, prestados: 1, rMons: 1 }[k] ?? 0), `${k}: ${d} registros cambian`); } }
  const lead = deQ('Brock', 'p6'), objs = lead.map(x => x.objeto);
  ok(!frenteViable4(cam(deQ('Camus', 'p5')[0].id, { especie: deQ('Camus', 'p5')[1].especie }), eq).length, 'en Teselia el juego deja repetir'); for (const [n, f] of [['líder con dos iguales', cam(lead[0].id, { especie: lead[1].especie })], ['líder con el objeto repetido', cam(lead[0].id, { objeto: objs[1] })], ['prestados iguales', F.map(x => x.tipo === 'prestado' ? { ...x, especie: 'mew' } : x)], ['Rascacielos iguales', F.map(x => x.tipo === 'rasca' ? { ...x, especie: 'mew' } : x)], ['Metro igual', F.map(x => x.tipo === 'frente' ? { ...x, especie: 'mew' } : x)]]) { const w = escribir(r, b, { ...b, frente: f }); ok(w.noAplicados.length === 1 && /no se escribe/.test(w.noAplicados[0]) && !w.cambios.length, `${n}: ${w.noAplicados}`); }
  const bel = deQ('Cheren', 'p0'); ok(!frenteViable4(cam(bel[0].id, { especie: 'mew' }), eq).length, 'Cheren en Fayenza ya repite: se puede tocar');
} else for (let s = 1; s <= 6; s++) {
  const f = azarFrente(b, F, generador(s), { libre: s % 2 === 0, equiposFrente: eq }); ok(!frenteViable4(f, eq).length, `azar ${s} válido ${frenteViable4(f, eq).slice(0, 2).map(m => m.texto)}`); ok(f.every((x, i) => !F[i].evs === !x.evs || x.tipo === 'frente'), 'los que van sin esfuerzo siguen sin él'); ok(f.every((x, i) => x.objeto === F[i].objeto && x.id === F[i].id && x.estrella === F[i].estrella), 'conserva objetos');
  const T = f.filter(x => x.tema), n = T.filter(x => E.get(x.especie).tipos.includes(x.tema)).length; ok(n === T.length, `azar ${s}: los especialistas siguen con su tipo ${n}/${T.length}`); ok(f.filter((x, i) => x.especie !== F[i].especie).length > F.length * 0.98, 'cambian casi todos');
  if (s < 3) await prueba('azar ' + s, f, f.filter((x, i) => J(x) !== J(F[i])).length);
}
fin();
