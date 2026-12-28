import { readFileSync } from 'fs';
const d = new Uint8Array(readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const enc = s => [...s].map(c => c===' '?0x7f:0x80+c.charCodeAt(0)-65);
const pat = enc('PRIMAVERA');
for (let i=0;i<d.length-9;i++){ if (pat.every((b,k)=>d[i+k]===b)) { console.log('str', i.toString(16), [...d.slice(i-10,i+12)].map(x=>x.toString(16)).join(' ')); }}
const p2=[0x8f,0x94,0x84,0x81,0x8b,0x8e,0x1f,0x8f];
for (let i=0;i<d.length-9;i++){ if (p2.every((b,k)=>d[i+k]===b)) { const B=Math.floor(i/0x4000)*0x4000, ptr=i-B+0x4000; console.log('lm', i.toString(16), ptr.toString(16));
 for (let t=B;t<B+0x4000-1;t++) if ((d[t]|(d[t+1]<<8))===ptr) { console.log(' ref', t.toString(16), [...d.slice(t-14,t+10)].map(x=>x.toString(16)).join(' ')); } } }
