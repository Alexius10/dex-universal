import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs'; const g=process.argv[2], s=g==='ss';
const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${g}.nds`)),b=await leer(r);
const h=(r,b,f)=>{const R=structuredClone(b);f(R);const w=escribir(r,b,R);console.log(g,w.cambios,w.noAplicados);return new Uint8Array(w.rom)};
const a=h(r,b,R=>{R.reglas.parches_gba={tickets:true}}); fs.writeFileSync(`${g}_t.nds`,a);
const l=await leer(a); console.log(l.reglas.parches_gba, l.encuentros.filter(e=>e.tipo==='evento').map(e=>[e.id,e.especie,e.lugar]));
const id=`hgss-fijo-${s?'groudon':'kyogre'}`;
const c=h(a,l,R=>{R.encuentros.find(e=>e.id===id).especie='snorlax'}); fs.writeFileSync(`${g}_c.nds`,c); const l2=await leer(c); console.log(l2.reglas.parches_gba,l2.encuentros.find(e=>e.id===id));
const d=h(r,b,R=>{R.encuentros.find(e=>e.id===id).especie='snorlax';R.reglas.parches_gba={tickets:true}}); console.log('directo = encadenado (juego):', (await leer(d)).encuentros.find(e=>e.id===id).especie);
