import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES, esJefe, tramoJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const c = PERFILES.dificil;
const r = aplicarDificultad(base, base.entrenadores, { porcentaje: c.porcentaje, evolucionar: true, jefes: c.jefes, semilla: 1 });
for (const t of r.filter(t => t.nombre.includes('Rolán'))) { const b = base.entrenadores.find(x => x.id === t.id); console.log(t.nombre, t.crudo?.clase, 'tramo', tramoJefe(b), b.equipo.map(m => m.especie + m.nivel).join(','), '=>', t.equipo.map(m => m.especie + m.nivel).join(',')); }
console.log(JSON.stringify(c.jefes.tramos?.map(x => x.pokemon)));
