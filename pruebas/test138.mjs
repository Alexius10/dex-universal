// v1.75: cualquier especie y cualquier nivel en los combates fijos de la 3.ª gen se vuelve a encontrar en el mismo sitio
import fs from 'node:fs'; import {localizarEncuentros3 as L} from '/home/claude/dex-universal/app/src/lib/rom/encuentros3.js';
let mal=0; const N={'fr/pkrofu.gba':13,'vh.gba':13,'em/ind-pes.gba':20,'rs/rubi.gba':13,'rs/zafiro.gba':13};
for(const [f,n] of Object.entries(N)){ const o=new Uint8Array(fs.readFileSync('/home/claude/roms/'+f)),A=L(o); if(A.length!==n){mal++;console.log('MAL original',f,A.length)}
  const malos=[]; const firma=l=>l.map(x=>x.off+'/'+x.extra.length).join(); const a0=firma(A);
  for(let sp=1;sp<412;sp++){ const d=o.slice(),nv=2+sp%99; for(const c of A){ if(c.forma==='b6'){d[c.off+1]=sp&255;d[c.off+2]=sp>>8;d[c.off+3]=nv}else{d[c.off+3]=sp&255;d[c.off+4]=sp>>8;d[c.off+8]=nv} for(const k of c.extra){d[k]=sp&255;d[k+1]=sp>>8} }
    if(firma(L(d))!==a0) malos.push(sp); }
  for(let nv=2;nv<=100;nv++){ const d=o.slice(); for(const c of A) d[c.off+(c.forma==='b6'?3:8)]=nv; if(firma(L(d))!==a0) malos.push('nivel '+nv); }
  if(malos.length) mal++; console.log(malos.length?'MAL':'OK',f,malos.join(' ')); }
console.log('FALLOS',mal); process.exit(mal?1:0);
