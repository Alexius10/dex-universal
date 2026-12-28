// v1.31: la Regulación actual se escribe entera: tras aplicarla, escribir la ROM y volver a leerla, no queda nada por cambiar
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { cargarFuentes, proponerMovimientos, proponerEspecies } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const F = await cargarFuentes(async id => cargar(id));
const ruta = process.argv[2], conDiv = process.argv[3] === 'div';
const rom = new Uint8Array(fs.readFileSync(ruta));
const b = await leer(rom);
const reglas = conDiv ? { ...b.reglas, categoria_dano: 'por_movimiento' } : b.reglas;
const op = { porMovimiento: conDiv, probabilidad: ['cristal', 'frlg', 'e'].includes(b.manifiesto.juego_base) };
const antes = proponerMovimientos(b, F, op);
const cuenta = l => { const c = {}; for (const m of l) for (const k of m.cambios) c[k.campo] = (c[k.campo] ?? 0) + 1; return c; };
console.log(ruta.split('/').pop(), 'propuestos:', antes.length, JSON.stringify(cuenta(antes)));
for (const id of ['rain-dance', 'sunny-day', 'ingrain', 'roar', 'struggle', 'mind-reader', 'vital-throw', 'mean-look']) { const x = antes.find(m => m.id === id); if (x) console.log('  ', id, JSON.stringify(x.cambios)); }
const { R } = calcularReceta(b, { regulacion: { movs: { campos: null }, esp: { campos: null } } }, F, reglas);
if (conDiv) R.reglas = { ...R.reglas, categoria_dano: 'por_movimiento' };
const r = escribirGen5(rom.slice().buffer, b, R);
if (r.noAplicados?.length) console.log('no aplicados:', r.noAplicados.slice(0, 8));
const b2 = await leer(new Uint8Array(r.rom));
const despues = proponerMovimientos(b2, F, op);
console.log('quedan movimientos:', despues.length, JSON.stringify(cuenta(despues)), despues.slice(0, 6).map(x => x.id + ':' + JSON.stringify(x.cambios)).join(' | '));
// comparar lo que se quería (R) con lo leído
const dif = {};
const e2 = new Map(b2.especies.map(e => [e.id, e]));
for (const e of R.especies) { const x = e2.get(e.id); if (!x) continue;
  const k = (n, a, c) => { if (JSON.stringify(a) !== JSON.stringify(c)) (dif[n] ??= []).push(e.id); };
  k('stats', e.stats, x.stats); k('tipos', e.tipos, x.tipos); k('habilidades', e.habilidades, x.habilidades);
  k('nivel', e.aprendizaje?.nivel, x.aprendizaje?.nivel); k('maquinas', [...(e.aprendizaje?.maquinas ?? [])].sort(), [...(x.aprendizaje?.maquinas ?? [])].sort()); k('tutor', [...(e.aprendizaje?.tutor ?? [])].sort(), [...(x.aprendizaje?.tutor ?? [])].sort()); }
console.log('especies distintas de lo pedido:', JSON.stringify(Object.fromEntries(Object.entries(dif).map(([a, l]) => [a, l.length + ' ' + l.slice(0, 5).join(',')]))));
const m2 = new Map(b2.movimientos.map(m => [m.id, m])); const dm = {};
for (const m of R.movimientos) { const x = m2.get(m.id); if (!x) continue; for (const c of ['potencia', 'precision', 'pp', 'tipo', ...(conDiv ? ['categoria'] : [])]) if (m[c] !== x[c]) (dm[c] ??= []).push(`${m.id}:${m[c]}→${x[c]}`); if (op.probabilidad && (m.efecto?.probabilidad ?? null) !== (x.efecto?.probabilidad ?? null)) (dm.prob ??= []).push(m.id); }
console.log('movimientos distintos de lo pedido:', JSON.stringify(Object.fromEntries(Object.entries(dm).map(([a, l]) => [a, l.length + ' ' + l.slice(0, 6).join(',')]))));
const desp2 = proponerEspecies(b2, F); const ce = {}; for (const x of desp2) for (const k of Object.keys(x.cambios)) if (x.cambios[k]) ce[k] = (ce[k] ?? 0) + 1;
console.log('quedan especies:', desp2.length, JSON.stringify(ce));
