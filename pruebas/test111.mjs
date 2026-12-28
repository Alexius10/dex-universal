// v1.59: Platino, mejoras del juego: escribir cada una y todas, releer, segunda vuelta
import fs from 'node:fs'; import {leer,escribir} from './base.mjs';
const L='/home/claude/dex-universal/app/src/lib/'; const {datosRepelente3}=await import(L+'mejoras.js');
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);mal+=!c};
const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')), b=await leer(r0);
ok(!b.reglas.parches_gba,'el original no lleva mejoras');
const K=['texto','mt','obediencia','caramelo','repelente'];
const con=(base,ks)=>({...base,reglas:{...base.reglas,parches_gba:{...(base.reglas.parches_gba??{}),...Object.fromEntries(ks.map(k=>[k,true]))}}});
for(const ks of [...K.map(k=>[k]),K]){ const w=escribir(r0,b,con(b,ks)), l=await leer(new Uint8Array(w.rom));
  ok(!w.noAplicados.length&&w.cambios.length===ks.length,ks+': '+w.cambios+' '+w.noAplicados); ok(JSON.stringify(Object.keys(l.reglas.parches_gba??{}).sort())===JSON.stringify([...ks].sort()),'releído '+JSON.stringify(l.reglas.parches_gba));
  for(const s of ['especies','movimientos','entrenadores','zonas','regalos','encuentros','objetos_mapa','tiendas','maquinas','tutores']) if(JSON.stringify(l[s])!==JSON.stringify(b[s])) ok(false,'cambia '+s);
  if(ks.length>1) fs.writeFileSync('/tmp/t111.nds',new Uint8Array(w.rom)); }
// de una en una, encadenadas, igual que juntas
let r=r0,x=b; for(const k of K){const w=escribir(r,x,con(x,[k]));ok(!w.noAplicados.length,'encadenada '+k+w.noAplicados);r=new Uint8Array(w.rom);x=await leer(r)} ok(Object.keys(x.reglas.parches_gba).length===5,'las cinco tras cinco vueltas');
const q=escribir(r,x,{...x,reglas:{...x.reglas,parches_gba:undefined}}); ok(q.noAplicados.length===5,'quitar lo que ya lleva la base: se avisa ('+q.noAplicados.length+')');
const d=datosRepelente3(b); ok(d.rep==='repel'&&d.sup==='super-repel','repelente '+d.rep+' '+d.sup+' suelo '+d.objetos_mapa.length+' tiendas '+d.tiendas.map(t=>t.nombre));
console.log(b.objetos.find(o=>o.id==='repel'),x.objetos.find(o=>o.id==='repel'));
// la comprobación tras generar: acierta cuando está todo y avisa cuando algo falta o cambia sin pedirlo
{const {verificarRom}=await import(L+'verificarRom.js'); const e=structuredClone(b); const t=e.entrenadores.find(t=>t.equipo?.length>1); t.equipo[0].nivel=77; e.zonas[3].metodos[0].ranuras[0].especie='mew'; e.reglas.parches_gba={mt:true};
 const l=await leer(new Uint8Array(escribir(r0,b,e).rom)); let v=verificarRom(b,e,l); ok(v.total===3&&v.bien===3&&!v.extra.length,'comprobación: 3 de 3 '+JSON.stringify(v));
 v=verificarRom(b,e,b); ok(v.total===3&&v.bien===0&&v.mal.length===3,'ROM sin los cambios: los echa en falta '+JSON.stringify(v.mal));
 const m=structuredClone(l); m.especies[10].stats.hp=1; m.movimientos.splice(5,1); v=verificarRom(b,e,m); ok(v.mal.length===0&&v.extra.length===2,'cambios que nadie pidió '+JSON.stringify(v.extra));}
process.exit(mal?1:0);
