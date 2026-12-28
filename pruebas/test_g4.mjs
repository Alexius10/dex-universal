import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const { paquete: p, info, avisos } = await leerRomDS(leer, async g => mapas(g), nombres, async id => cargar(id));
console.log(info, avisos);
const of = cargar(p.manifiesto.comparar_con);
const cmp = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const oE = new Map(of.especies.map(e => [e.id, e]));
const cuenta = {}, ej = {};
for (const e of p.especies) {
  const o = oE.get(e.id); if (!o) { (ej.sinOficial ??= []).push(e.id); continue; }
  for (const k of ['nombre', 'tipos', 'stats', 'habilidades', 'crecimiento', 'ratio_captura', 'ratio_hembra']) if (!cmp(e[k], o[k])) { cuenta[k] = (cuenta[k] ?? 0) + 1; (ej[k] ??= []).push(`${e.id}: ${JSON.stringify(e[k])} vs ${JSON.stringify(o[k])}`); }
  const evE = x => JSON.stringify((x.evoluciones ?? []).map(v => [v.a, v.metodo, Object.fromEntries(Object.entries(v.condiciones ?? {}).filter(([k]) => !['ubicacion','detalle','cerca_de_roca'].includes(k)))]));
  if (evE(e) !== evE(o)) { cuenta.evo = (cuenta.evo ?? 0) + 1; (ej.evo ??= []).push(`${e.id}: ${evE(e)} vs ${evE(o)}`); }
  for (const k of ['nivel', 'maquinas', 'huevo']) { const a = JSON.stringify(e.aprendizaje[k]), b = JSON.stringify(k === 'nivel' ? o.aprendizaje?.nivel : [...(o.aprendizaje?.[k] ?? [])].sort()); if (a !== b) { cuenta[k] = (cuenta[k] ?? 0) + 1; (ej[k] ??= []).push(e.id); } }
}
const oM = new Map(of.movimientos.map(m => [m.id, m]));
for (const m of p.movimientos) { const o = oM.get(m.id); if (!o) { (ej.movSin ??= []).push(m.id); continue; } for (const k of ['nombre', 'tipo', 'categoria', 'potencia', 'precision', 'pp', 'prioridad']) if (!cmp(m[k], o[k])) { cuenta['mov.' + k] = (cuenta['mov.' + k] ?? 0) + 1; (ej['mov.' + k] ??= []).push(`${m.id}: ${m[k]} vs ${o[k]}`); } }
console.log('especies', p.especies.length, 'movs', p.movimientos.length, 'habs', p.habilidades.length, 'objetos', p.objetos.length, 'mt', p.maquinas.length, 'tipos', p.tipos.map(t => t.nombre).join(','));
console.log('tabla tipos igual a la oficial:', cmp(p.tabla_tipos, of.tabla_tipos));
console.log('diferencias', cuenta);
for (const [k, v] of Object.entries(ej)) console.log(k, v.length, v.slice(0, 4));
const c = {}; for (const t of p.entrenadores) c[t.combate] = (c[t.combate] ?? 0) + 1; console.log('entrenadores', p.entrenadores.length, c, p.entrenadores.slice(0, 5).map(t => t.nombre));
fs.writeFileSync('/tmp/paquete_hgss.json', JSON.stringify(p));
