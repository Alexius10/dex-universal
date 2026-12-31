import fs from 'node:fs';const L='/home/claude/dex-universal/app/src/lib/rom/';const {narc,u16,u32}=await import(L+'nds.js');
const t=narc(new Uint8Array(fs.readFileSync('negro2/a/047.narc')))[0],mod=narc(new Uint8Array(fs.readFileSync('negro2/a/048.narc')));const M=new Map();for(let k=0;k<u32(t,0);k++)M.set(u16(t,4+k*28),4+k*28);
const ids=process.argv[2].split(',').flatMap(x=>{const [a,b]=x.split('-').map(Number);return b?Array.from({length:b-a+1},(_,i)=>a+i):[a]});const out=[];
for(const id of ids){if(!M.has(id))continue;const o=M.get(id),r=mod[u16(t,o+16)];if(!r||u32(r,0)!==0x30585442)continue;const T=u32(r,16),tex=T+u32(r,T+20),cols=T+u32(r,T+56);
const nt=r[T+u16(r,T+14)+1];const d=T+u16(r,T+14);const info=d+4+4+4+nt*4; // aprox
const p=u32(r,d+u16(r,d+6)+4);const w=8<<((p>>20)&7),h=8<<((p>>23)&7),fmt=(p>>26)&7;
out.push({id,n:nt,w,h,fmt,tex:[...r.slice(tex,tex+Math.min(nt,14)*w*h*(fmt===4?1:.5))],pal:Array.from({length:256},(_,i)=>u16(r,cols+2*i)||0),fila:[...t.slice(o,o+28)].join(' ')})}
fs.writeFileSync('ren.json',JSON.stringify(out));
