import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES, esJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const nom = new Map(p.especies.map(x => [x.id, x.nombre]));
const maxNv = t => Math.max(0, ...t.equipo.map(m => m.nivel));
for (const perfil of ['dificil','muy_dificil']) {
const c = PERFILES[perfil];
const r = aplicarDificultad(p, p.entrenadores, { porcentaje: c.porcentaje, evolucionar: true, jefes: c.jefes, semilla: 77 });
const b = new Map(p.entrenadores.map(t => [t.id, t]));
for (const t of r) if (esJefe(t)) { const o = b.get(t.id); if (maxNv(t) < maxNv(o) || t.equipo.length < o.equipo.length) console.log(perfil, t.id, t.nombre, '| orig', o.equipo.map(m => nom.get(m.especie)+' '+m.nivel).join(', '), '| nuevo', t.equipo.map(m => nom.get(m.especie)+' '+m.nivel).join(', ')); }
}
