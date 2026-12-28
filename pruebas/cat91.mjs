import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, capaDe } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { rolEspecie } from '/home/claude/dex-universal/app/src/lib/aleatorioMovs.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const dp = new Map(cargar('diamante-perla').movimientos.map(m => [m.id, m.categoria]));
const hijo = { manifiesto: { id: 'x', extiende: 'b' }, reglas: { categoria_dano: 'por_movimiento' }, movimientos: base.movimientos.filter(m => (m.potencia ?? 0) > 1 && dp.get(m.id)).map(m => ({ id: m.id, categoria: dp.get(m.id) })) };
const catTipo = new Map(base.tipos.map(t => [t.id, t.categoria]));
for (const receta of [{ aleatorio: { salv: false, ent: true, reg: false, semilla: 5, v: 2 } }, { dificultad: { porcentaje: 15, evolucionar: true, modo: 'tramos', perfil: 'dificil', semilla: 1, jefes: { movimientos: 'logicos', mt: true, ia: true, curas: true, tramos: [{ pokemon: 4, potMin: 0, potMax: 80, objetos: 'bayas' }, { pokemon: 5, potMin: 50, potMax: 0, objetos: 'competitivos' }, { pokemon: 6, potMin: 60, potMax: 0, objetos: 'competitivos' }] } } }]) {
  const h = { ...hijo, receta };
  const R = await capaDe(base, h, {});
  const p = resolver(R, h);
  const E = new Map(p.especies.map(e => [e.id, e])), M = new Map(p.movimientos.map(m => [m.id, m]));
  const cat = m => (!((m.potencia ?? 0) > 1) ? 'estado' : m.categoria ?? catTipo.get(m.tipo));
  let mal = 0, tot = 0; const ej = [];
  for (const t of p.entrenadores.filter(t => t.con_movimientos && !t.sin_uso)) for (const m of t.equipo) {
    const rol = rolEspecie(E.get(m.especie), 15); if (rol === 'mixto') continue; tot++;
    const malos = (m.movimientos ?? []).filter(id => { const c = cat(M.get(id)); return c !== 'estado' && c !== rol; });
    if (malos.length) { mal++; if (ej.length < 4) ej.push(`${t.nombre}: ${m.especie} (${rol}) ${malos.join(',')} | ${m.movimientos.join(',')}`); }
  }
  console.log(Object.keys(receta)[0], 'Pokémon no mixtos con ataques de la otra categoría:', mal, 'de', tot); ej.forEach(x => console.log('  ', x));
}
