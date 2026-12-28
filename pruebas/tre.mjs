import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
try {
  const r = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
  const b = r.paquete;
  console.log(b.manifiesto.juego_base, 'esp', b.especies.length, 'movs', b.movimientos.length, 'ent', b.entrenadores?.length, 'zonas', b.zonas?.length, 'obj', b.objetos?.length, 'suelo', b.objetos_mapa?.length, 'tiendas', b.tiendas?.length);
  console.log('avisos', (r.avisos ?? b.avisos ?? []).slice(0, 8));
  console.log(b.especies.slice(0, 3).map(e => e.nombre + ' ' + JSON.stringify(e.estadisticas ?? e.stats)).join(' | '));
  const g = b.movimientos.find(m => /guillotin/i.test(m.id)); console.log('guillotina', JSON.stringify(g)?.slice(0, 200));
} catch (e) { console.log('ERROR', e.message); }
