import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { crearCodigo, leerCodigo } from '/home/claude/dex-universal/app/src/lib/codigoRapido.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
for (const habFijas of [false, true]) {
  const habs = new Map();
  for (let s = 1; s <= 30; s++) { const { R } = calcularReceta(b, { aleatorio: { hab: true, habFijas, semilla: s } }, null, b.reglas); for (const e of R.especies) for (const h of e.habilidades) habs.set(h.id, (habs.get(h.id) ?? 0) + 1); var R1 = R; }
  const h = x => R1.especies.find(e => e.id === x).habilidades.map(y => y.id).join('/');
  console.log('fijas', habFijas, '| superguarda repartida', habs.get('wonder-guard'), 'pereza', habs.get('truant'), 'predicción', habs.get('forecast'), '| shedinja', h('shedinja'), 'slaking', h('slaking'));
}
const c = crearCodigo('frlg', { hab: true, habFijas: true, perfil: 'normal', semilla: 5, mejoras: {} }); const l = leerCodigo(c); console.log(c, l.o.hab, l.o.habFijas);
