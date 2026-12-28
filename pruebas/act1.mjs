import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { cargarFuentes, proponerMovimientos } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const r = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const p = r.paquete.manifiesto.extiende ? resolver(cargar(r.paquete.manifiesto.extiende), r.paquete) : r.paquete;
const f = await cargarFuentes(async id => cargar(id));
for (const por of [false, true]) {
  const x = proponerMovimientos(p, f, { porMovimiento: por });
  const c = {}; for (const m of x) for (const k of m.cambios) c[k.campo] = (c[k.campo] ?? 0) + 1;
  console.log(por, x.length, c);
}
const x = proponerMovimientos(p, f, { porMovimiento: true });
for (const id of ['dig', 'recover', 'high-jump-kick', 'bite', 'charm', 'curse', 'hidden-power', 'thunder', 'blizzard', 'outrage', 'crabhammer']) console.log(id, JSON.stringify(x.find(m => m.id === id)?.cambios ?? null));
console.log('sin fuente:', p.movimientos.filter(m => !f.some(s => s.movimientos.some(e => e.id === m.id))).map(m => m.id));
console.log(JSON.stringify(p.movimientos.find(m => m.id === 'flamethrower')), JSON.stringify(f[0].movimientos.find(m => m.id === 'flamethrower').efecto));
console.log(p.movimientos.filter(m => m.efecto?.probabilidad != null).length);
const op = cargar('oro-plata'); const om = new Map(op.movimientos.map(m => [m.id, m]));
const dif = p.movimientos.filter(m => om.has(m.id) && (om.get(m.id).precision !== m.precision || om.get(m.id).potencia !== m.potencia || om.get(m.id).pp !== m.pp)).map(m => `${m.id}: rom ${m.potencia}/${m.precision}/${m.pp} paquete ${om.get(m.id).potencia}/${om.get(m.id).precision}/${om.get(m.id).pp}`);
console.log(dif.length, dif.slice(0, 30));
