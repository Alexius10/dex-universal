import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { cargarFuentes } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { otraVersion, ponerExclusivos } from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
try {
  const b = await leer(new Uint8Array(fs.readFileSync('/home/claude/untrusted/quetzal/q.gba')));
  console.log('juego', b.manifiesto.juego_base, b.manifiesto.nombre);
  for (const s of ['especies','movimientos','habilidades','objetos','entrenadores','zonas','tiendas','objetos_mapa','maquinas']) console.log(s, (b[s]??[]).length);
  console.log('avisos', JSON.stringify(b.manifiesto.lectura?.avisos ?? b.avisos ?? []).slice(0,600));
} catch (e) { console.log('ERROR', e.message, e.stack.split('\n').slice(0,4).join(' | ')); }
