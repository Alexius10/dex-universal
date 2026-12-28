import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES, tramoCristal } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const nom = new Map([...p.especies, ...p.movimientos, ...p.objetos].map(x => [x.id, x.nombre]));
for (const perfil of ['dificil', 'muy_dificil']) {
  const c = PERFILES[perfil];
  const r = aplicarDificultad(p, p.entrenadores, { porcentaje: c.porcentaje, evolucionar: true, jefes: c.jefes, semilla: 1234 });
  console.log('==', perfil, 'jefes', r.filter(t => tramoCristal(t) != null).length);
  for (const id of ['cr-ent-1-1', 'cr-ent-9-1', 'cr-ent-4-1', 'cr-ent-51-1', 'cr-ent-16-1', 'cr-ent-63-1']) {
    const t = r.find(x => x.id === id);
    console.log(t.nombre, `[T${tramoCristal(t) + 1}]`, t.equipo.map(m => `${nom.get(m.especie)} ${m.nivel}${m.objeto ? ' @' + nom.get(m.objeto) : ''} (${(m.movimientos ?? []).map(x => nom.get(x)).join(', ')})`).join(' | '));
  }
  const b = JSON.stringify(r).length; console.log('tamaño json', b);
}
const r2 = aplicarDificultad(p, p.entrenadores, { porcentaje: 30, evolucionar: true, jefes: PERFILES.muy_dificil.jefes, semilla: 1234 });
const r3 = aplicarDificultad(p, p.entrenadores, { porcentaje: 30, evolucionar: true, jefes: PERFILES.muy_dificil.jefes, semilla: 1234 });
console.log('determinista', JSON.stringify(r2) === JSON.stringify(r3));
fs.writeFileSync('/tmp/dif_md.json', JSON.stringify(r2));
