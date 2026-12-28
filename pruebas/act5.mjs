import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { cargarFuentes, proponerEspecies } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async f => { const rom = new Uint8Array(fs.readFileSync(f)); return (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete; };
const o = await leer('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'), n = await leer('/tmp/v58.gbc');
const f = await cargarFuentes(async id => cargar(id));
const prop = new Map(proponerEspecies(o, f).map(e => [e.id, e]));
let bien = 0, mal = [];
for (const e of n.especies) {
  const esp = prop.get(e.id)?.cambios.nivel?.lista ?? o.especies.find(x => x.id === e.id).aprendizaje.nivel;
  const evo0 = JSON.stringify(o.especies.find(x => x.id === e.id).evoluciones), evo1 = JSON.stringify(e.evoluciones);
  if (JSON.stringify(e.aprendizaje.nivel) === JSON.stringify(esp) && evo0 === evo1) bien++; else mal.push(e.id);
}
console.log('bien', bien, 'mal', mal.slice(0, 10));
const nk = n.especies.find(x => x.id === 'nidoking'); console.log(nk.stats, JSON.stringify(nk.aprendizaje.nivel), nk.aprendizaje.maquinas.length);
