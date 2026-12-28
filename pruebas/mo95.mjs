import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
let arreglos = 0, sin = 0;
for (let s = 1; s <= 40; s++) for (const modo of ['zona', 'global', 'hueco']) {
  const { resumen } = calcularReceta(base, { aleatorio: { salv: true, modoSalv: modo, reg: true, semilla: s, v: 2 } }, null, base.reglas);
  if (resumen.aleatorio.mo) { arreglos++; if (arreglos <= 4) console.log(modo, s, JSON.stringify(resumen.aleatorio.mo)); }
  if (resumen.aleatorio.moSinArreglo) sin++;
}
console.log('120 aleatorios: con arreglo', arreglos, 'sin poder arreglar', sin);
const { resumen } = calcularReceta(base, { aleatorio: { salv: true, reg: true, semilla: 1, v: 2 } }, null, { ...base.reglas, parches_cristal: { mo: true } });
console.log('con MO sin enseñar:', resumen.aleatorio.mo ?? 'nada');
{ // forzado: nadie aprende Surf salvo Lapras
  const b2 = structuredClone(base);
  for (const e of b2.especies) if (e.id !== 'lapras' && e.aprendizaje?.maquinas) e.aprendizaje.maquinas = e.aprendizaje.maquinas.filter(m => m !== 'surf');
  const { R, resumen } = calcularReceta(b2, { aleatorio: { salv: true, reg: true, semilla: 1, v: 2 } }, null, b2.reglas);
  console.log('forzado (solo Lapras aprende Surf):', JSON.stringify(resumen.aleatorio.mo), resumen.aleatorio.moSinArreglo ?? '');
}
