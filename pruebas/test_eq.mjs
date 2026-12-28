import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const buf = new Uint8Array(fs.readFileSync(process.argv[2]));
const { paquete: p } = await leerRomDS(async (o, l) => buf.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const con = p.entrenadores.filter(t => t.equipo);
console.log(p.manifiesto.juego_base, 'entrenadores', p.entrenadores.length, 'con equipo', con.length);
const nom = id => p.especies.find(e => e.id === id)?.nombre ?? id, mn = id => p.movimientos.find(m => m.id === id)?.nombre ?? id;
for (const t of con.filter(t => /^(Brock|Falkner|Pegaso|Roco|Gardenia|Zeo|Millo|Maíz|Anís|Catleya|Plata|Cheren|Bel|Rojo|Gaspar|Petra|Lance|Máximo|Blasco|Liza y Lucía|Azul)$/.test(t.nombre)).slice(0, 5))
  console.log(t.indice, t.nombre, t.combate, t.equipo.map(m => `${nom(m.especie)} nv${m.nivel}${m.objeto ? ' @' + m.objeto : ''}${m.movimientos ? ' [' + m.movimientos.map(mn).join(', ') + ']' : ''}`).join(' | '));
fs.writeFileSync('/tmp/paq_eq.json', JSON.stringify(p));
