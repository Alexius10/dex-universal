import fs from 'node:fs';
import { leerRomBW } from '/home/claude/dex-universal/app/src/lib/rom/bw.js';
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const mapa = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/mapas/gen5.json'));
const of = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/paquetes/negro-blanco.json'));
const t0 = Date.now();
const { paquete: p, info } = await leerRomBW(leer, mapa, of);
console.log(info, 'ms', Date.now() - t0, 'esp', p.especies.length, 'movs', p.movimientos.length, 'habs', p.habilidades.length, 'objs', p.objetos.length);
const O = s => new Map(of[s].map(e => [e.id, e]));
const oe = O('especies'), om = O('movimientos'), oh = O('habilidades');
const dif = { stats: [], tipos: [], habs: [], nivel: [], maq: [], evo: [], nombre: [], crec: [], gen: [] };
for (const e of p.especies) {
  const o = oe.get(e.id); if (!o) { dif.nombre.push('falta ' + e.id); continue; }
  if (JSON.stringify(e.stats) !== JSON.stringify(o.stats)) dif.stats.push(e.id);
  if (JSON.stringify(e.tipos) !== JSON.stringify(o.tipos)) dif.tipos.push(`${e.id}:${e.tipos}/${o.tipos}`);
  if (JSON.stringify(e.habilidades) !== JSON.stringify(o.habilidades)) dif.habs.push(`${e.id}:${JSON.stringify(e.habilidades)} vs ${JSON.stringify(o.habilidades)}`);
  if (JSON.stringify(e.aprendizaje.nivel) !== JSON.stringify(o.aprendizaje.nivel)) dif.nivel.push(e.id);
  if (JSON.stringify(e.aprendizaje.maquinas) !== JSON.stringify(o.aprendizaje.maquinas)) dif.maq.push(e.id);
  const ev = x => JSON.stringify(x.evoluciones.map(v => [v.a, v.metodo, v.condiciones]).sort());
  if (ev(e) !== ev(o)) dif.evo.push(`${e.id}: ${ev(e)} || ${ev(o)}`);
  if (e.nombre !== o.nombre) dif.nombre.push(`${e.nombre}/${o.nombre}`);
  if (e.crecimiento !== o.crecimiento) dif.crec.push(e.id);
  if (e.ratio_hembra !== o.ratio_hembra) dif.gen.push(`${e.id}:${e.ratio_hembra}/${o.ratio_hembra}`);
}
const dm = [];
for (const m of p.movimientos) { const o = om.get(m.id); if (!o) { dm.push('falta ' + m.id); continue; }
  for (const k of ['nombre','tipo','categoria','potencia','precision','pp','prioridad']) if (m[k] !== o[k]) dm.push(`${m.id}.${k}: ${m[k]}/${o[k]}`);
  if (JSON.stringify(m.efecto) !== JSON.stringify(o.efecto)) dm.push(`${m.id}.efecto ${JSON.stringify(m.efecto)}/${JSON.stringify(o.efecto)}`); }
for (const [k, v] of Object.entries(dif)) console.log(k, v.length, v.slice(0, 6));
console.log('movs dif', dm.length); const g={}; for (const x of dm){const k=x.split(':')[0].split('.').pop().split(' ')[0]; g[k]=(g[k]||0)+1;} console.log(g); console.log(dm.filter(x=>x.includes('efecto')).slice(0,12));
const dh = p.habilidades.filter(h => oh.get(h.id)?.nombre !== h.nombre).map(h => `${h.nombre}/${oh.get(h.id)?.nombre}`); console.log('habs dif', dh.length, dh.slice(0, 8));
console.log(JSON.stringify(p.especies.find(e => e.id === 'cyndaquil')).slice(0, 400));
