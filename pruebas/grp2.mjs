import fs from 'fs';
import { localizarObjetos3 } from '/home/claude/dex-universal/app/src/lib/rom/objetos3.js';
const d=new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba'));
const u32=(o)=>(d[o]|d[o+1]<<8|d[o+2]<<16|d[o+3]<<24)>>>0, PTR=0x08000000, esP=v=>v>=PTR&&v<PTR+d.length;
const MG=0x34de70; const L=localizarObjetos3(d);
const objetivo = [...L.tiendas.filter(t=>/PLATEADA|VERDE/.test(t.lugar)), ...L.suelo.filter(x=>/PLATEADA|RUTA 2$|BOSQUE VERDE/.test(x.lugar))];
for(let g=0;g<43;g++){ const gt=u32(MG+4*g); if(!esP(gt)) break; for(let n=0;n<120;n++){ const h=u32(gt-PTR+4*n); if(!esP(h)) break; const H=h-PTR; const ev=u32(H+4); if(!esP(ev)) continue; const e=ev-PTR; const nO=d[e], po=u32(e+4), nB=d[e+3], pb=u32(e+16);
  for(let i=0;i<nO&&esP(po);i++){ const s=u32(po-PTR+i*24+16)-PTR; const x=d[po-PTR+i*24+4]|d[po-PTR+i*24+5]<<8, y=d[po-PTR+i*24+6]|d[po-PTR+i*24+7]<<8;
    for(const t of objetivo){ if(t.refs ? t.refs.some(r=>r>=s&&r<s+256) : t.off===s+3) console.log(t.lugar, t.refs?'tienda':'objeto', 'mapa', g, n, 'npc en', x, y); } }
  for(let i=0;i<nB&&esP(pb);i++){ const q=pb-PTR+i*12; for(const t of objetivo) if(!t.refs && t.off===q+8) console.log(t.lugar,'oculto','mapa',g,n,'en',d[q]|d[q+1]<<8,d[q+2]|d[q+3]<<8); }
}}
