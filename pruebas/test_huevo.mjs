import fs from 'node:fs';
import { leerRomBW } from '/home/claude/dex-universal/app/src/lib/rom/bw.js';
import { descomprimirCodigo } from '/home/claude/dex-universal/app/src/lib/rom/nds.js';
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const mapa = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/mapas/gen5.json'));
const of = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/paquetes/negro-blanco.json'));
const t0 = Date.now();
const { paquete: p, avisos } = await leerRomBW(leer, mapa, of);
console.log('ms', Date.now() - t0, avisos);
const om = new Map(of.maquinas.map(m => [m.id, m.movimiento]));
console.log('MT distintas de la oficial:', p.maquinas.filter(m => om.get(m.id) !== m.movimiento).map(m => `${m.nombre}: ${m.movimiento} (oficial ${om.get(m.id)})`));
const oe = new Map(of.especies.map(e => [e.id, e]));
let dh = 0, ej = [];
for (const e of p.especies) { const o = oe.get(e.id); if (!o) continue; if (JSON.stringify(e.aprendizaje.huevo) !== JSON.stringify(o.aprendizaje.huevo)) { dh++; if (ej.length < 4) ej.push([e.id, e.aprendizaje.huevo.filter(x => !o.aprendizaje.huevo.includes(x)), o.aprendizaje.huevo.filter(x => !e.aprendizaje.huevo.includes(x))]); } }
console.log('huevo distintos', dh, JSON.stringify(ej));
console.log('cyndaquil huevo', p.especies.find(e => e.id === 'cyndaquil').aprendizaje.huevo.length, 'rotom-frost huevo', p.especies.find(e=>e.id==='rotom-frost').aprendizaje.huevo);
