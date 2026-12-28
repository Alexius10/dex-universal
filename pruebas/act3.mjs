import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { cargarFuentes, proponerEspecies } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const r = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const p = r.paquete.manifiesto.extiende ? resolver(cargar(r.paquete.manifiesto.extiende), r.paquete) : r.paquete;
const f = await cargarFuentes(async id => cargar(id));
const x = proponerEspecies(p, f);
const c = {}; for (const e of x) for (const k of Object.keys(e.cambios)) c[k] = (c[k] ?? 0) + 1;
console.log(x.length, c);
for (const id of ['nidoking', 'clefable', 'azumarill', 'charizard', 'pikachu', 'tyranitar', 'snubbull', 'magnemite']) { const e = x.find(y => y.id === id); console.log(id, e?.de, JSON.stringify(e?.cambios.stats), JSON.stringify(e?.cambios.tipos), e?.cambios.nivel ? `nivel +${e.cambios.nivel.mas.join(',')} -${e.cambios.nivel.menos.join(',')} n=${e.cambios.nivel.lista.length}` : '', e?.cambios.maquinas ? `mt +${e.cambios.maquinas.mas.join(',')} -${e.cambios.maquinas.menos.join(',')}` : ''); }
console.log(JSON.stringify(x.find(y => y.id === 'charmeleon')?.cambios.nivel?.lista));
console.log('MO quitadas:', x.filter(e => e.cambios.maquinas?.menos.some(m => p.maquinas.some(q => q.movimiento === m && /^hm/.test(q.id)))).length);
