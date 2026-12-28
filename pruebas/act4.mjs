import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { cargarFuentes, proponerEspecies } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const r = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const p = r.paquete;
console.log('gen', p.manifiesto.generacion, Object.keys(p.manifiesto));
const f = await cargarFuentes(async id => cargar(id));
const x = new Map(proponerEspecies(p, f).map(e => [e.id, e]));
const evb = e => (e.evoluciones ?? []).reduce((s, v) => s + (v.metodo === 'subir_nivel' && !v.condiciones?.felicidad ? 3 : 4), 0);
let orig = 0, nuevo = 0, cap4 = 0;
for (const e of p.especies) {
  const l0 = e.aprendizaje.nivel, l1 = x.get(e.id)?.cambios.nivel?.lista ?? l0;
  orig += evb(e) + 2 + 2 * l0.length; nuevo += evb(e) + 2 + 2 * l1.length;
  const uno = l1.filter(y => y[0] === 1); const l2 = [...uno.slice(-4), ...l1.filter(y => y[0] !== 1)];
  cap4 += evb(e) + 2 + 2 * l2.length;
}
console.log({ orig, nuevo, cap4, capacidad: 0x8000 - 0x65b1 });
