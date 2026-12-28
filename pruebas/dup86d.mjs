import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { esJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { azarEntrenadores, generador } from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc', '/home/claude/roms/fr/pkrofu.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const dup = t => t.equipo.length - new Set(t.equipo.map(m => m.especie)).size;
  let mal = 0, tot = 0;
  for (let s = 1; s <= 30; s++) { const r = azarEntrenadores(base, base.entrenadores, generador(s)); const j = r.filter(t => !t.sin_uso && esJefe(t)); tot += j.length; mal += j.filter(dup).length; }
  console.log(f.split('/').pop(), 'aleatorio, 30 semillas: jefes con repetidos', mal, 'de', tot);
}
