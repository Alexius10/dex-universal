import fs from 'node:fs'; import {zonas,lug} from './z.mjs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16}=await import(L+'nds.js');
export const EV=narc(new Uint8Array(fs.readFileSync(`negro2/a/126.narc`)));
export function sucesos(z){const e=EV[zonas[z].w[11]];if(!e||e.length<8)return null;const [f,n,w,t]=e.slice(4,8);let o=8;const S=(q)=>u16(e,q)<<16>>16,R={m:[],n:[],p:[],d:[]};
for(let i=0;i<f;i++,o+=20)R.m.push({g:u16(e,o),x:u16(e,o+8),z:u16(e,o+12)});for(let i=0;i<n;i++,o+=36)R.n.push({id:u16(e,o),spr:u16(e,o+2),marca:u16(e,o+8),g:u16(e,o+10),dir:u16(e,o+12),x:u16(e,o+28),z:u16(e,o+30)});
for(let i=0;i<w;i++,o+=20)R.p.push({a:u16(e,o),n:u16(e,o+2),r:[...Array(8)].map((_,k)=>S(o+4+2*k))});for(let i=0;i<t;i++,o+=22)R.d.push({g:u16(e,o),r:[...Array(10)].map((_,k)=>u16(e,o+2+2*k))});return R}
if(process.argv[1].endsWith('evs.mjs')){const q=process.argv[2];if(q==='g'){const [a,b]=process.argv.slice(3).map(Number);for(const z of zonas){const s=sucesos(z.z);if(!s)continue;for(const k of 'mnd')for(const x of s[k])if(x.g>=a&&x.g<=b)console.log(z.z,lug[z.w[13]&0x3ff],k,JSON.stringify(x))}}else console.log(JSON.stringify(sucesos(+q)).replaceAll('},','},\n'))}
