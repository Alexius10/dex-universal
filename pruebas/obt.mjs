import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import * as O from '/home/claude/dex-universal/app/src/lib/obtenibles.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const f = Object.values(O).find(x => typeof x === 'function');
const r = O.obtenibles ? O.obtenibles(b) : f(b);
for (const id of ['lugia', 'ho-oh', 'deoxys-normal', 'deoxys-attack']) { const x = r.get?.(id); if (x) console.log(id, JSON.stringify(x.otro), JSON.stringify(x.evento)); }
