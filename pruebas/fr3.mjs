import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const re = await leer(new Uint8Array(fs.readFileSync('/tmp/fr_app.gba')));
const hijo = JSON.parse(fs.readFileSync('/tmp/fr_hijo.json'));
const zs = new Map(re.zonas.map(z => [z.id, z]));
let ok = 0, mal = 0; for (const z of hijo.zonas ?? []) { const a = JSON.stringify(zs.get(z.id)?.metodos.map(m => m.ranuras.map(r => [r.especie, r.nivel_min, r.nivel_max]))), b = JSON.stringify(z.metodos.map(m => m.ranuras.map(r => [r.especie, r.nivel_min, r.nivel_max]))); a === b ? ok++ : mal++; }
console.log('zonas del hack en la ROM generada: iguales', ok, 'distintas', mal);
