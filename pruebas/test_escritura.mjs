import fs from 'node:fs';
import { leerRomGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { crearBPS, crearBPSPaginas, crc32 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapa = JSON.parse(fs.readFileSync(P + 'mapas/gen5.json')), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const deBuf = buf => async (off, len) => buf.subarray(off, off + len);
const ruta = process.argv[2];
const orig = new Uint8Array(fs.readFileSync(ruta));
const { paquete: base } = await leerRomGen5(deBuf(orig), mapa, nombres, async id => cargar(id));
// 1) sin cambios -> ROM idéntica
let r0 = escribirGen5(orig.slice().buffer, base, structuredClone(base));
console.log('sin cambios idéntica:', r0.rom.every((x, i) => x === orig[i]), r0.cambios.length, r0.noAplicados.length);
// 2) con cambios
const ed = structuredClone(base);
const E = id => ed.especies.find(e => e.id === id), M = id => ed.movimientos.find(m => m.id === id);
E('emboar').tipos = ['fire', 'ground']; E('emboar').stats.velocidad = 99;
E('tepig').aprendizaje.nivel.push([5, 'flamethrower']);
E('tepig').aprendizaje.maquinas = [...E('tepig').aprendizaje.maquinas, 'surf'].filter((x, i, a) => a.indexOf(x) === i);
E('tepig').evoluciones[0].condiciones.nivel_minimo = 10;
E('pignite').habilidades = [{ id: 'blaze', oculta: false }, { id: 'intimidate', oculta: true }];
E('eevee').evoluciones.push({ a: 'umbreon', metodo: 'usar_objeto', condiciones: { objeto: 'moon-stone' } });
E('rotom-wash').stats.ps = 100;
M('tackle').potencia = 60; M('tackle').tipo = 'fighting'; M('surf').pp = 20;
E('snivy').nombre = 'Prueba';
const r = escribirGen5(orig.slice().buffer, base, ed);
console.log('cambios', r.cambios); console.log('no aplicados', r.noAplicados);
const { paquete: re } = await leerRomGen5(deBuf(r.rom), mapa, nombres, async id => cargar(id));
// comparar todo menos lo cambiado
const cmp = (a, b) => JSON.stringify(a) === JSON.stringify(b);
let difs = [];
const reE = new Map(re.especies.map(e => [e.id, e])), edE = new Map(ed.especies.map(e => [e.id, e]));
for (const [id, e] of edE) { const x = reE.get(id); const ee = { ...e, nombre: base.especies.find(b => b.id === id).nombre }; if (!cmp(x, ee)) difs.push(id); }
const reM = new Map(re.movimientos.map(m => [m.id, m]));
for (const m of ed.movimientos) if (!cmp(reM.get(m.id), m)) difs.push('mov:' + m.id);
console.log('diferencias entre lo pedido y lo releído:', difs);
for (const id of difs.slice(0, 3)) { const a = reE.get(id), b = edE.get(id); if (a && b) for (const k of Object.keys(b)) if (!cmp(a[k], b[k])) console.log(id, k, JSON.stringify(a[k]).slice(0, 200), '|', JSON.stringify(b[k]).slice(0, 200)); }
let nd = 0; for (let i = 0; i < orig.length; i++) if (orig[i] !== r.rom[i]) nd++;
console.log('bytes distintos', nd);
const t0 = Date.now(); const { parche } = crearBPS(orig, r.rom); console.log('BPS bytes', parche.length, 'ms', Date.now() - t0);
fs.writeFileSync('/tmp/prueba.bps', parche);
const { romEditable } = await import('/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js');
const t1=Date.now(); const pp = crearBPSPaginas(r.rom, r.paginas, crc32(orig)); console.log('BPS por páginas', pp.length, 'igual al completo:', pp.length===parche.length && pp.every((x,i)=>x===parche[i]), 'ms', Date.now()-t1); fs.writeFileSync('/tmp/prueba.nds', r.rom);
