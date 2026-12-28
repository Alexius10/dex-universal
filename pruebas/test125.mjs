// v1.68: objetos sin tener Pokémon (tabla de usos y «Dar») y mejora «Naturaleza, IV y EV a la vista» en Platino
import fs from 'node:fs'; import {execSync} from 'node:child_process'; import {leer,escribir} from '/home/claude/pruebas/base.mjs'; import {crearCodigo,leerCodigo} from '/home/claude/dex-universal/app/src/lib/codigoRapido.js';
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);if(!c)mal++}, dif=(a,b)=>{let n=Math.abs(a.length-b.length);for(let i=0;i<Math.min(a.length,b.length);i++)if(a[i]!==b[i])n++;return n};
const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')),b=await leer(r0); ok(!b.reglas.parches_gba,'la original no lleva nada');
const con=async(R,B,f)=>{const e=structuredClone(B);f(e);const w=escribir(R,B,e),S=new Uint8Array(w.rom);return{w,S,l:await leer(S)}};
const uno=await con(r0,b,e=>{e.reglas.parches_gba={ivev:true}}); ok(!uno.w.noAplicados.length&&uno.w.cambios.length===1,'solo ivev: '+uno.w.cambios); ok(JSON.stringify(uno.l.reglas.parches_gba)==='{"ivev":true}','se relee');
const ig=await con(uno.S,uno.l,()=>{}); ok(!dif(uno.S,ig.S),'hack sobre hack igual');
const mas=await con(uno.S,uno.l,e=>{e.reglas.parches_gba={ivev:true,botiquin:true,recordador:{tipo:'gratis'},caramelo:true,mochila:[{objeto:'potion',n:3}]}}); ok(!mas.w.noAplicados.length&&!mas.w.cambios.some(x=>/IV y EV/.test(x)),'añadir más encima: '+mas.w.cambios); ok(mas.l.reglas.parches_gba.ivev&&mas.l.reglas.parches_gba.botiquin&&mas.l.reglas.parches_gba.recordador,'se relee todo');
const ig2=await con(mas.S,mas.l,()=>{}); ok(!dif(mas.S,ig2.S)&&!ig2.w.cambios.length,'regenerar no cambia nada: '+ig2.w.cambios);
const q=await con(mas.S,mas.l,e=>{e.reglas.parches_gba=null}); ok(q.w.noAplicados.some(x=>/IV y EV/.test(x)),'no se puede quitar y lo dice');
// un hack hecho con la v1.67 (sin el arreglo): al regenerarlo, se arregla
const dir='/tmp/v167'; if(!fs.existsSync(dir)) execSync(`git -C /home/claude/dex-universal worktree add --detach ${dir} b889fa9 && ln -s /home/claude/dex-universal/app/node_modules ${dir}/app/node_modules`);
const V=await import(dir+'/app/src/lib/rom/gen5-escritura.js'), e0=structuredClone(b); e0.reglas.parches_gba={botiquin:true,recordador:{tipo:'gratis'},caramelo:true};
const S0=new Uint8Array(V.escribirGen5(r0.buffer.slice(0),b,e0).rom), l0=await leer(S0), v=await con(S0,l0,()=>{}); ok(v.w.cambios.some(x=>/ya no cuelgan/.test(x)),'hack de la v1.67: '+v.w.cambios); ok(dif(S0,v.S)>0&&!v.w.noAplicados.length,'cambia '+dif(S0,v.S)+' bytes '+v.w.noAplicados);
const v2=await con(v.S,v.l,()=>{}); ok(!dif(v.S,v2.S)&&!v2.w.cambios.length,'y solo una vez');
// solo salvajes: no se toca nada de esto
const sv=await con(r0,b,e=>{e.regalos[0].especie='cyndaquil'}); ok(!sv.w.cambios.some(x=>/cuelgan/.test(x)),'sin mejoras no se menciona: '+sv.w.cambios);
const o={regMov:true,evo:true,perfil:'dificil',semilla:5,mejoras:{ivev:true}},c=crearCodigo('pt',o); ok(leerCodigo(c).o.mejoras.ivev&&Object.values(leerCodigo(c).o.mejoras).filter(Boolean).length===1,'código '+c);
console.log('FALLOS',mal);process.exit(mal?1:0)
