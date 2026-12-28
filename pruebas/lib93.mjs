import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, capaDe } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const E = new Map(base.especies.map(e => [e.id, e]));
const lideres = ['Pegaso', 'Antón', 'Morti', 'Fredo', 'Yasmina', 'Débora', 'Mento', 'Koga', 'Bruno', 'Karen'];
for (const libre of [false, true]) for (const dif of [null, 'dificil']) {
  const rec = { aleatorio: { salv: false, ent: true, reg: false, semilla: 9, v: 2, ...(libre ? { libre: true } : {}) }, ...(dif ? { dificultad: { ...PERFILES[dif], modo: 'tramos', perfil: dif, semilla: 1 } } : {}) };
  const h = { manifiesto: { id: 'x' }, receta: rec }; const p = resolver(await capaDe(base, h, {}), h);
  const dup = p.entrenadores.filter(t => !t.sin_uso && t.equipo.length !== new Set(t.equipo.map(m => m.especie)).size).length;
  console.log(libre ? 'todo al azar' : 'con su tipo ', dif ?? 'sin dificultad', '| repetidos', dup);
  for (const n of ['Pegaso', 'Morti', 'Karen']) { const t = p.entrenadores.find(x => x.nombre.endsWith(n)); console.log('   ', n, t.equipo.map(m => `${m.especie}(${E.get(m.especie).tipos.join('/')})`).join(', ')); }
}
