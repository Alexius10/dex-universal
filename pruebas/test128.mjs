// v1.69: Diamante y Perla, 4.ª parte: mejoras (una a una y juntas), límite de nivel, Hack rápido y Torre Batalla
import fs from 'node:fs'; import {leer,escribir} from './base.mjs'; const L='/home/claude/dex-universal/app/src/lib/'; const {crearCodigo,leerCodigo,claveJuego}=await import(L+'codigoRapido.js'),{MEJORAS_PT}=await import(L+'mejoras.js'),{HITOS_DP,calcularHitos}=await import(L+'nivelmax.js'),{ORDEN_DP}=await import(L+'jefes.js'),{verificarRom}=await import(L+'verificarRom.js').catch(()=>({}));
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);if(!c)mal++}, dif=(a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b)), J=JSON.stringify;
for(const g of ['diamante','perla']){
 const r0=new Uint8Array(fs.readFileSync(`/home/claude/roms/dp/${g}.nds`)),b=await leer(r0); ok(!b.reglas.parches_gba,g+': la original no lleva nada'); ok(claveJuego(b.manifiesto)===g,'clave '+claveJuego(b.manifiesto));
 const con=async(R,B,f)=>{const e=structuredClone(B);f(e);const w=escribir(R,B,e),S=new Uint8Array(w.rom);return{w,S,l:await leer(S),e}};
 for(const k of MEJORAS_PT){const v=k==='recordador'?{tipo:'dinero',cantidad:500}:true,x=await con(r0,b,e=>{e.reglas.parches_gba={[k]:v,...(k==='limite'?{topes:{}}:{})}}); ok(!x.w.noAplicados.length&&J(x.l.reglas.parches_gba?.[k])===J(v)&&Object.keys(x.l.reglas.parches_gba).filter(y=>y!=='topes').length===1,`${k}: ${x.w.cambios} ${x.w.noAplicados}`);}
 const todo=Object.fromEntries(MEJORAS_PT.map(k=>[k,true])); todo.recordador={tipo:'objeto',objeto:'heart-scale'}; todo.topes={}; todo.mochila=[{objeto:'potion',n:3},{objeto:'tm26',n:1}];
 const t=await con(r0,b,e=>{e.reglas.parches_gba=todo}); ok(!t.w.noAplicados.length,'todas: '+t.w.cambios.length+' '+t.w.noAplicados); const ig=await con(t.S,t.l,()=>{}); ok(!dif(t.S,ig.S)&&!ig.w.cambios.length,'hack sobre hack igual '+ig.w.cambios);
 const q=await con(t.S,t.l,e=>{e.reglas.parches_gba=null}); ok(q.w.noAplicados.length>=MEJORAS_PT.length-1,'no se quitan y lo dice: '+q.w.noAplicados.length);
 const tp=await con(t.S,t.l,e=>{e.reglas.parches_gba={...e.reglas.parches_gba,topes:{med1:20}}}); ok(tp.l.reglas.parches_gba.topes?.med1===20&&!tp.w.noAplicados.length,'cambiar un tope: '+J(tp.l.reglas.parches_gba.topes));
 const h=calcularHitos(b,{},'dp'); ok(h.hitos.length===26&&h.hitos.every(x=>x.nivelEquipo>0&&!x.baja),'hitos: '+h.hitos.map(x=>`${x.id} ${x.quien} ${x.tope}`).join(', '));
 const enOrden=new Set(HITOS_DP.flatMap(x=>x.ents)),jefes=ORDEN_DP.slice(0,-2).flatMap(o=>o.ids(1)); ok(jefes.every(x=>enOrden.has(x)),'todos los jefes de la historia tienen hito: '+jefes.filter(x=>!enOrden.has(x)));
 const o={regMov:true,evo:true,perfil:'dificil',semilla:5,mejoras:{ivev:true,limite:true}},c=crearCodigo(g,o); ok(leerCodigo(c).juego===g&&leerCodigo(c).o.mejoras.ivev,'código '+c);
 ok(b.frente.length===956&&b.frente.filter(x=>x.tipo==='as').length===6,'Torre: 950 y los 6 de Jericor'); const f=await con(r0,b,e=>{e.frente.find(x=>x.id==='bf-1').especie='mew';e.frente.find(x=>x.id==='as-0-1-0').especie='dialga'}); ok(J(f.l.frente)===J(f.e.frente)&&!f.w.noAplicados.length,'Torre: '+f.w.cambios);
 const vuelta=await con(f.S,f.l,e=>{e.frente=structuredClone(b.frente)}); ok(J(vuelta.l.frente)===J(b.frente),'Torre: volver al original');
}
console.log('FALLOS',mal);process.exit(mal?1:0)
