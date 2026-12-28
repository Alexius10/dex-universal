// v1.33: Esmeralda: las 12 mejoras del juego + límite de nivel + Físico/Especial: escribir, releer y hack sobre hack
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { calcularHitos } from '/home/claude/dex-universal/app/src/lib/nivelmax.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const b = await leer(new Uint8Array(fs.readFileSync(process.argv[2])));
console.log('parches:', Object.keys(b.reglas.parches_gba ?? {}).filter(k => b.reglas.parches_gba[k]).sort().join(','));
