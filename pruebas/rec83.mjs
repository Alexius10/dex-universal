import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularHackRapido, recetaDeRapido } from '/home/claude/dex-universal/app/src/lib/hackRapido.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { cargarFuentes } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const fuentes = await cargarFuentes(async id => cargar(id));
for (const [i, o] of [
  { regMov: true, regEsp: true, salv: true, ent: true, reg: true, movs: true, evo: true, perfil: 'dificil', semilla: 1234 },
  { regMov: false, regEsp: true, salv: false, ent: true, libre: true, reg: true, movs: false, evo: false, perfil: 'muy_dificil', semilla: 99 },
  { regMov: true, regEsp: false, salv: true, ent: false, reg: false, movs: true, evo: true, perfil: 'normal', semilla: 7 },
].entries()) {
  const a = calcularHackRapido(base, base, fuentes, { ...structuredClone(o), mejoras: {} });
  const { R } = calcularReceta(base, recetaDeRapido(o), fuentes, base.reglas);
  const mal = Object.keys(a.porSeccion).filter(s => JSON.stringify(a.porSeccion[s]) !== JSON.stringify(R[s]));
  console.log(i, Object.keys(a.porSeccion).join(','), 'distintas:', mal.join(',') || 'ninguna');
}
