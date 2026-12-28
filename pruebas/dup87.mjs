import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { azarEntrenadores, generador } from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc', '/home/claude/roms/fr/pkrofu.gba', '/home/claude/roms/em/ind-pes.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const E = new Map(base.especies.map(e => [e.id, e]));
  const dup = t => t.equipo.length - new Set(t.equipo.map(m => m.especie)).size;
  const vivos = l => l.filter(t => !t.sin_uso && t.equipo?.length);
  const res = [];
  for (const pf of ['normal', 'dificil', 'muy_dificil']) {
    const c = PERFILES[pf];
    const r = vivos(aplicarDificultad(base, base.entrenadores, { porcentaje: c.porcentaje, evolucionar: c.evolucionar ?? true, jefes: c.jefes, semilla: 1 }));
    const sinMov = r.filter(t => t.con_movimientos && t.equipo.some(m => !m.movimientos?.length)).length;
    const menos = r.filter(t => t.equipo.length < base.entrenadores.find(b => b.id === t.id).equipo.length).length;
    res.push(`${pf}: repetidos ${r.filter(dup).length}/${r.length} sinMov ${sinMov} menos ${menos}`);
  }
  let m = 0, tot = 0; for (let s = 1; s <= 10; s++) { const r = vivos(azarEntrenadores(base, base.entrenadores, generador(s))); tot += r.length; m += r.filter(dup).length; }
  res.push(`aleatorio: ${m}/${tot}`);
  console.log(f.split('/').pop().slice(0, 18), '| original', vivos(base.entrenadores).filter(dup).length, '|', res.join(' | '));
  const r = aplicarDificultad(base, base.entrenadores, { porcentaje: 10, evolucionar: true, jefes: PERFILES.dificil.jefes, semilla: 1 });
  const ej = base.entrenadores.filter(t => !t.sin_uso && dup(t)).slice(0, 3);
  for (const t of ej) console.log('   ', t.nombre, t.equipo.map(x => E.get(x.especie).nombre).join(','), '=>', r.find(x => x.id === t.id).equipo.map(x => E.get(x.especie).nombre + ' ' + x.nivel).join(','));
}
