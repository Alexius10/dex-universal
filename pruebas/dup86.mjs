import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { aplicarDificultad, PERFILES, esJefe } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc', '/home/claude/roms/fr/pkrofu.gba', '/home/claude/roms/em/ind-pes.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const dup = t => t.equipo.length - new Set(t.equipo.map(m => m.especie)).size;
  for (const pf of ['normal', 'dificil', 'muy_dificil']) for (const sem of [1, 2, 3]) {
    const c = PERFILES[pf];
    const r = aplicarDificultad(base, base.entrenadores, { porcentaje: c.porcentaje, evolucionar: c.evolucionar ?? true, jefes: c.jefes, semilla: sem });
    const jefes = r.filter(t => !t.sin_uso && esJefe(t));
    const mal = jefes.filter(t => dup(t) > 0);
    const menos = jefes.filter((t, i) => t.equipo.length < (base.entrenadores.find(b => b.id === t.id).equipo.length));
    console.log(f.split('/').pop().slice(0, 20), pf, sem, 'jefes', jefes.length, 'con repetidos', mal.length, mal.slice(0, 3).map(t => t.nombre + ':' + t.equipo.map(m => m.especie).join(',')).join(' | '), 'perdieron:', menos.length);
  }
}
{
  const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
  const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const E = new Map(base.especies.map(e => [e.id, e]));
  for (const pf of ['dificil', 'muy_dificil']) {
    const c = PERFILES[pf];
    const r = aplicarDificultad(base, base.entrenadores, { porcentaje: c.porcentaje, evolucionar: true, jefes: c.jefes, semilla: 1 });
    const cortos = r.filter(t => !t.sin_uso && esJefe(t) && t.equipo.length < 4);
    console.log(pf, 'jefes con <4:', cortos.map(t => t.nombre + ' ' + t.equipo.length).join(', ') || 'ninguno');
    for (const nom of ['Morti', 'Débora', 'Yasmina', 'Fredo', 'Lance']) {
      const t = r.find(x => x.nombre.endsWith(nom) && esJefe(x));
      console.log(' ', nom, t.equipo.map(m => `${E.get(m.especie).nombre}(${E.get(m.especie).tipos.join('/')}) ${m.nivel}`).join(', '));
    }
  }
}
