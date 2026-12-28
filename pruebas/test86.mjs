// v1.32: Esmeralda: combates fijos, intercambios y tutores — escribir y releer (y Rojo Fuego sin cambios en la lectura)
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log('FALLO', m); } };
const fr = await leer(new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba')));
ok(fr.encuentros.filter(x => x.tipo !== 'casino' && x.tipo !== 'intercambio').length === 13, 'FR: 13 combates fijos');
ok(fr.tutores.length === 15, 'FR: 15 tutores');
const rom = new Uint8Array(fs.readFileSync(process.argv[2] ?? '/home/claude/roms/em/ind-pes.gba'));
const b = await leer(rom);
ok(b.encuentros.filter(x => /^g3-fijo/.test(x.id)).length === 20, 'E: 20 combates fijos');
ok(b.encuentros.filter(x => x.tipo === 'intercambio').length === 4, 'E: 4 intercambios');
ok(b.tutores.length === 30, 'E: 30 tutores');
const ed = structuredClone(b);
const nuevos = ['bulbasaur', 'mewtwo', 'pikachu', 'eevee', 'snorlax', 'dratini', 'lapras', 'gengar', 'scizor', 'tyranitar', 'metagross', 'salamence', 'jirachi', 'celebi', 'suicune', 'entei', 'raikou', 'zapdos', 'articuno', 'moltres'];
ed.encuentros.filter(x => /^g3-fijo/.test(x.id)).forEach((x, k) => { x.especie = nuevos[k]; x.nivel = 11 + k; });
ed.encuentros.filter(x => x.tipo === 'intercambio').forEach((x, k) => { x.especie = ['abra', 'gastly', 'machop', 'geodude'][k]; x.pide = ['zigzagoon', 'wurmple', 'poochyena', 'taillow'][k]; });
ed.tutores.find(t => t.id === 'tutor20').movimiento = 'flamethrower';
ed.tutores.find(t => t.id === 'tutor30').movimiento = 'surf';
for (const e of ed.especies) if (e.aprendizaje?.tutor) e.aprendizaje.tutor = e.aprendizaje.tutor.map(m => m === 'icy-wind' ? 'flamethrower' : m === 'fury-cutter' ? 'surf' : m); // como hace la app
const ez = (id, l) => { ed.especies.find(e => e.id === id).aprendizaje.tutor = l; };
ez('bulbasaur', ['flamethrower', 'surf', 'mega-punch']); ez('magikarp', ['surf']);
const r = escribirGen5(rom.slice().buffer, b, ed);
console.log('cambios:', r.cambios.filter(c => /→|Tutores|Tutor/.test(c)).length, '| no aplicados:', r.noAplicados);
const b2 = await leer(new Uint8Array(r.rom));
for (const x of ed.encuentros) { const y = b2.encuentros.find(z => z.id === x.id); ok(y && y.especie === x.especie && (y.nivel ?? null) === (x.nivel ?? null) && (y.pide ?? null) === (x.pide ?? null), 'releído ' + x.id + ' ' + JSON.stringify(y)); ok(!y || y.lugar === x.lugar, 'lugar ' + x.id + ': ' + y?.lugar); }
ok(b2.tutores.find(t => t.id === 'tutor20').movimiento === 'flamethrower' && b2.tutores.find(t => t.id === 'tutor30').movimiento === 'surf', 'tutores releídos');
ok(b2.especies.find(e => e.id === 'bulbasaur').aprendizaje.tutor.join() === 'flamethrower,mega-punch,surf', 'Bulbasaur tutor ' + b2.especies.find(e => e.id === 'bulbasaur').aprendizaje.tutor);
ok(b2.especies.find(e => e.id === 'magikarp').aprendizaje.tutor.join() === 'surf', 'Magikarp tutor');
ok(b2.especies.find(e => e.id === 'mewtwo').aprendizaje.tutor.join() === b.especies.find(e => e.id === 'mewtwo').aprendizaje.tutor.map(m => m === 'icy-wind' ? 'flamethrower' : m === 'fury-cutter' ? 'surf' : m).sort().join(), 'Mewtwo sigue igual (con los tutores cambiados)');
fs.writeFileSync('/tmp/t86.gba', new Uint8Array(r.rom));
// 2.ª ronda: hack sobre hack, sin cambios → mismo resultado
const r2 = escribirGen5(new Uint8Array(r.rom).slice().buffer, b2, structuredClone(b2));
ok(Buffer.compare(Buffer.from(new Uint8Array(r2.rom)), Buffer.from(new Uint8Array(r.rom))) === 0, 'hack sobre hack sin cambios = igual');
console.log(fallos ? `FALLOS: ${fallos}` : 'TODO BIEN');
process.exit(fallos ? 1 : 0);
