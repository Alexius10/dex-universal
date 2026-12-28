// v1.75: HeartGold, 2.ª parte: iniciales, regalos, fósiles, casinos, objetos, tiendas, MT y tutores. Ida, todo cambiado, vuelta al original
import fs from 'node:fs'; import {leer,escribir,L} from './base.mjs'; const A=await import(L+'aleatorio.js');
let mal=0; const ok=(c,t)=>{console.log(c?'OK':'FALLO',t); if(!c)mal++}; const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/ds/hgss.nds')), ig=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const p=await leer(r0); ok(p.regalos.length===30,'regalos '+p.regalos.length); ok(p.objetos_mapa.length===485,'suelo '+p.objetos_mapa.length); ok(p.tiendas.length===36,'tiendas '+p.tiendas.length); ok(p.tutores.length===52,'tutores'); ok(p.objetos.every(o=>o.precio!=null||o.id==='explorer-kit'),'precios');
ok(Buffer.compare(Buffer.from(escribir(r0,p,structuredClone(p)).rom),Buffer.from(r0))===0,'sin cambios, idéntica');
const S=['regalos','objetos_mapa','tiendas','tutores','maquinas'], dif=(q,e)=>S.flatMap(s=>e[s].filter((x,i)=>!ig(x,q[s][i])).map(x=>`${s}: ${JSON.stringify(x).slice(0,140)} ≠ ${JSON.stringify(q[s].find(y=>y.id===x.id)).slice(0,140)}`));
const apr=(q,k)=>q.especies.map(e=>[e.id,[...(e.aprendizaje?.[k]??[])].sort()]);
// uno a uno: cada regalo cambia solo él
for(const id of ['hgss-inicial-1','hgss-inicial-3','hgss-huevo-togepi','hgss-huevo-wooper','hgss-regalo-dratini','hgss-kanto-fuego','hgss-hoenn-agua','hgss-casino-ekans','hgss-casino-dratini','hgss-casino-porygon','hgss-fosil-kabuto']) for(const nueva of ['mew','rotom']){ const e=structuredClone(p); e.regalos.find(x=>x.id===id).especie=nueva; const w=escribir(r0,p,e),q=await leer(new Uint8Array(w.rom)); const d=dif(q,e); if(w.noAplicados.length||d.length) ok(false,id+' '+w.noAplicados+d.slice(0,2)); }
ok(true,'regalos uno a uno');
{ // casos límite
  const e=structuredClone(p); e.regalos.find(x=>x.id==='hgss-casino-dratini').especie='sandshrew'; const w=escribir(r0,p,e),q=await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length&&!dif(q,e).length,'Sandshrew en el sitio de Dratini (HeartGold)');
  const f=structuredClone(p); f.regalos.find(x=>x.id==='hgss-casino-dratini').especie='abra'; ok(/dos iguales/.test(escribir(r0,p,f).noAplicados[0]??''),'dos premios iguales se rechazan'); }
const quien=p.especies.filter(e=>!e.forma_de).map(e=>e.id), ob=p.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^hm/.test(o.id)).map(o=>o.id), mv=p.movimientos.map(m=>m.id);
for(const s of [7,8]){ const e=structuredClone(p), rnd=A.generador(s), de=l=>l[Math.floor(rnd()*l.length)], mez=l=>[...l].map(x=>[rnd(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const Q=mez(quien), niv={}; e.regalos.forEach((x,i)=>{x.especie=Q[i]; if(!x.sin_nivel){ x.nivel=x.nivel_comun?(niv[x.nivel_comun]??=1+Math.floor(rnd()*100)):1+Math.floor(rnd()*100)} if(!x.huevo&&!x.sin_objeto)x.objeto=rnd()<.5?de(ob):null});
  for(const x of e.objetos_mapa) x.objeto=de(ob);
  for(const t of e.tiendas){ const max=t.max??12, n=1+Math.floor(rnd()*(/comun/.test(t.id)?10:max)); t.objetos=[...new Set(mez(ob).slice(0,n))]; const mt=x=>/^tm/.test(x); t.objetos=[...t.objetos.filter(x=>!mt(x)),...t.objetos.filter(mt)]; }
  const M=mez(mv.filter(m=>!['headbutt'].includes(m)&&!p.maquinas.some(x=>/^hm/.test(x.id)&&x.movimiento===m))); let k=0; const de1=new Map();
  for(const m of e.maquinas) if(/^tm/.test(m.id)){ de1.set('m'+m.movimiento,M[k]); m.movimiento=M[k++]; } for(const t of e.tutores) if(!t.fijo){ de1.set('t'+t.movimiento,M[k]); t.movimiento=M[k++]; t.coste.pb=1+Math.floor(rnd()*99); }
  for(const x of e.especies){ x.aprendizaje.maquinas=x.aprendizaje.maquinas.map(m=>de1.get('m'+m)??m); x.aprendizaje.tutor=x.aprendizaje.tutor.map(m=>de1.get('t'+m)??m); }
  const w=escribir(r0,p,e); ok(!w.noAplicados.length,'todo escrito '+w.noAplicados.slice(0,3)); const q=await leer(new Uint8Array(w.rom)); const d=dif(q,e); ok(!d.length,'todo releído '+d.slice(0,3).join('\n'));
  ok(ig(apr(q,'maquinas'),apr(e,'maquinas'))&&ig(apr(q,'tutor'),apr(e,'tutor')),'compatibilidad de MT y tutores');
  const v=structuredClone(q); for(const x of S) v[x]=structuredClone(p[x]); for(const x of v.especies) x.aprendizaje=structuredClone(p.especies.find(y=>y.id===x.id).aprendizaje);
  const w2=escribir(new Uint8Array(w.rom),q,v), q2=await leer(new Uint8Array(w2.rom)); ok(!w2.noAplicados.length&&!dif(q2,p).length,'de vuelta al original '+w2.noAplicados.slice(0,3)+dif(q2,p).slice(0,3)); ok(ig(q2.zonas,p.zonas)&&ig(q2.entrenadores,p.entrenadores)&&ig(apr(q2,'tutor'),apr(p,'tutor')),'lo demás, igual'); }
ok(p.especies.filter(e=>e.forma_de).every(e=>e.aprendizaje.tutor.length||e.forma_de==='deoxys'),'tutores en las formas'); console.log('FALLOS',mal); process.exit(mal?1:0);
