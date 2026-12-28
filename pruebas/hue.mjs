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
const fuentes = await cargarFuentes(async id => cargar(id));
const SEC = ['especies', 'movimientos', 'entrenadores', 'zonas', 'regalos', 'objetos_mapa', 'tiendas', 'encuentros', 'maquinas', 'tutores'];
const limpio = (s, x) => { const y = structuredClone(x); delete y.crudo; if (s === "entrenadores") { y.equipo?.forEach(m => { delete m.crudo; delete m.iv; }); } if (s === 'especies') { delete y.descripcion; } if (s === 'movimientos') { delete y.descripcion; delete y.descripcion_de; delete y.descripcion_cambio; } return y; };
for (const f of process.argv.slice(2)) {
  const rom = new Uint8Array(fs.readFileSync(f)); const b = await leer(rom);
  const g = id => b.especies.find(e => e.id === id)?.ciclos_huevo;
  console.log(f.split('/').pop(), 'bulbasaur', g('bulbasaur'), 'magikarp', g('magikarp'), 'mewtwo', g('mewtwo'), 'togepi', g('togepi'));
  const R = structuredClone(b); R.especies = R.especies.map(e => e.ciclos_huevo ? { ...e, ciclos_huevo: Math.max(1, Math.round(e.ciclos_huevo / 2)) } : e);
  const r = escribirGen5(rom.slice().buffer, b, R); const b2 = await leer(new Uint8Array(r.rom));
  const mal = R.especies.filter(e => b2.especies.find(x => x.id === e.id)?.ciclos_huevo !== e.ciclos_huevo).length;
  console.log('  escrito y releído, distintos:', mal, 'bulbasaur ahora', b2.especies.find(e => e.id === 'bulbasaur').ciclos_huevo, r.noAplicados.slice(0, 2));
}
