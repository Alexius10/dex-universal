import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const R = structuredClone(b);
for (const t of R.entrenadores) if (['entrenador-326', 'entrenador-327', 'entrenador-328'].includes(t.id)) { t.equipo.push({ especie: 'pidgey', nivel: 5, objeto: null, movimientos: null }); t.n_pokemon = 2; t.combate = 'doble'; }
const r = escribirGen5(rom.slice().buffer, b, R);
console.log(r.cambios.filter(x => /Teren|combate/.test(x)), r.noAplicados.slice(0, 3));
fs.writeFileSync('/tmp/dob.gba', new Uint8Array(r.rom));
