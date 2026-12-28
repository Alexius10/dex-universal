import fs from 'node:fs'; import {pathToFileURL} from 'node:url';
const L='/home/claude/dex-universal/app/src/lib/rom/'; const {codigoNDS}=await import(L+'codigo-nds.js'); const W=await import(L+'nds-escritura.js');
console.log(Object.keys(W));
for(const [n,o] of [['hgss','hg'],['ss','ss']]){const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${n}.nds`)); const R=W.romEditable(r.slice()); const C=codigoNDS(R);
 fs.writeFileSync(`${o}_a9.bin`,C.arm9()); const u=x=>r[x]|r[x+1]<<8|r[x+2]<<16|r[x+3]<<24>>>0; const N=u(0x54)/32,T={}; for(let i=0;i<N;i++){try{const v=C.overlay(i);T[i]=[v.ram,v.d.length];fs.writeFileSync(`${o}_ov${i}.bin`,v.d)}catch(e){T[i]=[String(e)]}} fs.writeFileSync(`${o}_ovs.json`,JSON.stringify(T)); console.log(n,N,C.itcmLibre(),C.arm9().length.toString(16))}
