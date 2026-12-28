import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = await leer(rom);
for (const sem of [1, 2]) {
  const { R } = calcularReceta(base, { aleatorio: { salv: true, ent: false, reg: true, enc: true, movs: false, semilla: sem } }, null, base.reglas);
  console.log('semilla', sem, R.encuentros.filter(e => e.tipo !== 'concurso').map(e => e.id.replace('cr-', '') + '=' + e.especie + (e.pide ? '<' + e.pide : '')).join(' '));
  const r = escribirGen5(rom.slice().buffer, base, R); const b2 = await leer(new Uint8Array(r.rom ?? r.buffer ?? r));
  console.log('  no aplicados', r.noAplicados.filter(x => /ncuentro|Casino|Torre|errante|Intercambio/.test(x)), 'iguales al releer', JSON.stringify(b2.encuentros) === JSON.stringify(R.encuentros));
}
