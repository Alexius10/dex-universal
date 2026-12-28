// v1.77: HeartGold y SoulSilver, primeras mejoras del juego: una a una, todas, hack sobre hack, y el código que queda en la ROM
import fs from 'node:fs'; import {leer,escribir} from './base.mjs'; const L='/home/claude/dex-universal/app/src/lib/';
const {MEJORAS_HG}=await import(L+'mejoras.js'),{HECHAS_HG}=await import(L+'rom/parches4.js'),{verificarRom}=await import(L+'verificarRom.js'),{calcularHitos}=await import(L+'nivelmax.js');
const {codigoNDS,aOffset9}=await import(L+'rom/codigo-nds.js'),{romEditable}=await import(L+'rom/nds-escritura.js'),{sitio}=await import(L+'rom/parches4.js'),u4=(a,o)=>(a[o]|a[o+1]<<8|a[o+2]<<16|a[o+3]<<24)>>>0;
const sinPokemon=(rom,n)=>{const a=codigoNDS(romEditable(rom.slice())).arm9(),t=aOffset9(a,u4(a,sitio(a,'usos')));return u4(a,t+(n+1)*12+8)===u4(a,t+20)&&u4(a,t+20)>0};
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);mal+=!c}, J=x=>JSON.stringify(Object.keys(x??{}).sort().map(k=>[k,x[k]]));
ok(MEJORAS_HG.every(k=>HECHAS_HG.includes(k))&&HECHAS_HG.every(k=>k==='mochila'||MEJORAS_HG.includes(k)),'la lista de la pantalla es la del código');
const SOLO=process.argv[2];
for(const g of ['hgss','ss'].filter(x=>!SOLO||x===SOLO)){ const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${g}.nds`)),b=await leer(r); ok(!b.reglas.parches_gba,g+': el original no lleva ninguna');
  const prueba=async(rom,base,pg,t)=>{pg=structuredClone(pg);if(pg.recordador===true)pg.recordador={tipo:'gratis'};const R=structuredClone(base);R.reglas={...R.reglas,parches_gba:pg};const w=escribir(rom,base,R),n=new Uint8Array(w.rom),l=await leer(n),v=verificarRom(base,R,l);ok(!w.noAplicados.length&&J(l.reglas.parches_gba)===J(pg)&&!v.mal.length&&!v.extra.length,`${g} ${t} ${w.noAplicados} ${J(l.reglas.parches_gba)===J(pg)?'':J(l.reglas.parches_gba)} ${v.mal.concat(v.extra).slice(0,2)}`);return[n,l]};
  for(const k of MEJORAS_HG)await prueba(r,b,{[k]:true,...(k==='limite'?{topes:{}}:{})},k);
  const bol=k=>b.objetos.filter(o=>o.bolsillo===k&&!/^hm/.test(o.id)&&o.id!=='rare-candy'); const cl=[...new Set(b.objetos.map(o=>o.bolsillo).filter(x=>x&&x!=='clave'))]; ok(cl.length>=5,g+' bolsillos '+cl);
  const M=cl.flatMap(k=>bol(k).slice(-2).map((o,i)=>({objeto:o.id,n:1+i*4}))); const [r1,l1]=await prueba(r,b,{mochila:M},'mochila con todos los bolsillos');
  const todo={...Object.fromEntries(MEJORAS_HG.map(k=>[k,true])),topes:{},mochila:M}; const [r2,l2]=await prueba(r,b,todo,'todas a la vez');
  await prueba(r2,l2,{...todo,mochila:M.slice(0,3)},'cambiar la mochila sobre el hack'); const [r3,l3]=await prueba(r1,l1,todo,'añadir las demás sobre un hack con mochila');
  { const w=escribir(r3,l3,structuredClone(l3)); ok(!w.cambios.length&&!w.noAplicados.length,g+' reabrir y generar no toca nada '+w.cambios); }
  { const T={...Object.fromEntries(calcularHitos(b,{},'hgss').hitos.map((h,i)=>[h.id,Math.min(100,h.tope+i%3)]))}; await prueba(r,b,{limite:true,topes:T,final:95},'topes a mano'); await prueba(r3,l3,{...todo,topes:T,final:95},'cambiar los topes sobre un hack'); }
  { const H=calcularHitos(b,{},'hgss'),n=H.hitos.map(h=>h.tope); ok(H.hitos.length===29&&n.every((x,i)=>!i||x>=n[i-1])&&n[0]===13&&n[28]===60&&H.final.tope===88&&H.hitos.every(h=>h.quien),g+' 29 combates, de 13 a 60, y Rojo a 88'); }
  { const R=structuredClone(l3); R.reglas.parches_gba={mochila:M}; const w=escribir(r3,l3,R); ok(MEJORAS_HG.every(k=>w.noAplicados.some(t=>/no se puede quitar/.test(t)))&&w.noAplicados.length===MEJORAS_HG.length,g+' lo que ya lleva la ROM no se quita, y avisa'); }
  { const R=structuredClone(b); R.reglas.parches_gba={mochila:Array.from({length:30},(_,k)=>({objeto:bol('objetos')[k].id,n:1}))}; const w=escribir(r,b,R); ok(!w.noAplicados.length,g+' 30 objetos '+w.noAplicados); }
  // v1.79: coste del Recordador y añadirlo a un hack que ya llevaba otras mejoras (sin Pokémon no se puede usar)
  await prueba(r,b,{recordador:{tipo:'dinero',cantidad:1500}},'Recordador con dinero'); { const [ro,lo]=await prueba(r,b,{recordador:{tipo:'objeto',objeto:'heart-scale'}},'Recordador con un objeto'); await prueba(ro,lo,{recordador:{tipo:'dinero',cantidad:300},botiquin:true},'cambiar el coste y añadir el Botiquín'); }
  { const [r4,l4]=await prueba(r,b,{mt:true},'solo MT'),[r5]=await prueba(r4,l4,{mt:true,recordador:{tipo:'gratis'}},'Recordador después'); ok(sinPokemon(r5,30),g+' el Recordador añadido después comprueba si hay Pokémon'); }
}
for(const [f,n] of SOLO&&SOLO!=='sinnoh'?[]:[['pt/platino_nointro.nds',25],['dp/diamante.nds',23]]){ const r=new Uint8Array(fs.readFileSync('/home/claude/roms/'+f)),b=await leer(r),h=(ro,ba,pg)=>{const R=structuredClone(ba);R.reglas.parches_gba=pg;return new Uint8Array(escribir(ro,ba,R).rom)}; const a=h(r,b,{mt:true}),c=h(a,await leer(a),{mt:true,recordador:{tipo:'gratis'}}); ok(sinPokemon(c,n),f+' el Recordador añadido después comprueba si hay Pokémon'); }
console.log('fallos',mal); process.exitCode=mal?1:0;
