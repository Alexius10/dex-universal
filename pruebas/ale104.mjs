import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/fr/pkrofu.gba', '/home/claude/roms/em/ind-pes.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const b = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const { R } = calcularReceta(b, { aleatorio: { ent: true, semilla: 1234, v: 2 }, dificultad: { porcentaje: 15, evolucionar: true, modo: 'tramos', perfil: 'dificil' } }, null, b.reglas);
  const esp = new Map(R.especies.map(e => [e.id, e]));
  let mal = 0, tot = 0;
  for (const t of R.entrenadores.filter(t => t.jefe && !t.jefe.variado)) {
    const o = b.entrenadores.find(x => x.id === t.id);
    const cuenta = new Map(); for (const m of o.equipo) for (const ty of esp.get(m.especie)?.tipos ?? []) cuenta.set(ty, (cuenta.get(ty) ?? 0) + 1);
    const tipo = [...cuenta].sort((a, b) => b[1] - a[1])[0][0];
    tot++; const n = t.equipo.filter(m => !(esp.get(m.especie)?.tipos ?? []).includes(tipo)).length; if (n) { mal++; console.log('  fuera:', t.nombre, tipo, t.equipo.map(m => m.especie + ':' + (esp.get(m.especie)?.tipos ?? []).join('/')).join(' ')); }
    if (/Brock|Petra|Roxanne|Lorelei/.test(t.nombre)) console.log(t.nombre, tipo, t.equipo.map(m => m.especie).join(','));
  }
  console.log(b.manifiesto.juego_base, 'jefes tipados:', tot, 'con alguno fuera de su tipo:', mal);
}
