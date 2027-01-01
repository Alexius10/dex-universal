// Deduce los bloques de la partida de Negro 2 / Blanco 2 por sus sumas. uso: desde una carpeta con n2/*.sav
import fs from 'fs';import {crc16} from '/home/claude/dex-universal/app/src/lib/sav/bw.js';const rd=(s,o)=>s[o]|s[o+1]<<8;
for(const f of fs.readdirSync('n2')){const s=new Uint8Array(fs.readFileSync('n2/'+f));const T=0x25f00;const r=[];
 // deduce bloques: para cada índice, busca (off,len) con suma en off+len+2 == tabla
 const t=[];for(let i=0;i<80;i++)t.push(rd(s,T+2*i));
 const B=[[0,0x3e0],...Array.from({length:24},(_,b)=>[0x400+b*0x1000,0xff0]),[0x18400,0x9ec],[0x18e00,0x534],[0x19400,0xb0]];
 console.log(f,s.length,B.map(([o,l],i)=>crc16(s,o,l)===t[i]&&crc16(s,o,l)===rd(s,o+l+2)?'.':'X').join(''),'igual copia',Buffer.from(s.subarray(0,0x26000)).equals(Buffer.from(s.subarray(0x26000,0x4c000))), t.slice(28).map(x=>x.toString(16)).join(' '));
 // resto: recorre zonas desde 0x19500 alineadas a 0x100
 let i=28,o=0x19500;const out=[];while(i<76&&o<T){let hit=null;for(let l=4;l<0x1800&&!hit;l+=4){if(rd(s,o+l+2)===t[i]&&t[i]&&crc16(s,o,l)===t[i])hit=l;}if(hit){out.push([i,o.toString(16),hit.toString(16)]);o=(o+hit+4+0xff)&~0xff;i++}else {out.push([i,o.toString(16),'?']);break}}
 console.log(out.length,JSON.stringify(out.at(-1)),out.map(x=>x[1]+':'+x[2]).join(' '));break}
