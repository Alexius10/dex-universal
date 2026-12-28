import fs from 'node:fs'; import {P} from './P.mjs';
const pat=s=>s.trim().split(/\s+/).flatMap(p=>p.match(/../g)).map(x=>x==='..'?-1:parseInt(x,16)); const T=JSON.parse(fs.readFileSync('hg_ovs.json'));
const F=[['a9',0x2000000,fs.readFileSync('hg_a9.bin')],...Object.keys(T).map(i=>['ov'+i,T[i][0],fs.readFileSync(`hg_ov${i}.bin`)])];
for(const k in P){const r=[];for(let j=0;j<P[k].length;j+=2){const p=pat(P[k][j]);for(const [n,b,d] of F)for(let i=0;i+p.length<=d.length;i+=2){let q=0;while(q<p.length&&(p[q]<0||d[i+q]===p[q]))q++;if(q===p.length)r.push(n+':'+(b+i).toString(16)+(j?'b':''))}}console.log(k,r.join(' ')||'—')}
