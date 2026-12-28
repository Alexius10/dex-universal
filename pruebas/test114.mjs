// v1.61: Platino: Botiquín, Recordador, MO sin enseñarlas y mochila al empezar
import fs from 'node:fs'; import {leer,escribir} from './base.mjs';
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);mal+=!c};
const {verificarRom}=await import('/home/claude/dex-universal/app/src/lib/verificarRom.js');
const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')), b=await leer(r0);
ok(!b.objetos.some(o=>/^\(\?\)$/.test(o.nombre)),'objetos sin usar fuera de la lista: '+b.objetos.filter(o=>/\?/.test(o.nombre)).length);
const orden=v=>v&&typeof v==='object'?JSON.stringify(Object.entries(v).sort(([a],[c])=>a<c?-1:1)):JSON.stringify(v);
const con=(base,p)=>({...base,reglas:{...base.reglas,parches_gba:p}});
const M=[{objeto:'master-ball',n:3},{objeto:'tm32',n:1},{objeto:'potion',n:12},{objeto:'oran-berry',n:5},{objeto:'moon-stone',n:2}];
const casos={lim:{limite:true,topes:{}},lim2:{limite:true,topes:{'rival-r203':12},final:80,caramelo:true},tic:{tickets:true},dob:{dobles:true},bot:{botiquin:true},rec:{recordador:{tipo:'gratis'}},dinero:{recordador:{tipo:'dinero',cantidad:70000}},obj:{botiquin:true,recordador:{tipo:'objeto',objeto:'heart-scale'}},mo:{mo:true},moch:{mochila:M},todo:{texto:true,mt:true,obediencia:true,caramelo:true,repelente:true,botiquin:true,recordador:{tipo:'dinero',cantidad:500},mo:true,dobles:true,tickets:true,limite:true,topes:{},mochila:M}};
let T;
for(const [n,p] of Object.entries(casos)){const h=con(b,p),w=escribir(r0,b,h),rom=new Uint8Array(w.rom),l=await leer(rom),v=verificarRom(b,h,l);
 ok(!w.noAplicados.length,n+': '+w.cambios.join(', ')+' '+w.noAplicados); if(p.final){ok(l.reglas.parches_gba.topes['rival-r203']===12&&l.reglas.parches_gba.topes.med1===14&&l.reglas.parches_gba.final===80,'topes a mano')}else ok(orden(l.reglas.parches_gba)===orden(p),'releído '+JSON.stringify(l.reglas.parches_gba)); ok(!v.mal.length&&!v.extra.length,'comprobación '+JSON.stringify(v)); if(n==='todo')T=[rom,l]; if(n==='bot')fs.writeFileSync('/tmp/t114b.nds',rom)}
fs.writeFileSync('/tmp/t114.nds',T[0]);
// sobre la ROM que ya las lleva: nada, cambio de coste y de mochila
{const [r,l]=T; let w=escribir(r,l,l); ok(!w.cambios.length&&!w.noAplicados.length&&Buffer.compare(Buffer.from(w.rom),Buffer.from(r))===0,'sin cambios: idéntica '+w.cambios+w.noAplicados);
 const p={...l.reglas.parches_gba,recordador:{tipo:'objeto',objeto:'pearl'},mochila:[{objeto:'great-ball',n:7}]}; w=escribir(r,l,con(l,p)); const x=await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length&&orden(x.reglas.parches_gba)===orden(p),'nuevo coste y mochila: '+w.cambios+' '+w.noAplicados+JSON.stringify(x.reglas.parches_gba));
 const q={...l.reglas.parches_gba}; delete q.mochila; w=escribir(r,l,con(l,q)); const y=await leer(new Uint8Array(w.rom)); ok(!y.reglas.parches_gba.mochila&&!w.noAplicados.length,'mochila vacía '+w.noAplicados);}
// de una en una
{let r=r0,x=b; for(const k of ['mo','caramelo','botiquin','mochila','repelente','recordador','limite','texto','tickets']){const w=escribir(r,x,con(x,{...(x.reglas.parches_gba??{}),[k]:casos.todo[k]}));ok(!w.noAplicados.length,'encadenada '+k+' '+w.cambios+' '+w.noAplicados);r=new Uint8Array(w.rom);x=await leer(r)} ok(Object.keys(x.reglas.parches_gba).length===10,'las nueve y topes '+Object.keys(x.reglas.parches_gba));}
// subir a un jefe en un hack que ya lleva el límite: el tope se actualiza solo
{const [r,l]=T, e=structuredClone(l); e.entrenadores.find(t=>t.id==='entrenador-246').equipo.at(-1).nivel=16; const w=escribir(r,l,e), x=await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length&&w.cambios.some(c=>/Límite/.test(c))&&JSON.stringify(x.reglas.parches_gba.topes)==='{}','tope automático al cambiar a Roco: '+w.cambios+w.noAplicados+JSON.stringify(x.reglas.parches_gba.topes));}
// Jardín Trofeo: con menos de tres especies el juego repetiría el sorteo sin fin
{const {romEditable}=await import('/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js'),{codigoNDS}=await import('/home/claude/dex-universal/app/src/lib/rom/codigo-nds.js');
const bucle=r=>{const {d}=codigoNDS(romEditable(r)).overlay(6);return [d[0x94c9],d[0x94cd]].join()};
ok(bucle(r0)==='208,208','original con el bucle');
for(const [l,q] of [[['chansey'],'70,70'],[['chansey','eevee'],'70,70'],[['chansey','eevee','ditto'],'208,208']]){const e=structuredClone(b);e.zonas.flatMap(z=>z.metodos).find(m=>m.clave==='trofeo').ranuras.forEach((r,i)=>{r.especie=l[i%l.length]});const w=escribir(r0,b,e),r=new Uint8Array(w.rom);ok(!w.noAplicados.length&&bucle(r)===q,'Jardín Trofeo con '+l.length+' especies: '+bucle(r)+w.noAplicados);
const x=await leer(r),e2=structuredClone(x);e2.zonas.flatMap(z=>z.metodos).find(m=>m.clave==='trofeo').ranuras.forEach(r=>{r.especie='mew'});const w2=escribir(r,x,e2);ok(!w2.noAplicados.length&&bucle(new Uint8Array(w2.rom))==='70,70','encima: '+w2.noAplicados);}}
process.exit(mal?1:0);
