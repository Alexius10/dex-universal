import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2] ?? '/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const O = p.indices_juego.objetos;
for (const k of [0x06, 0x19, 0x2d, 0x32, 0x12, 0x14]) { const id = O[k]; console.log(k.toString(16), id, JSON.stringify(p.objetos.find(o => o.id === id))); }
console.log(p.objetos_mapa.filter(o => /Ruta (29|30|31)\b/.test(o.lugar)).map(o => `${o.id} ${o.lugar} ${o.objeto}${o.oculto ? ' (oculto)' : ''}`));
