import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const r = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
for (const id of ['dig', 'recover', 'high-jump-kick', 'thunder', 'crabhammer', 'outrage']) { const m = r.paquete.movimientos.find(x => x.id === id); console.log(id, m.potencia, m.precision, m.pp); }
