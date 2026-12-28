import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2] ?? '/home/claude/roms/fr/pkrofu.gba'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const E = p.entrenadores;
console.log('sin uso', E.filter(t => t.sin_uso).length, '| sin nombre con clase', E.filter(t => !t.sin_uso && /\(n\.º/.test(t.nombre)).map(t => t.nombre).slice(0, 10));
console.log('clases', [...new Set(E.map(t => t.clase))].slice(0, 200).join(', '));
for (const k of [0, 1, 2]) console.log('tramo', k, E.filter(t => t.jefe?.tramo === k).map(t => `${t.indice}:${t.clase} ${t.nombre}${t.jefe.variado ? '*' : ''}`).join(', '));
for (const i of [25, 27, 28, 87, 100, 200, 300, 325, 335, 342, 343, 459]) { const t = E.find(x => x.indice === i); console.log(i, t?.clase, t?.nombre, t?.equipo?.map(m => m.especie + m.nivel).join('/')); }
const ek = E.filter(t => t.equipo?.length === 1 && t.equipo[0].especie === 'ekans' && t.equipo[0].nivel === 5); console.log('ekans5', ek.length, ek.at(0)?.indice, ek.at(-1)?.indice, ek.filter(t=>t.indice>325).map(t=>t.indice).join(','));
