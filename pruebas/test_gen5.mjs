import fs from 'node:fs';
import { leerRomGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapa = JSON.parse(fs.readFileSync(P + 'mapas/gen5.json')), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const t0 = Date.now();
const { paquete: p, info, avisos } = await leerRomGen5(leer, mapa, nombres, async id => cargar(id));
console.log(info, 'ms', Date.now() - t0); console.log('avisos', avisos);
console.log('especies', p.especies.length, 'movs', p.movimientos.length, 'habs', p.habilidades.length, 'objs', p.objetos.length, 'tipos', p.tipos.map(t => t.id).join(','));
const of = cargar(info.familia === 'bw' ? 'negro-blanco' : 'negro2-blanco2');
const oe = new Map(of.especies.map(e => [e.id, e])), om = new Map(of.movimientos.map(m => [m.id, m]));
let d = { stats: 0, tipos: 0, nivel: 0, maq: 0, huevo: 0, evo: 0, habs: 0, sinOficial: 0 }; const ej = {};
for (const e of p.especies) { const o = oe.get(e.id); if (!o) { d.sinOficial++; continue; }
  const c = (k, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) { d[k]++; (ej[k] ??= []).length < 3 && ej[k].push(e.id); } };
  c('stats', e.stats, o.stats); c('tipos', e.tipos, o.tipos); c('nivel', e.aprendizaje.nivel, o.aprendizaje.nivel); c('maq', e.aprendizaje.maquinas, o.aprendizaje.maquinas); c('huevo', e.aprendizaje.huevo, o.aprendizaje.huevo);
  c('evo', e.evoluciones.map(v => [v.a, v.metodo, v.condiciones]).sort(), o.evoluciones.map(v => [v.a, v.metodo, v.condiciones]).sort()); c('habs', e.habilidades, o.habilidades); }
console.log('diferencias con oficial', d, JSON.stringify(ej));
let dm = 0, ejm = []; for (const m of p.movimientos) { const o = om.get(m.id); if (!o) continue; for (const k of ['tipo','categoria','potencia','precision','pp','prioridad']) if (m[k] !== o[k]) { dm++; ejm.length < 6 && ejm.push(`${m.id}.${k} ${m[k]}/${o[k]}`); } }
console.log('movs dif', dm, ejm);
console.log('tabla fuego', JSON.stringify(p.tabla_tipos.fire), 'hada', JSON.stringify(p.tabla_tipos.fairy));
console.log('nuevos especies ej', p.especies.filter(e => e.nuevo_hack).slice(0, 8).map(e => e.id + ':' + e.nombre));
console.log('nuevos movs ej', p.movimientos.filter(m => m.nuevo_hack).slice(0, 8).map(m => m.id + ':' + m.nombre), 'habs nuevas', p.habilidades.filter(h => h.nuevo_hack).map(h => h.nombre).slice(0, 10));
console.log('sin oficial (especies)', p.especies.filter(e => !oe.has(e.id) && !e.nuevo_hack && !e.forma_de).length, p.especies.filter(e => !e.forma_de).length);
fs.writeFileSync('/tmp/paquete_' + info.familia + '.json', JSON.stringify(p));
