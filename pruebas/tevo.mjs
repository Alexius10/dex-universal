import {rom,leer,escribir} from './base.mjs'; import fs from 'node:fs'; import {localizarEvo2} from '/home/claude/dex-universal/app/src/lib/rom/evoluciones2.js'; import {abrirGB} from '/home/claude/dex-universal/app/src/lib/rom/gb.js';
for(const v of ['oro','plata']){const r=rom(v),b=await leer(r); const L=localizarEvo2(r,abrirGB(r).o.evos); console.log(v,L.codigo.toString(16),L.sitios.length,L.sitios.map(x=>x.toString(16)).join(' '));
 const e=structuredClone(b); const mv=b.movimientos.map(m=>m.id);
 e.especies.forEach((s,i)=>{for(let k=0;k<12;k++) s.aprendizaje.nivel.push([60+k*3,mv[(i*13+k*17)%250]])});
 const cy=e.especies.find(s=>s.id==='dratini'); cy.aprendizaje.nivel=[[1,'wrap'],[30,'surf'],[31,'ice-beam'],[32,'hyper-beam'],[33,'fly']]; cy.evoluciones=[{a:'lapras',metodo:'subir_nivel',condiciones:{nivel_minimo:31}}];
 const w=escribir(r,b,e); console.log(w.noAplicados.slice(0,2),w.cambios.filter(x=>/^Mov/.test(x))); const l=await leer(w.rom); const igual=(x,y)=>x.especies.filter((s,i)=>JSON.stringify([s.aprendizaje,s.evoluciones])!==JSON.stringify([y.especies[i].aprendizaje,y.especies[i].evoluciones])).length; console.log('distintas',igual(e,l),'movs',JSON.stringify(e.movimientos)===JSON.stringify(l.movimientos));
 fs.writeFileSync(`/tmp/gs/evo_${v}.gbc`,w.rom);
 // otra vuelta sobre el resultado
 const e2=structuredClone(l); e2.especies.forEach((s,i)=>{for(let k=0;k<4;k++) s.aprendizaje.nivel.push([97,mv[(i*3+k*7)%250]])}); const w2=escribir(w.rom,l,e2), l2=await leer(w2.rom); console.log('2.ª vuelta',w2.noAplicados.slice(0,1),'distintas',igual(e2,l2));
 // exceso
 const e3=structuredClone(l); e3.especies.forEach((s,i)=>{for(let k=0;k<30;k++) s.aprendizaje.nivel.push([97,mv[(i*3+k*7)%250]])}); const w3=escribir(w.rom,l,e3), l3=await leer(w3.rom); console.log('exceso',w3.noAplicados.length,w3.noAplicados[0],'intacta',igual(l,l3));
}
