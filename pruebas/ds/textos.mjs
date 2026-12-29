// textos.mjs hist|sis archivo [n..]: textos de Negro (sacados en /tmp/nb/g)
import fs from 'node:fs'; import {L} from '../base.mjs'; const {abrirTextos5}=await import(L+'rom/textos5.js');
const l=abrirTextos5(new Uint8Array(fs.readFileSync(`/tmp/nb/g/${process.argv[2]}/${process.argv[3]}`))), q=process.argv.slice(4).map(Number);
const T=l.textos??l; T.forEach((c,i)=>{if(q.length&&!q.includes(i))return; let s='';const a=[...(c.codigos??c.c??c)];for(let k=0;k<a.length;k++){const x=a[k];if(x===0xf000){const n=a[k+2];s+=`{${a[k+1].toString(16)}${a.slice(k+3,k+3+n).map(v=>','+v.toString(16)).join('')}}`;k+=2+n}else if(x===0xfffe)s+='/';else if(x===0xffff)break;else s+=String.fromCharCode(x)} console.log(i,s)});
