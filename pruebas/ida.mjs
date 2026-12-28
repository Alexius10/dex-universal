// ida y vuelta: cambia de todo, escribe, relee y compara; y comprueba que solo se tocan zonas esperadas
import {rom,leer,escribir} from './base.mjs';
import {otraVersion,ponerExclusivos} from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
import {azarSalvajes,azarEntrenadores,azarEncuentros} from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
import {aplicarDificultad,PERFILES} from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import {resumenJefes} from '/home/claude/dex-universal/app/src/lib/jefes.js';
let mal=0; const ok=(c,t)=>{if(!c){mal++;console.log('FALLO',t)}};
const gen=s=>()=>{s=(s*16807)%2147483647;return s/2147483647};
const S=['especies','movimientos','entrenadores','zonas','objetos_mapa','tiendas','regalos','encuentros','maquinas'];
const comp=(a,b,t)=>{for(const s of S){const A=JSON.stringify(a[s]),B=JSON.stringify(b[s]); if(A!==B){ const i=a[s].findIndex((x,k)=>JSON.stringify(x)!==JSON.stringify(b[s][k])); ok(false,`${t} ${s} ${JSON.stringify(a[s][i]).slice(0,300)} ≠ ${JSON.stringify(b[s][i])?.slice(0,300)}`)}}};
for(const v of ['cristal','oro','plata']){
  const r=rom(v), b=await leer(r);
  // 1 sin cambios
  let w=escribir(r,b,structuredClone(b)); ok(w.rom.every((x,i)=>x===r[i]),v+' sin cambios');
  // 2 de todo al azar + dificultad muy difícil
  const e=structuredClone(b);
  e.zonas=azarSalvajes(e,b.zonas,gen(5)); e.entrenadores=azarEntrenadores(e,b.entrenadores,gen(6),{}); e.encuentros=azarEncuentros(e,b.encuentros,gen(7));
  e.entrenadores=aplicarDificultad(e,e.entrenadores,{...PERFILES.muy_dificil,evolucionar:true,semilla:3});
  const pool=b.especies.filter(x=>x.id!=='unown'); const rnd=gen(9);
  for(const g of e.regalos){g.especie=pool[Math.floor(rnd()*pool.length)].id; g.nivel=7}
  const obs=b.objetos.filter(o=>o.precio>0&&o.bolsillo==='objetos'); for(const o of e.objetos_mapa) if(rnd()<.5) o.objeto=obs[Math.floor(rnd()*obs.length)].id;
  for(const t of e.tiendas) t.objetos=obs.slice(3,3+1+Math.floor(rnd()*13)).map(x=>x.id);
  for(const m of e.especies.slice(0,60)) m.aprendizaje.nivel=[...m.aprendizaje.nivel,[90,'surf']];
  e.reglas.jefes_cristal={ia:true,curas:true};
  w=escribir(r,b,e); console.log(v,w.cambios.length,'no aplicados:',w.noAplicados.slice(0,5),w.cambios.filter(x=>/^Entrenadores|reorg|Jefes|errant/i.test(x)));
  const l=await leer(w.rom); comp(e,l,v+' azar'); ok(JSON.stringify(l.reglas.jefes_cristal)===JSON.stringify({ia:true,curas:true}),'ia');
  // 3 hack sobre hack
  const e2=structuredClone(l); e2.encuentros[0].especie='mew'; e2.regalos[0].especie='mewtwo'; const w2=escribir(w.rom,l,e2); const l2=await leer(w2.rom); comp(e2,l2,v+' hack sobre hack'); ok(!w2.noAplicados.length,w2.noAplicados);
  // 4 exclusivos
  const ov=otraVersion(b.manifiesto);
  if(ov){ const sp=z=>new Set(z.flatMap(x=>x.metodos.flatMap(m=>m.ranuras.map(q=>q.especie))));
    const otro=await leer(rom(v==='oro'?'plata':'oro')), so=sp(otro.zonas), sb=sp(b.zonas);
    for(const m of ['dos','otra']){const x=ponerExclusivos(b.zonas,ov,m); const mz=new Map(x.zonas.map(z=>[z.id,z])); const s=sp(b.zonas.map(z=>mz.get(z.id)??z));
      const falta=[...so].filter(q=>!s.has(q)), pierde=[...sb].filter(q=>!s.has(q)), sobra=[...s].filter(q=>!so.has(q)); console.log(' ',v,m,x.cambiadas,'sinSitio',x.sinSitio,'faltan',falta,'pierde',pierde,'sobran',m==='otra'?sobra:'');
      const y=ponerExclusivos(b.zonas.map(z=>mz.get(z.id)??z),ov,m); console.log('   segunda vez:',y.cambiadas,y.sinSitio);
      const e3=structuredClone(b); e3.zonas=b.zonas.map(z=>mz.get(z.id)??z); const w3=escribir(r,b,e3); comp(e3,await leer(w3.rom),v+m); } }
  console.log(resumenJefes(b,1).map(x=>x.lugar+': '+x.entrenadores.map(t=>t.t.nombre+' '+Math.max(...t.t.equipo.map(m=>m.nivel))+' t'+t.tramo).join(', ')).join('\n').slice(0,v==='oro'?3000:0));
}
console.log('fallos',mal);
