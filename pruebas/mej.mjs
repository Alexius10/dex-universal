// parte 3: todas las mejoras + Físico/Especial en los tres juegos, releer y segunda vuelta
import {rom,leer,escribir} from './base.mjs'; import fs from 'node:fs';
let mal=0; const ok=(c,...t)=>{if(!c){mal++;console.log('FALLO',...t)}};
const TODO={limite:true,caramelo:true,topes:{},repelente:true,correr:true,mt:true,texto:true,obediencia:true,botiquin:true,mo:true};
for(const v of ['cristal','oro','plata']) for(const [n,rec] of [['gratis',{tipo:'gratis'}],['dinero',{tipo:'dinero',cantidad:750}],['objeto',{tipo:'objeto',objeto:null}]]){
 const r=rom(v),b=await leer(r),e=structuredClone(b); if(n==='objeto') rec.objeto=b.objetos.find(x=>x.nombre==='Pepita').id;
 e.reglas.parches_cristal={...TODO,topes:{},recordador:rec}; e.reglas.categoria_dano='por_movimiento'; for(const m of e.movimientos) if(m.id==='shadow-ball') m.categoria='especial'; else if(m.id==='crunch') m.categoria='fisico';
 if(n!=='gratis'){ const mv=b.movimientos.map(m=>m.id); e.especies.forEach((s,i)=>{for(let k=0;k<10;k++) s.aprendizaje.nivel.push([60+k*3,mv[(i*13+k*17)%250]]); s.aprendizaje.nivel.sort((x,y)=>x[0]-y[0])}); }
 const w=escribir(r,b,e); ok(!w.noAplicados.length||v==='cristal'&&n!=='gratis',v,n,w.noAplicados.slice(0,3)); if(n==='gratis') console.log(v,w.cambios.join('\n   '));
 const l=await leer(w.rom); ok(JSON.stringify(l.reglas.parches_cristal)===JSON.stringify({...l.reglas.parches_cristal,...e.reglas.parches_cristal}),v,n,JSON.stringify(l.reglas.parches_cristal),JSON.stringify(e.reglas.parches_cristal)); ok(l.reglas.categoria_dano==='por_movimiento','div');
 ok(l.movimientos.find(m=>m.id==='shadow-ball').categoria==='especial'&&l.movimientos.find(m=>m.id==='crunch').categoria==='fisico','cats');
 fs.writeFileSync(`/tmp/gs/mej_${v}_${n}.gbc`,w.rom);
 const e2=structuredClone(l); e2.entrenadores[0].equipo[0].nivel=50; e2.reglas.parches_cristal.topes={}; const w2=escribir(w.rom,l,e2), l2=await leer(w2.rom); ok(!w2.noAplicados.length,v,n,'2.ª',w2.noAplicados.slice(0,3)); ok(l2.reglas.parches_cristal?.limite&&l2.entrenadores[0].equipo[0].nivel===50,'2.ª vuelta');
}
console.log('fallos',mal);
