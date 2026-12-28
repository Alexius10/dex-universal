import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/tmp/v104.gba'));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
console.log(b.regalos.slice(0, 3).map(r => r.especie + r.nivel).join(' '), b.entrenadores.find(t => t.id === 'entrenador-414').equipo.map(m => m.especie + m.nivel).join(' '), b.zonas[5].nombre, b.zonas[5].metodos[0].ranuras.slice(0, 3).map(r => r.especie).join(','));
