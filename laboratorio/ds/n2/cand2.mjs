import {G,guion,F2Z,zonas,lug} from './z.mjs';const M=new Map();
for(let i=0;i<G.length;i++){let r;try{r=guion(i)}catch{continue}const d=G[i],dv=new DataView(d.buffer,d.byteOffset,d.byteLength),l=r?.l??[];l.forEach((x,k)=>{if(x.c===0x1c||x.c===0x1d){const n=dv.getUint16(x.a,true);const v=[];for(let j=1;j<6&&k-j>=0;j++)if(l[k-j].c===0x2a||l[k-j].c===0x28){v.push(dv.getUint16(l[k-j].a,true).toString(16)+'='+dv.getUint16(l[k-j].a+2,true))}
 (M.get(n)??M.set(n,[]).get(n)).push([i,x.o.toString(16),v.join()])}})}
if(process.argv[2]){for(const [i,o,v] of M.get(+process.argv[2]))console.log(i,o,v,(F2Z.get(i)??[]).map(z=>z+' '+lug[zonas[z].w[13]&0x3ff]).join('/'))}
else console.log([...M].map(([k,v])=>k+':'+v.length).join(' '))
