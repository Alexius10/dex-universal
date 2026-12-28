import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { crearBPSPaginas, crc32 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const deBuf = buf => async (off, len) => buf.subarray(off, off + len);
const orig = new Uint8Array(fs.readFileSync(process.argv[2]));
const { paquete: base } = await leerRomDS(deBuf(orig), mapas, nombres, async id => cargar(id));
const gen2 = base.manifiesto.juego_base === 'cristal';
const r0 = escribirGen5(orig.slice().buffer, base, structuredClone(base));
console.log('sin cambios idéntica:', r0.rom.every((x, i) => x === orig[i]), r0.noAplicados);
const ed = structuredClone(base);
const E = id => ed.especies.find(e => e.id === id), M = id => ed.movimientos.find(m => m.id === id);
E('charizard').tipos = ['fire', 'dragon']; E('charizard').stats.velocidad = 110; if (gen2) E('charizard').stats.at_esp = 120; else E('charizard').stats.especial = 120;
E('bulbasaur').aprendizaje.nivel.push([3, 'razor-leaf'], [5, 'growth'], [9, 'body-slam']);
E('bulbasaur').aprendizaje.maquinas = [...new Set([...E('bulbasaur').aprendizaje.maquinas, 'earthquake'])];
E('bulbasaur').evoluciones[0].condiciones.nivel_minimo = 12;
E('pikachu').aprendizaje.nivel.push([1, 'thunderbolt']);
E('eevee').evoluciones = E('eevee').evoluciones.filter(v => v.a !== 'flareon');
if (gen2) { E('pichu').evoluciones = [{ a: 'pikachu', metodo: 'usar_objeto', condiciones: { objeto: 'thunder-stone' } }]; E('chikorita').ratio_hembra = 0.5; E('chikorita').aprendizaje.tutor = ['flamethrower']; }
else E('ponyta').evoluciones = [{ a: 'rapidash', metodo: 'usar_objeto', condiciones: { objeto: 'fire-stone' } }];
M('tackle').potencia = 50; M('tackle').tipo = 'fighting'; M('swift').precision = 95; M('quick-attack').prioridad = 2; M('surf').pp = 20;
E('squirtle').habilidades = [{ id: 'torrent', oculta: false }];
const r = escribirGen5(orig.slice().buffer, base, ed);
console.log('cambios', r.cambios.length, r.cambios.slice(0, 8), '\nno aplicados', r.noAplicados);
const { paquete: re } = await leerRomDS(deBuf(r.rom), mapas, nombres, async id => cargar(id));
const cmp = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const esperado = structuredClone(ed);
esperado.especies.find(e => e.id === 'squirtle').habilidades = [];
esperado.movimientos.find(m => m.id === 'quick-attack').prioridad = base.movimientos.find(m => m.id === 'quick-attack').prioridad;
for (const id of ['bulbasaur', 'pikachu']) { const e = esperado.especies.find(x => x.id === id); e.aprendizaje.nivel.sort((a, b) => a[0] - b[0]); e.aprendizaje.maquinas.sort(); }
const difs = [];
const reE = new Map(re.especies.map(e => [e.id, e]));
for (const e of esperado.especies) if (!cmp(reE.get(e.id), e)) difs.push(e.id);
const reM = new Map(re.movimientos.map(m => [m.id, m]));
for (const m of esperado.movimientos) if (!cmp(reM.get(m.id), m)) difs.push('mov:' + m.id);
console.log('diferencias releídas:', difs);
for (const id of difs.slice(0, 4)) { const a = reE.get(id), b = esperado.especies.find(e => e.id === id); if (a && b) for (const k of Object.keys(b)) if (!cmp(a[k], b[k])) console.log(id, k, JSON.stringify(a[k]).slice(0, 300), '|', JSON.stringify(b[k]).slice(0, 300)); }
const pp = crearBPSPaginas(r.rom, r.paginas, crc32(orig)); fs.writeFileSync('/tmp/gb.bps', pp); fs.writeFileSync('/tmp/gb.rom', r.rom); console.log('bps', pp.length);
// suma global
let s = 0; for (let k = 0; k < r.rom.length; k++) if (k !== 0x14e && k !== 0x14f) s += r.rom[k]; console.log('suma global ok', ((s & 0xffff) === ((r.rom[0x14e] << 8) | r.rom[0x14f])));
