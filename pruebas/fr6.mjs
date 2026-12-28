import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES, esJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba'));
const base = await leer(rom);
const nom = new Map(base.especies.map(e => [e.id, e.nombre]));
for (const perfil of ['dificil', 'muy_dificil']) {
  const c = PERFILES[perfil];
  const ed = structuredClone(base);
  ed.entrenadores = aplicarDificultad(ed, ed.entrenadores, { porcentaje: c.porcentaje, evolucionar: true, jefes: c.jefes, semilla: 77 });
  const b = new Map(base.entrenadores.map(t => [t.id, t])); const mx = t => Math.max(...t.equipo.map(m => m.nivel));
  console.log(perfil, 'jefes más flojos:', ed.entrenadores.filter(t => esJefe(t) && (mx(t) < mx(b.get(t.id)) || t.equipo.length < b.get(t.id).equipo.length)).length, '| sin uso tocados:', ed.entrenadores.filter(t => t.sin_uso && JSON.stringify(t) !== JSON.stringify(b.get(t.id))).length);
  for (const i of [414, 326, 418, 413]) { const t = ed.entrenadores.find(x => x.indice === i); console.log('  ', t.nombre, t.equipo.map(m => `${nom.get(m.especie)} ${m.nivel}${m.objeto ? ' @' + m.objeto : ''} [${(m.movimientos ?? []).join(',')}]`).join(' | ')); }
  const r = escribirGen5(rom.slice().buffer, base, ed);
  console.log('  no aplicados', r.noAplicados.length, r.noAplicados.slice(0, 3));
  const re = await leer(r.rom);
  const f = t => JSON.stringify(t.equipo.map(m => [m.especie, m.nivel, m.objeto, m.movimientos]));
  console.log('  iguales al releer', re.entrenadores.every((t, i) => f(t) === f(ed.entrenadores[i])));
  fs.writeFileSync(`/tmp/fr_${perfil}.gba`, r.rom);
}
