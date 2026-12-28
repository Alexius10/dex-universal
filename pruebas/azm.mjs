import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { azarAprendizaje, rolEspecie } from '/home/claude/dex-universal/app/src/lib/aleatorioMovs.js';
import { generador } from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const p = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
p.reglas = { ...(p.reglas ?? {}), categoria_dano: process.argv[2] === 'div' ? 'por_movimiento' : p.reglas?.categoria_dano };
if (process.argv[2] === 'div') { const of = cargar('diamante-perla'); const c = new Map(of.movimientos.map(m => [m.id, m.categoria])); for (const m of p.movimientos) m.categoria = c.get(m.id) ?? null; }
const mv = new Map(p.movimientos.map(m => [m.id, m]));
const r = azarAprendizaje(p, { modo: 'estadisticas', mt: true }, generador(42));
for (const id of ['charmander', 'machop', 'alakazam', 'tyranitar', 'pikachu']) {
  const e = r.find(x => x.id === id), o = p.especies.find(x => x.id === id);
  console.log(id, rolEspecie(o, 15), e.aprendizaje.nivel.map(([l, m]) => `${l}:${mv.get(m).nombre}(${mv.get(m).potencia ?? '-'}${mv.get(m).categoria ? mv.get(m).categoria[0] : ''})`).join(' '), '| MT', o.aprendizaje.maquinas.length, '→', e.aprendizaje.maquinas.length);
}
const r2 = azarAprendizaje(p, { modo: 'estadisticas', mt: true }, generador(42)); console.log('determinista', JSON.stringify(r) === JSON.stringify(r2));
