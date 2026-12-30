import fs from 'node:fs'; import {G,ord,TAM,EXT} from './g2.mjs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16,u32,textosGen5}=await import(L+'nds.js');
const N=n=>narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${process.env.G??'negro2'}/a/${String(n).padStart(3,'0')}.narc`)));
export const cab=N(12)[0], lug=textosGen5(N(2)[109]); export const nz=cab.length/48;
export const zonas=[...Array(nz)].map((_,z)=>{const o=z*48;return{z,b:[...cab.slice(o,o+48)],w:[...Array(24)].map((_,k)=>u16(cab,o+2*k))}});
const F2Z=new Map();for(const z of zonas){(F2Z.get(z.w[3])??F2Z.set(z.w[3],[]).get(z.w[3])).push(z.z)}
export function guion(i){const zs=F2Z.get(i)??[];const e=EXT.find(e=>zs.some(z=>e.zonas.includes(z)));let r=ord(G[i],e?.tam);if(r.err&&!e)for(const y of EXT){const q=ord(G[i],y.tam);if(!q.err){r=q;r.grupo=y.i;break}}return r}
export const INI=new Set(zonas.map(z=>z.w[4]));export {F2Z,G};
if(process.argv[1].endsWith('z.mjs')){let ok=0;const mal=[];for(let i=0;i<G.length;i++){if(G[i].length<8||INI.has(i))continue;const r=guion(i);if(r.err)mal.push([i,F2Z.get(i),G[i].length,...r.err]);else{ok++;if(r.grupo)console.log('comun',i,'grupo',r.grupo)}}console.log('ok',ok,'mal',mal.length,mal.map(x=>x.join(' ')))}
