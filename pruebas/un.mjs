import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { generador, azarSalvajes, azarEntrenadores, azarRegalos } from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
import { avisosHack } from '/home/claude/dex-universal/app/src/lib/avisos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
let n = 0;
for (let s = 1; s <= 300; s++) { const r = generador(s); const g = azarRegalos(base, base.regalos, r); const z = azarSalvajes(base, base.zonas, r); if (g.some(x => x.especie === 'unown') || z.some(zz => zz.metodos.some(m => m.ranuras.some(x => x.especie === 'unown')))) n++; }
console.log('semillas con Unown:', n);
const ed = structuredClone(base); ed.regalos[0] = { ...ed.regalos[0], especie: 'unown' }; ed.zonas[3].metodos[0].ranuras[0].especie = 'unown';
console.log(avisosHack(ed, base).map(a => a.texto).filter(t => t.includes('Unown')));
