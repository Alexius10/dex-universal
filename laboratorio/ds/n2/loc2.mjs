import fs from 'node:fs';const u16=(d,o)=>d[o]|d[o+1]<<8;
// secuencia de movimientos de tutores de B2W2 (Pueblo Arenisca...): buscar tablas donde aparecen muchos de estos
const T=new Set([450,343,162,530,324,442,402,529,340,67,441,253,9,7,8,277,335,414,492,356,393,334,387,276,527,196,401,399,428,406,304,231,20,173,282,235,257,272,215,366,143,220,202,409,355,264,351,352,380,388,180,495,270,271,478,472,278,214,200,289,446,285]);
for(const g of ['negro2','blanco2']){const L=[['9','2004000'],...JSON.parse(fs.readFileSync(`${g}/ov.json`))];
for(const o of L){const d=new Uint8Array(fs.readFileSync(o[0]==='9'?`${g}/arm9.bin`:`${g}/ov/${o[0]}.bin`));
for(const p of [2,4,6,8,12,16]){for(let i=0;i+p*15<d.length;i+=2){let k=0;while(k<70&&i+p*k+2<=d.length&&T.has(u16(d,i+p*k)))k++;const s=new Set();for(let j=0;j<k;j++)s.add(u16(d,i+p*j));if(s.size>=10){console.log(g,'ov',o[0],(parseInt(o[1],16)+i).toString(16),'paso',p,'n',k,[...Array(k)].map((_,j)=>u16(d,i+p*j)).join());i+=p*k}}}}}
