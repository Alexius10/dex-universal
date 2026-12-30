import fs from 'node:fs'; import {G,INI,guion,zonas,lug,F2Z} from './z.mjs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16,u32}=await import(L+'nds.js');
const ent=JSON.parse(fs.readFileSync('negro2.json')).entrenadores,by=new Map(ent.map(t=>[t.indice,t]));
// ordenes con entrenador
for(const q of [0x85,0x86,0x87,0x88,0x89,0x8a,0x8b,0x8c,0x8d,0x8e]){const l=[];for(let i=0;i<G.length;i++){if(G[i].length<8||INI.has(i))continue;const r=guion(i).l;r.forEach((x,k)=>{if(x.c===q)l.push(i+':'+Buffer.from(G[i].slice(x.a,Math.min(x.a+8,r[k+1]?.o??x.a+8))).toString('hex'))})}console.log(q.toString(16),l.length,l.slice(0,300).join(' ').slice(0,3000))}
const ev=narc(new Uint8Array(fs.readFileSync('negro2/a/126.narc')));console.log(ev.length,ev.slice(0,3).map(x=>x.length),Buffer.from(ev[427].slice(0,60)).toString('hex'));
