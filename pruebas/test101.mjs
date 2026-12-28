// v1.53: Platino: jefes, clases, IA y curas, iniciales y regalos (escritura, relectura, hack sobre hack, iniciales repetidos)
import fs from 'node:fs'; import {leer,escribir,L} from './base.mjs';
const {narc,u16,abrirNDS,textosGen4}=await import(L+'rom/nds.js'), {resumenJefes}=await import(L+'jefes.js');
let f=0; const ok=(c,t)=>{console.log(c?'ok ':'FALLO',t); if(!c) f++;};
const R0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')); const b=await leer(R0), c=x=>structuredClone(x);
const ent=(p,i)=>p.entrenadores.find(t=>t.indice===i), reg=(p,i)=>p.regalos.find(x=>x.id===i);
ok(b.regalos.length===14,'14 iniciales y regalos'); ok(ent(b,246).clase==='Líder'&&ent(b,246).jefe.tramo===0,'Roco es jefe'); ok(ent(b,850).jefe.rival&&!ent(b,923).jefe&&ent(b,923).aliado,'rival y aliados');
ok(b.entrenadores.filter(t=>t.sin_uso).length===186,'186 registros sin usar');
for(const v of[1,2,3]) ok(resumenJefes(b,v).length===29,'29 paradas en el resumen, variante '+v);
{ const r=escribir(R0,b,c(b)); ok(Buffer.compare(Buffer.from(r.rom),Buffer.from(R0))===0&&!r.cambios.length,'sin cambios = ROM idéntica'); }
const pide=async(r0,p0,m,t)=>{const e=c(p0); m(e); const r=escribir(r0,p0,e); ok(!r.noAplicados.length,t+': todo aplicado '+r.noAplicados.join('; ')); const p=await leer(r.rom); ok(JSON.stringify(p.regalos)===JSON.stringify(e.regalos),t+': iniciales y regalos releídos igual');
  ok(JSON.stringify(p.entrenadores)===JSON.stringify(e.entrenadores),t+': entrenadores igual'); return {r:r.rom,p};};
const pon=(e,id,o)=>Object.assign(reg(e,id),o);
const A=await pide(R0,b,e=>{pon(e,'pt-inicial-1',{especie:'gible',nivel:7});pon(e,'pt-inicial-2',{especie:'eevee',nivel:7});pon(e,'pt-inicial-3',{especie:'riolu',nivel:7});pon(e,'pt-regalo-eevee',{especie:'dratini',nivel:33,objeto:'leftovers'});pon(e,'pt-regalo-porygon',{especie:'charizard'});pon(e,'pt-huevo-togepi',{especie:'larvitar'});pon(e,'pt-huevo-riolu',{especie:'bagon'});for(const x of e.regalos) if(/fosil/.test(x.id)) x.nivel=30;pon(e,'pt-fosil-omanyte',{especie:'mewtwo'});
  const t=ent(e,246);t.ia=15;t.curas=['full-restore','super-potion','potion'];},'A');
fs.writeFileSync('/tmp/pt101a.nds',A.r);
const B=await pide(A.r,A.p,e=>{pon(e,'pt-inicial-1',{especie:'togepi'});pon(e,'pt-inicial-3',{especie:'togepi'});pon(e,'pt-regalo-eevee',{especie:'eevee',nivel:20,objeto:null});},'B (sobre A, repetidos)');
const C=await pide(B.r,B.p,e=>{for(const x of e.regalos) Object.assign(x,c(reg(b,x.id)));Object.assign(ent(e,246),{ia:7,curas:['potion','potion']});},'C (vuelta a los originales sobre repetidos)');
{ // guiones y textos de C = los de la ROM original
  const N=async(r,x)=>narc(await (await abrirNDS(async(o,l)=>r.subarray(o,o+l))).archivo(x)); const g0=await N(R0,'fielddata/script/scr_seq.narc'),g1=await N(C.r,'fielddata/script/scr_seq.narc'); ok(g0.every((d,i)=>Buffer.compare(Buffer.from(d),Buffer.from(g1[i]))===0),'C: guiones idénticos a los originales');
  const t0=await N(R0,'msgdata/pl_msg.narc'),t1=await N(C.r,'msgdata/pl_msg.narc'); const dif=t0.map((d,i)=>[i,JSON.stringify(textosGen4(d))!==JSON.stringify(textosGen4(t1[i]))]).filter(x=>x[1]).map(x=>x[0]); const liso=x=>textosGen4(x).join('|').replace(/\s+/g,' '); ok(dif.every(i=>liso(t0[i])===liso(t1[i])),'C: textos iguales salvo los saltos de línea '+dif);
  const tA=await N(A.r,'msgdata/pl_msg.narc'); console.log(textosGen4(tA[360]).slice(1,4),textosGen4(tA[126]).slice(1,5),textosGen4(tA[159])[4]);
  const gA=await N(A.r,'fielddata/script/scr_seq.narc'); ok(gA.filter((d,i)=>Buffer.compare(Buffer.from(d),Buffer.from(g0[i]))).length===16+5,'A: solo cambian 21 guiones: '+gA.filter((d,i)=>Buffer.compare(Buffer.from(d),Buffer.from(g0[i]))).length);
}
{ const e=c(b); reg(e,'pt-inicial-1').nivel=9; const r=escribir(R0,b,e); const p=await leer(r.rom); ok(p.regalos.filter(x=>x.inicial).every(x=>x.nivel===9),'nivel de un solo inicial: vale para los tres'); }
{ const e=c(b); reg(e,'pt-regalo-eevee').nivel=0; const r=escribir(R0,b,e); ok(r.noAplicados.length===1,'nivel 0 rechazado'); }
{ // iniciales de número bajo: hay más comparaciones iguales en los guiones
  let r=R0,p=b; for(const tr of [['bulbasaur','charizard','ivysaur'],['venusaur','charmander','bulbasaur'],['pikachu','pikachu','mew']]){ const q=await pide(r,p,e=>tr.forEach((x,i)=>pon(e,'pt-inicial-'+(i+1),{especie:x})),tr.join('/')); r=q.r;p=q.p; } }
console.log('FALLOS',f); process.exit(f?1:0);
