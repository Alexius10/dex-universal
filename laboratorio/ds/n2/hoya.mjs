import fs from 'node:fs'; import {zonas,lug,G,INI,guion} from './z.mjs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16,textosGen5}=await import(L+'nds.js');
const f=narc(new Uint8Array(fs.readFileSync('negro2/a/273.narc')));const sis=narc(new Uint8Array(fs.readFileSync('negro2/a/002.narc'))),E=textosGen5(sis[90]),O=textosGen5(sis[64]);
console.log(f.length,f.map(x=>x.length).join());
for(let i=0;i<f.length;i++){const d=f[i];console.log('--',i);for(let v=0;v<2;v++)for(let r=0;r<3;r++){const b=v*78+r*26;console.log(v?'B2':'N2',r,[0,1,2,3].map(g=>`${E[u16(d,b+g*2)]} ${d[b+8+g]}-${d[b+12+g]} g${d[b+16+g]} f${d[b+20+g]} |`).join(' '),d.slice(b+24,b+26).join())}
const w=[];for(let o=156;o+1<d.length;o+=2)w.push(u16(d,o));console.log('resto',w.map(x=>x>0&&x<639?O[x]:x).join(', '));if(i>2&&i<f.length-2)continue}
