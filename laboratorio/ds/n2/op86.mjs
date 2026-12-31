import {G} from './z.mjs'; const {ordenes5,B2W2}=await import('/home/claude/dex-universal/app/src/lib/rom/guiones5.js');
const u=(d,o)=>d[o]|d[o+1]<<8; const C={};let n85={};
G.forEach((d,k)=>{let O;try{O=ordenes5(d,B2W2,k)}catch{return} if(!O)return; O.forEach((x,i)=>{ if([0x8c,0x8d,0x8e,0x8f,0x90].includes(x.c))C[x.c.toString(16)]=(C[x.c.toString(16)]??0)+1;
 if(x.c===0x85){const s=[u(d,x.a+2),u(d,x.a+4)].join();n85[s]=(n85[s]??0)+1}
 if(x.c===0x86)console.log(k,x.o.toString(16),[0,2,4,6].map(j=>u(d,x.a+j).toString(16)).join(' '),'| sig',O.slice(i+1,i+4).map(y=>y.c.toString(16)).join(' '))})});console.log(C,n85)
