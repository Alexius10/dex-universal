// v1.53: el parche BPS de DS copia de la ROM original lo que solo se ha movido. Se aplica con un lector propio y se compara
import fs from 'node:fs'; import {leer,escribir,L} from './base.mjs'; const {crearBPSPaginas,crc32}=await import(L+'rom/nds-escritura.js');
let f=0; const ok=(c,...t)=>{console.log(c?'ok ':'FALLO',...t); if(!c) f++;};
export function aplicar(src,p){ let o=4; const num=()=>{let v=0,s=1;for(;;){const x=p[o++];v+=(x&127)*s;if(x&128)break;s*=128;v+=s;}return v;}; const ls=num(),lt=num(); const meta=num(); o+=meta; const t=new Uint8Array(lt); let q=0,ps=0,pt=0,lit=0; if(ls!==src.length) throw 'tamaño';
  while(o<p.length-12){ const v=num(),n=Math.floor(v/4)+1; switch(v%4){case 0:t.set(src.subarray(q,q+n),q);q+=n;break;case 1:t.set(p.subarray(o,o+n),q);o+=n;q+=n;lit+=n;break;case 2:{const d=num();ps+=(d%2?-1:1)*Math.floor(d/2);t.set(src.subarray(ps,ps+n),q);ps+=n;q+=n;break;}default:{const d=num();pt+=(d%2?-1:1)*Math.floor(d/2);for(let k=0;k<n;k++)t[q++]=t[pt++];}} }
  return {t,q,lit}; }
const caso=async(n,r0,b,m)=>{const e=structuredClone(b); m(e); const r=escribir(r0,b,e), c0=crc32(r0); let t0=Date.now(); const p=crearBPSPaginas(r.rom,r.paginas,c0,r.movidos),ms=Date.now()-t0, viejo=crearBPSPaginas(r.rom,r.paginas,c0); const a=aplicar(r0,p); if(process.env.D){let i=0;while(a.t[i]===r.rom[i])i++;console.log('q',a.q,r0.length,'primera dif',i.toString(16))} ok(a.q===r0.length&&Buffer.compare(Buffer.from(a.t),Buffer.from(r.rom))===0,n,'parche',p.length,'(antes',viejo.length+')','bytes nuevos',a.lit,ms+' ms'); fs.writeFileSync('/tmp/p103.bps',p); return r.rom;};
for(const [g,ruta] of [['pt','/home/claude/roms/pt/platino_nointro.nds']]){ const r0=new Uint8Array(fs.readFileSync(ruta)), b=await leer(r0); let s=7; const az=n=>(s=(s*48271)%2147483647)%n; const esp=b.especies.filter(e=>!e.forma_de).map(e=>e.id);
  const A=await caso(g+' un inicial',r0,b,e=>{e.regalos[0].especie='gible';});
  await caso(g+' casas de texto',r0,b,e=>{e.regalos[3].especie='weepinbell';});
  await caso(g+' mucho',r0,b,e=>{for(const x of e.regalos)x.especie=esp[az(400)];for(const t of e.entrenadores)if(t.equipo?.length<6&&!t.sin_uso){t.equipo.push({...t.equipo[0],especie:esp[az(400)]});t.n_pokemon=t.equipo.length;}for(const z of e.zonas)for(const m of z.metodos)for(const q of m.ranuras)if(q.especie)q.especie=esp[az(400)];for(const x of e.especies)if(x.aprendizaje?.nivel?.length)x.aprendizaje.nivel=x.aprendizaje.nivel.slice(0,3);});
  const b2=await leer(A); await caso(g+' sobre un hack',A,b2,e=>{e.regalos[1].especie='riolu';e.regalos[4].especie='charizard';});
}
console.log('FALLOS',f); process.exit(f?1:0);
