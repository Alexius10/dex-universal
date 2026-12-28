import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const [f, ids] of [['/home/claude/roms/fr/pkrofu.gba', ['entrenador-326', 'entrenador-329', 'entrenador-414']], ['/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc', ['cr-ent-9-1', 'cr-ent-9-4']]]) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  for (const k of ['dificil', 'muy_dificil']) {
    const pf = PERFILES[k];
    const { R } = calcularReceta(b, { aleatorio: { ent: true, reg: true, semilla: 5, v: 2 }, dificultad: { porcentaje: pf.porcentaje, evolucionar: true, modo: 'tramos', perfil: k, jefes: pf.jefes } }, null, b.reglas);
    console.log((R.regalos ?? []).filter(r => r.inicial).map(r => r.especie).join(','));
    console.log(b.manifiesto.juego_base, k, ids.map(id => { const t = R.entrenadores.find(x => x.id === id); return id + ':' + t.equipo.map(m => m.especie + m.nivel).join(','); }).join(' | '));
  }
}
