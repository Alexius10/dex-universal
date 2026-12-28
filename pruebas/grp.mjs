import fs from 'fs';
const d=new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba')), ew=new Uint8Array(fs.readFileSync('/tmp/ew.bin'));
const u32=(a,o)=>(a[o]|a[o+1]<<8|a[o+2]<<16|a[o+3]<<24)>>>0;
// headers: find gMapGroups via pointer arrays; brute: any ROM position P where u32(P..) are ptrs to arrays of header ptrs
const PTR=0x08000000, esP=v=>v>=PTR&&v<PTR+d.length;
// find EWRAM 28-byte header copy: first 3 words ROM pointers and that sequence exists in ROM as header referenced from a group table
let found=null;
for(let o=0;o<ew.length-28;o+=4){ if(!(esP(u32(ew,o))&&esP(u32(ew,o+4))&&esP(u32(ew,o+8)))) continue;
  const key=ew.slice(o,o+20);
  // find in ROM
  for(let p=0;p<d.length-28;p+=4){ let ok=true; for(let k=0;k<20&&ok;k++) ok=d[p+k]===key[k]; if(ok){ found={o,p}; break; } }
  if(found) break; }
console.log('header copy at ew', found&&found.o.toString(16), 'rom', found&&found.p.toString(16));
const H=found.p+PTR;
// group tables containing H
for(let p=0;p<d.length-4;p+=4) if(u32(d,p)===H){ // p = groupTable+4*n
  for(let n=0;n<10;n++){ const gt=p-4*n+PTR; for(let q=0;q<d.length-4;q+=4) if(u32(d,q)===gt){ for(let g=0;g<10;g++){ const mg=q-4*g; if(esP(u32(d,mg))&&esP(u32(d,mg+4))) {} } console.log('H at n',n,'grouptable',gt.toString(16),'referenced at',q.toString(16)); } } }
