// v2.01: las ROM de prueba del cierre de Negro 2 y Blanco 2. uso: node --expose-gc cierre2.mjs carpeta [negro2|blanco2]
import fs from 'node:fs'; process.chdir('/home/claude/dex-universal/pruebas'); const { leer, escribir, rom, L } = await import('../base.mjs'); const { rivalConIniciales } = await import(L + 'aleatorio.js'), { datosRepelente3 } = await import(L + 'mejoras.js'), N = await import(L + 'rom/nds-escritura.js');
const [, , sal, cual] = process.argv;
for (const g of cual ? [cual] : ['negro2', 'blanco2']) {
  const r = rom(`ds/nb/${g}.nds`), crc = N.crc32(new Uint8Array(r.buffer ?? r)), b = await leer(r), e = structuredClone(b), uno = (l, id, q) => { const x = l.find(y => y.id === id); if (!x) throw new Error(id); Object.assign(x, q); };
  uno(e.regalos, 'b2-inicial-1', { especie: 'treecko' }); uno(e.regalos, 'b2-inicial-2', { especie: 'charmander' }); uno(e.regalos, 'b2-inicial-3', { especie: 'mudkip' });
  e.entrenadores = rivalConIniciales(e, e.entrenadores, new Map([['snivy', 'treecko'], ['tepig', 'charmander'], ['oshawott', 'mudkip']]));
  uno(e.regalos, 'b2-huevo-happiny', { especie: 'magikarp' }); uno(e.regalos, g === 'negro2' ? 'b2-gible' : 'b2-dratini', { especie: 'riolu', nivel: 30 });
  for (const [id, da] of [['ruta7', 'mew'], ['marga', 'celebi'], ['ruta15', 'jirachi']]) uno(e.encuentros, `b2-trato-${id}`, { especie: da, pide: 'bidoof' });
  uno(e.encuentros, 'b2-fijo-mesprit', { especie: 'snorlax', nivel: 40 }); uno(e.encuentros, 'b2-fijo-amoonguss', { especie: 'electrode' }); if (g === 'blanco2') uno(e.encuentros, 'b2-fijo-latias', { especie: 'dragonite', nivel: 40 });
  for (const z of e.zonas) for (const m of z.metodos) for (const q of m.ranuras) { const p = /^Claro/.test(z.nombre) ? { 'Muy raro (1 %)': 'mew', 'Raro (4 %)': 'celebi', 'Poco común (15 %)': 'jirachi' }[m.nombre] : /masiva/i.test(m.nombre) ? 'pikachu' : null; if (p && q.especie) q.especie = p; }
  const B = ['pichu', 'cleffa', 'igglybuff', 'togepi', 'tyrogue', 'smoochum', 'elekid', 'magby', 'azurill', 'wynaut', 'bonsly', 'happiny', 'munchlax', 'riolu', 'mantyke', 'budew'], P = e.especies.filter(x => !x.forma_de).slice(0, 300).map(x => x.id), k = new Map();
  e.frente = e.frente.map(x => { const c = x.tipo === 'pwt' ? x.lugar + x.grupo : x.tipo, i = k.get(c) ?? 0; k.set(c, i + 1); return { ...x, especie: x.tipo === 'rasca' ? ['magikarp', 'feebas', 'sunkern', 'unown', 'ditto'][i % 5] : x.tipo === 'pwt' ? B[i % 6] : x.tipo === 'prestado' ? P[i % 300] : B[i % 16], movimientos: x.tipo === 'prestado' ? ['surf', 'thunderbolt', 'ice-beam', 'flamethrower'] : ['tackle', null, null, null] }; });
  const dr = datosRepelente3(e); for (const s of ['objetos_mapa', 'tiendas']) { const m = new Map(dr[s].map(x => [x.id, x])); e[s] = e[s].map(x => m.get(x.id) ?? x); }
  e.reglas.parches_gba = { texto: true, botiquin: true, repelente: true, caramelo: true, recordador: { tipo: 'dinero', cantidad: 500 }, claves: true, ivev: true, mo: true, obediencia: true, sinTriples: true };
  const w = escribir(r, b, e), d = w.rom instanceof Uint8Array ? w.rom : new Uint8Array(w.rom); console.log(g, w.cambios.length, 'cambios; no aplicados', w.noAplicados); fs.writeFileSync(`${sal}/P${g === 'negro2' ? 'N' : 'B'}.nds`, d);
  const p = N.crearBPSPaginas(d, w.paginas, crc, w.movidos); fs.writeFileSync(`${sal}/P${g === 'negro2' ? 'N' : 'B'}.bps`, p.parche ?? p); globalThis.gc?.();
}
