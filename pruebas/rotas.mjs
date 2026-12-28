// v1.66: ROM dañadas a propósito. Ninguna puede dejar la app colgada ni llenar la memoria. uso: node rotas.mjs <juego> <n>
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads'; import fs from 'node:fs';
const R={cristal:'cr/Pokemon - Edicion Cristal (Spain).gbc',oro:'gs/oro.gbc',am:'am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb',frlg:'fr/pkrofu.gba',e:'em/ind-pes.gba',rubi:'rs/rubi.gba',pt:'pt/platino_nointro.nds',dia:'dp/diamante.nds',hgss:'ds/hgss.nds',bw:'ds/bw.nds',b2w2:'ds/b2w2.nds'};
if(isMainThread){ const [,,cual,n='20']=process.argv; let mal=0;
  for(const g of cual==='todos'?Object.keys(R):cual.split(',')){ const res={ok:0,error:0,cuelga:0,memoria:0},msg=new Map();
    for(let s=0;s<+n;s++) await new Promise(fin=>{ const w=new Worker(new URL(import.meta.url),{workerData:{g,s},resourceLimits:{maxOldGenerationSizeMb:1500}}); let acabado=false; const t0=Date.now();
      const f=(k,m)=>{if(acabado)return;acabado=true;clearTimeout(t);res[k]++;if(k==='cuelga'||k==='memoria'){mal++;console.log(k.toUpperCase(),g,s,m)}else if(m){m=m.replace(/\d+/g,'#').slice(0,90);msg.set(m,(msg.get(m)??0)+1)}w.terminate().then(fin)};
      const t=setTimeout(()=>f('cuelga',ultimo),45000); let ultimo=''; w.on('message',m=>m.fin?f(m.fin,m.m):ultimo=m.que); w.on('error',e=>f(/memory|allocation/i.test(e.message)?'memoria':'error',e.message)); });
    console.log(g,JSON.stringify(res),[...msg].sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[1]+'× '+x[0]).join(' | ')); }
  console.log('fallos',mal); process.exit(mal?1:0);
} else { const {g,s}=workerData, r=new Uint8Array(fs.readFileSync('/home/claude/roms/'+R[g])); let x=(s+1)*7919%2147483647; const az=n=>{x=x*48271%2147483647;return x%n}; for(let i=0;i<5;i++)az(9);
  const u32=o=>(r[o]|r[o+1]<<8|r[o+2]<<16|r[o+3]<<24)>>>0, nds=['pt','dia','hgss','bw','b2w2'].includes(g); const zonas=[];
  if(nds){ const fnt=[u32(0x40),u32(0x44)],fat=[u32(0x48),u32(0x4c)],a9=[u32(0x20),u32(0x2c)]; zonas.push([0x20,0x60],fnt,fat,a9,[u32(0x50),u32(0x54)]); // cabecera, carpetas, archivos, código; y cabeceras de los NARC
    for(let i=0;i<40;i++){const k=az(fat[1]/8)*8+fat[0],a=u32(k); zonas.push([a,Math.min(64,u32(k+4)-a)])} } else zonas.push([0,Math.min(r.length,1<<20)],[0,r.length]);
  const modo=s%5; let que='modo '+modo;
  if(modo===4){ const c=Math.floor(r.length*(az(90)+5)/100); r.fill(az(2)?0:255,c); que+=' cortada '+c } // la mitad final perdida
  else { const veces=[1,30,1500,1][modo], z=modo===3?[zonas[0]]:zonas; for(let i=0;i<veces;i++){const [a,l]=z[az(z.length)]; if(!(l>0))continue; const o=a+az(l); if(modo===3){const q=0x20+4*az(14); r.set([az(256),az(256),az(256),az(256)],q)} else r[o]=[0,255,az(256)][az(3)] } }
  if(!nds&&modo===1) for(let i=0;i<20;i++){const o=az(r.length>>14)<<14; r.fill(255,o,o+16384)}
  parentPort.postMessage({que});
  const {leer}=await import('./base.mjs'); try{const p=await leer(r); parentPort.postMessage({fin:'ok'})}catch(e){parentPort.postMessage({fin:/Array buffer allocation|memory/i.test(e.message)?'memoria':'error',m:e.message})} }
