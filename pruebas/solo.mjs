// Fragua no cambia nada por su cuenta: por el mismo camino que la app (capas + resolver + escribir), en cada juego
import fs from 'node:fs'; import {leer,L} from './base.mjs'; const {capaDe,resolver}=await import(L+'datos.js'),{escribirGen5}=await import(L+'rom/gen5-escritura.js');
const D='/home/claude/roms/'; const R={am:D+'am/'+fs.readdirSync(D+'am')[0],cristal:D+'cr/Pokemon - Edicion Cristal (Spain).gbc',oro:D+'gs/oro.gbc',plata:D+'gs/plata.gbc',frlg:D+'fr/pkrofu.gba',vh:D+'vh.gba',e:D+'em/ind-pes.gba',rubi:D+'rs/rubi.gba',zafiro:D+'rs/zafiro.gba',pt:D+'pt/platino_nointro.nds',dia:D+'dp/diamante.nds',per:D+'dp/perla.nds',hgss:'/home/claude/roms/ds/hgss.nds',bw:'/home/claude/roms/ds/bw.nds',b2w2:'/home/claude/roms/ds/b2w2.nds'};
let f=0; const ok=(c,...t)=>{if(!c){f++;console.log('FALLO',...t);}else if(process.env.V)console.log('ok ',...t);}; const SEC=['tipos','especies','movimientos','habilidades','naturalezas','objetos','maquinas','tutores','entrenadores','zonas','objetos_mapa','tiendas','regalos','encuentros','frente'];
for(const g of (process.argv[2]??Object.keys(R).join()).split(',')){ if(!fs.existsSync(R[g])){console.log('sin ROM',g);continue}
  const r0=new Uint8Array(fs.readFileSync(R[g])),b=await leer(r0),J=x=>JSON.stringify(x);
  const paso=async h=>{const hijo={manifiesto:{id:'h',extiende:b.manifiesto.id,nombre:'h'},...h};return resolver(await capaDe(b,hijo,[]),hijo);};
  const dif=p=>SEC.filter(s=>J(p[s]??[])!==J(b[s]??[])).map(s=>s+':'+(p[s]??[]).filter((x,i)=>J(x)!==J((b[s]??[]).find(y=>y.id===x.id))).length);
  const esc=p=>escribirGen5(r0.slice().buffer,b,p);
  { const p=await paso({}); ok(!dif(p).length,g,'hack vacío cambia',dif(p)); const r=esc(p); ok(!r.cambios.length&&!r.noAplicados.length&&Buffer.compare(Buffer.from(r.rom),Buffer.from(r0))===0,g,'ROM no idéntica',r.cambios.slice(0,4),r.noAplicados.slice(0,4)); }
  { const e=structuredClone(b.especies[5]); e.stats.ataque=e.stats.ataque===77?78:77; const p=await paso({especies:[e]}); ok(J(dif(p))==='["especies:1"]',g,'una estadística arrastra',dif(p)); const r=esc(p); ok(r.cambios.length===1,g,'cambios de una estadística:',r.cambios.slice(0,5),r.noAplicados.slice(0,3)); const q=await leer(new Uint8Array(r.rom)); ok(J(dif(q))==='["especies:1"]',g,'al releer:',dif(q)); }
  { const t=b.movimientos.find(m=>m.potencia>20&&m.potencia<100), m=structuredClone(t); m.potencia+=5; const p=await paso({movimientos:[m]}); ok(J(dif(p))==='["movimientos:1"]',g,'un movimiento arrastra',dif(p)); const r=esc(p); ok(r.cambios.length===1,g,'cambios de un movimiento:',r.cambios.slice(0,5)); }
  const esperado={evo:['especies'],regulacion_movs:['movimientos'],azar_salv:['zonas'],azar_ent:['entrenadores'],dificultad:['entrenadores']};
  for(const [n,rc] of [['evo',{evo:true}],['azar_salv',{aleatorio:{v:2,semilla:5,salv:true,modoSalv:'zona'}}],['azar_ent',{aleatorio:{v:2,semilla:5,ent:true}}],['dificultad',{dificultad:{porcentaje:10,evolucionar:false,modo:'no',semilla:1,jefes:null}}]]){ try{ const p=await paso({receta:rc}),d=dif(p).map(x=>x.split(':')[0]); ok(d.every(x=>esperado[n].includes(x)),g,'receta',n,'cambia',dif(p)); 
}catch(e){ok(false,g,'receta',n,'excepción',e.message)} }
  console.log('·',g,b.manifiesto.juego_base);
}
console.log('fallos',f); process.exit(f?1:0);
