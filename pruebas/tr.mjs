import { readFileSync } from 'fs';
const d = new Uint8Array(readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const enc = s => [...s].map(c => c===' '?0x7f:0x80+c.charCodeAt(0)-65);
for (const w of ['PEGASO','BLANCA','JOVEN','ROCKET']) { const p=enc(w); const hits=[]; for (let i=0;i<d.length-9;i++) if (p.every((b,k)=>d[i+k]===b) && d[i+p.length]===0x50) hits.push(i.toString(16)); console.log(w, hits.slice(0,12).join(' ')); }
