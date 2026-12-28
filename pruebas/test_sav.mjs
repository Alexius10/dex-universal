import fs from 'node:fs';
import { leerRomBW } from '/home/claude/dex-universal/app/src/lib/rom/bw.js';
import { leerSavBW } from '/home/claude/dex-universal/app/src/lib/sav/bw.js';
import { calcularStats, nivelDeExp } from '/home/claude/dex-universal/app/src/lib/sav/pk5.js';
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const mapa = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/mapas/gen5.json'));
const of = JSON.parse(fs.readFileSync('/home/claude/dex-universal/app/public/paquetes/negro-blanco.json'));
const { paquete } = await leerRomBW(leer, mapa, of);
const sav = leerSavBW(fs.readFileSync(process.argv[3]));
console.log(sav.entrenador, sav.avisos);
const esp = new Map(paquete.especies.filter(e=>!e.forma_de).map(e => [e.numero, e])), ofEsp = new Map(of.especies.filter(e=>!e.forma_de).map(e => [e.numero, e]));
const deSav = p => p.forma ? paquete.especies.find(e => e.numero === p.especie && e.indice_forma === p.forma) : esp.get(p.especie);
const movN = n => paquete.movimientos.find(m => m.id === mapa.movimientos[n])?.nombre ?? n;
for (const p of sav.equipo) {
  const e = deSav(p), o = ofEsp.get(p.especie);
  const calc = calcularStats(e.stats, p.iv, p.ev, p.nivel, p.naturaleza), calcOf = calcularStats(o.stats, p.iv, p.ev, p.nivel, p.naturaleza);
  const ok = JSON.stringify(calc) === JSON.stringify(p.statsGuardados), okOf = JSON.stringify(calcOf) === JSON.stringify(p.statsGuardados);
  console.log(p.mote, e.nombre, 'nv', p.nivel, 'nvExp', nivelDeExp(e.crecimiento, p.exp), mapa.naturalezas[p.naturaleza], 'hab', mapa.habilidades[p.habilidad], 'obj', mapa.objetos[p.objeto], p.movimientos.map(movN).join('/'), '| stats hack', ok ? 'OK' : 'NO', '| stats oficiales', okOf ? 'OK' : 'NO', p.variocolor ? 'VARIOCOLOR' : '');
  if (!ok) console.log('  guardado', p.statsGuardados, 'calc', calc);
}
let tot=0,mal=0,nivelMal=0; for (const c of sav.cajas) for (const p of c.pokemon){tot++; if(!p.sumaOk)mal++; if(!deSav(p)) console.log('sin especie',p.especie,p.forma);}
console.log('cajas', tot, 'suma mal', mal, sav.cajas.slice(0,2).map(c=>c.nombre+': '+c.pokemon.map(p=>{const e=deSav(p);return e.nombre+' nv'+nivelDeExp(e.crecimiento,p.exp)}).join(', ')));
console.log('formas extraídas', paquete.especies.filter(e=>e.forma_de).map(e=>e.id).join(' '));
