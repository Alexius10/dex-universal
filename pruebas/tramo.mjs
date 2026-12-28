import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/fr/pkrofu.gba', '/home/claude/roms/vh.gba']) {
const rom = new Uint8Array(fs.readFileSync(f));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const dif = b.entrenadores.filter(t => t.jefe && t.jefe.tramo !== 2).filter(t => (Math.max(...t.equipo.map(m => m.nivel)) <= 24 ? 0 : 1) !== t.jefe.tramo);
console.log(f.split('/').pop(), 'jefes', b.entrenadores.filter(t => t.jefe).length, 'distinto del criterio por nivel:', dif.map(t => t.indice + ' ' + t.nombre + ' ' + Math.max(...t.equipo.map(m => m.nivel))).join(' | ') || 'ninguno');
}
