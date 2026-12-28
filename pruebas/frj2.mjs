import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { resumenJefes, inicialRival } from '/home/claude/dex-universal/app/src/lib/jefes.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
for (const v of [1, 2, 3]) { const r = resumenJefes(b, v); console.log(v, inicialRival(b, v), r.length, r.reduce((a, x) => a + x.entrenadores.length, 0)); }
for (const x of resumenJefes(b, 2)) console.log(x.lugar, x.entrenadores.map(e => `${e.t.nombre} ${Math.max(...e.t.equipo.map(m => m.nivel))} t${e.tramo}`).join(', '));
