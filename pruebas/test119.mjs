import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs';
import {avisosHack} from '/home/claude/dex-universal/app/src/lib/avisos.js'; import {crearCodigo,leerCodigo} from '/home/claude/dex-universal/app/src/lib/codigoRapido.js';
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);if(!c)mal++};
const dif=(a,b)=>{let n=0;for(let i=0;i<Math.max(a.length,b.length);i++)if(a[i]!==b[i])n++;return n};
for(const [g,f,ks] of [['fr','fr/pkrofu.gba',['evonac']],['vh','vh.gba',['evonac']],['pt','pt/platino_nointro.nds',['vida','miel','feebas']]]){
 const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/'+f)),b=await leer(r0);
 ok(!ks.some(k=>b.reglas.parches_gba?.[k]),g+': la original no lleva nada');
 for(const sel of [...(ks.length>1?ks.map(k=>[k]):[]),ks]){const e=structuredClone(b);e.reglas.parches_gba=Object.fromEntries(sel.map(k=>[k,true]));const w=escribir(r0,b,e),R=new Uint8Array(w.rom);
  ok(!w.noAplicados.length&&w.cambios.length===sel.length,`${g} ${sel}: ${w.cambios} ${w.noAplicados}`);
  const l=await leer(R);ok(JSON.stringify(Object.keys(l.reglas.parches_gba??{}).sort())===JSON.stringify([...sel].sort()),`${g} ${sel}: se relee`);
  if(g!=='pt')ok(dif(r0,R)<=12,`${g}: solo cambian ${dif(r0,R)} bytes`);
  const w2=escribir(R,l,structuredClone(l));ok(!dif(R,new Uint8Array(w2.rom)),`${g} ${sel}: hack sobre hack igual`);
  const q=structuredClone(l);q.reglas.parches_gba=null;const w3=escribir(R,l,q);ok(!dif(R,new Uint8Array(w3.rom))&&w3.noAplicados.length>0,`${g} ${sel}: no se puede quitar y lo dice: ${w3.noAplicados[0]}`);
  if(sel===ks)fs.writeFileSync(`/tmp/t119_${g}.${f.split('.').pop()}`,R)}
 if(g==='fr'){const e=structuredClone(b);ok(!avisosHack(e,b).some(a=>/Pokédex Nacional/.test(a.texto)),'aviso: el original no lo da');e.regalos[0].especie='cyndaquil';const a=avisosHack(e,b).find(a=>/Pokédex Nacional/.test(a.texto));ok(/Cyndaquil/.test(a?.texto),'aviso: '+a?.texto);e.reglas.parches_gba={evonac:true};ok(!avisosHack(e,b).some(a=>/Pokédex Nacional/.test(a.texto)),'aviso: con la mejora, no')}
}
const o={regMov:true,salv:true,evo:true,perfil:'dificil',semilla:123,mejoras:{limite:true,dobles:true}},c0=crearCodigo('frlg',o);console.log(c0);
const o2=structuredClone(o);o2.mejoras.evonac=true;const c1=crearCodigo('frlg',o2);ok(c0!==c1&&leerCodigo(c1).o.mejoras.evonac&&!leerCodigo(c0).o.mejoras.evonac&&leerCodigo(c1).o.mejoras.dobles,'código '+c1);
for(const k of ['vida','miel','feebas']){const x=structuredClone(o);x.mejoras[k]=true;const y=leerCodigo(crearCodigo('pt',x)).o.mejoras;ok(y[k]&&Object.values(y).filter(Boolean).length===3,'código '+k)}
console.log('FALLOS',mal);process.exit(mal?1:0)
