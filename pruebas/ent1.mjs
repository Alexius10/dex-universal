import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { esJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const j = p.entrenadores.filter(esJefe);
console.log(j.length, [...new Set(j.map(t => t.nombre.split(' ').slice(0, 2).join(' ')))].join(' | '));
for (const c of [51, 55, 63, 64, 9, 42, 1, 11]) { const t = p.entrenadores.filter(x => x.crudo.clase === c); console.log(c, t.length, t[0]?.id, t[0]?.nombre, t[0]?.equipo.length, t[0]?.con_objetos, t[0]?.con_movimientos, esJefe(t[0])); }
console.log(Object.keys(p.entrenadores[0]), JSON.stringify(p.entrenadores[0].crudo));
const ids = new Set(p.objetos.map(o => o.id));
console.log(['leftovers','quick-claw','focus-band','bright-powder','scope-lens','kings-rock','gold-berry','miracle-berry','mint-berry','berry','przcureberry','charcoal','mystic-water','magnet','miracle-seed','never-melt-ice','black-belt','poison-barb','soft-sand','sharp-beak','twisted-spoon','silver-powder','hard-stone','spell-tag','dragon-fang','black-glasses','metal-coat','pink-bow','polkadot-bow','silk-scarf'].filter(x => !ids.has(x)));
console.log(p.objetos.filter(o => /berry|baya|bow|lazo|cinta|seda/i.test(o.id + o.nombre)).map(o => o.id + ':' + o.nombre).join(' '));
