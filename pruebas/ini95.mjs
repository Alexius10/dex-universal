import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const E = new Map(base.especies.map(e => [e.id, e]));
for (const modo of ['parecida', 'tres_fases', 'trio', 'libre']) for (const s of [1, 2, 3]) {
  const { R } = calcularReceta(base, { aleatorio: { reg: true, modoIni: modo, semilla: s, v: 2 } }, null, base.reglas);
  const ini = R.regalos.filter(x => x.inicial);
  const rival = R.entrenadores.find(t => /^Rival/.test(t.nombre))?.equipo.map(m => m.especie).join(',');
  console.log(modo.padEnd(10), s, ini.map(x => `${x.especie}(${E.get(x.especie).tipos.join('/')})`).join(' '), '| rival 1:', rival);
}
