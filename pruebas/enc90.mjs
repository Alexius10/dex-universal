import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = await leer(rom);
console.log('encuentros', base.encuentros.length, base.encuentros.filter(e => e.tipo !== 'concurso').map(e => e.id.replace('cr-', '') + '=' + e.especie + (e.pide ? '<' + e.pide : '') + (e.nivel ? '@' + e.nivel : '')).join(' '));
const ed = structuredClone(base);
const cambio = { 'cr-fijo-sudowoodo': ['bonsly' in {} ? 'x' : 'heracross', 22], 'cr-fijo-suicune': ['lugia', 45], 'cr-fijo-electrode': ['magneton', 25], 'cr-casino-abra': ['dratini', 10], 'cr-casino-larvitar': ['tyranitar', 50], 'cr-errante-1': ['zapdos', 42], 'cr-errante-2': ['moltres', 42] };
for (const e of ed.encuentros) { const c = cambio[e.id]; if (c) { e.especie = c[0]; e.nivel = c[1]; } }
const t4 = ed.encuentros.find(e => e.id === 'cr-intercambio-4'); t4.pide = 'magnemite'; t4.especie = 'dragonite';
const r = escribirGen5(rom.slice().buffer, base, ed);
console.log('cambios', r.cambios.filter(c => /Casino|Ruta 36|Torre|errante|Intercambio|generador/.test(c)), 'no aplicados', r.noAplicados);
const rom2 = new Uint8Array(r.rom ?? r.buffer ?? r);
fs.writeFileSync('/tmp/enc90.gbc', rom2);
const b2 = await leer(rom2);
const malos = ed.encuentros.filter(e => JSON.stringify(e) !== JSON.stringify(b2.encuentros.find(x => x.id === e.id)));
console.log('releídos', b2.encuentros.length, 'distintos', malos.map(e => e.id + ' ' + JSON.stringify(b2.encuentros.find(x => x.id === e.id))));
// hack sobre hack: volver a cambiar sobre la ROM ya modificada
const ed2 = structuredClone(b2); ed2.encuentros.find(e => e.id === 'cr-fijo-sudowoodo').especie = 'pinsir';
const r2 = escribirGen5(rom2.slice().buffer, b2, ed2); const b3 = await leer(new Uint8Array(r2.rom ?? r2.buffer ?? r2));
console.log('sobre hack:', b3.encuentros.find(e => e.id === 'cr-fijo-sudowoodo').especie, b3.encuentros.length, r2.noAplicados);
