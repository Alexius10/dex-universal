import { readFileSync } from 'fs';
import { localizar2, leerSalvajes2 } from '/home/claude/dex-universal/app/src/lib/rom/salvajes2.js';
const d = new Uint8Array(readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const car = new Map([[0x7f,' '],[0x1f,' ']]);
for (let i=0;i<26;i++){car.set(0x80+i,String.fromCharCode(65+i));car.set(0xa0+i,String.fromCharCode(97+i));}
for (let i=0;i<10;i++) car.set(0xf6+i,String(i));
Object.entries({0xe3:'-',0xe8:'.',0xbf:'Á',0xc7:'É',0xc9:'Í',0xcc:'Ó',0xce:'Ú',0xca:'Ñ',0xe0:'’'}).forEach(([k,v])=>car.set(+k,v));
const texto=(d,o,m=30)=>{let s='';for(let i=o;i<o+m&&d[i]!==0x50;i++)s+=car.get(d[i])??'';return s;};
const L = localizar2(d);
console.log(L.listas.map(l=>[l.tipo,l.region,l.o.toString(16),l.n]), 'mapas', L.mapas&&L.mapas.t.toString(16), 'pesca', L.pesca, 'arb', L.arboles&&L.arboles.t.toString(16), L.arboles?.w.map(x=>x.toString(16)), L.mapasArbol.length, L.mapasRoca.length);
const r = leerSalvajes2(d,{texto, especie:n=>'e'+n, propio:s=>s});
console.log(r.avisos, r.zonas.length);
for (const z of r.zonas) console.log(z.id, '|', z.nombre, '|', z.descripcion??'', '|', z.metodos.map(m=>m.clave+'['+m.ranuras.map(x=>x.especie+':'+x.nivel_min+(x.prob!=null?'/'+x.prob:'')).join(' ')+']').join(' '));
