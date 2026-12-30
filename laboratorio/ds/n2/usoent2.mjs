import fs from 'node:fs'; import {G,INI,guion,zonas,lug} from './z.mjs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16}=await import(L+'nds.js');
const ent=JSON.parse(fs.readFileSync('negro2.json')).entrenadores,by=new Map(ent.map(t=>[t.indice,t]));const ev=narc(new Uint8Array(fs.readFileSync('negro2/a/126.narc')));
const usado=new Map(),U=(t,x)=>{(usado.get(t)??usado.set(t,new Set()).get(t)).add(x)};
for(const z of zonas){const e=ev[z.w[11]];if(!e||e.length<8)continue;let q=8+e[4]*20;for(let k=0;k<e[5];k++,q+=36){const s=u16(e,q+10);if(s>=3000&&s<3000+814)U(s-3000,'Z'+z.z);if(s>=5000&&s<5000+814)U(s-5000,'z'+z.z)}}
export const zonaDe=usado;
for(let i=0;i<G.length;i++){if(G[i].length<8||INI.has(i))continue;const r=guion(i).l;r.forEach((x,k)=>{if(x.c===0x85){for(const o of[0,2]){const v=u16(G[i],x.a+o);if(v&&v<814)U(v,'g'+i)}}if(x.c===0x86)for(const o of[0,2,4]){const v=u16(G[i],x.a+o);if(v&&v<814)U(v,(o?'d':'aliado')+i)}
 // numeros sueltos a variables que valen un entrenador (grupo 9 etc.)
})}
const NO=[];for(const t of ent)if(!usado.has(t.indice))NO.push(t.indice);
const L2=fs.readFileSync('ent.txt','utf8').split('\n');console.log('usados',usado.size,'sin ver',NO.length);console.log(NO.map(i=>L2.find(x=>x.startsWith(i+'|')).replace(/ia.*?\| /,'').slice(0,120)).join('\n'));
