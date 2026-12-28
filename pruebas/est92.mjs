import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, capaDe } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const M = new Map(base.movimientos.map(m => [m.id, m]));
const est = id => !((M.get(id)?.potencia ?? 0) > 1);
const contar = (p, nombre) => {
  const ts = p.entrenadores.filter(t => t.con_movimientos && !t.sin_uso);
  let pk = 0, conEst = 0, tox = 0, peor = 0, rep = 0; const usos = new Map();
  for (const t of ts) { let tt = 0; const vistos = new Set(); for (const m of t.equipo) { pk++; const e = (m.movimientos ?? []).filter(est); if (e.length) conEst++; if (m.movimientos?.includes('toxic')) { tox++; tt++; } for (const x of e) { if (vistos.has(x)) rep++; vistos.add(x); usos.set(x, (usos.get(x) ?? 0) + 1); } } peor = Math.max(peor, tt); }
  console.log(nombre.padEnd(12), 'Pokémon', pk, '| con estado', conEst, `(${Math.round(100 * conEst / pk)} %)`, '| Tóxico', tox, '| máx. Tóxico en un equipo', peor, '| estado repetido en un equipo', rep, '| más usados', [...usos].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, v]) => k + ' ' + v).join(', '));
};
contar(base, 'original');
const hijo = { manifiesto: { id: 'x' } };
for (const [nom, rec] of [['aleatorio', { aleatorio: { salv: false, ent: true, reg: false, semilla: 5, v: 2 } }], ['difícil', { dificultad: { ...PERFILES.dificil, modo: 'tramos', perfil: 'dificil', semilla: 1 } }], ['muy difícil', { dificultad: { ...PERFILES.muy_dificil, modo: 'tramos', perfil: 'muy_dificil', semilla: 1 } }]]) {
  const h = { ...hijo, receta: rec }; contar(resolver(await capaDe(base, h, {}), h), nom);
}
