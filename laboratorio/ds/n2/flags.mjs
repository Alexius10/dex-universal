import fs from 'node:fs'; const {narc}=await import('/home/claude/dex-universal/app/src/lib/rom/nds.js');
const N=f=>narc(new Uint8Array(fs.readFileSync(`/tmp/n2/negro2/a/${f}.narc`)));const d=N(247)[0],u=(o)=>d[o]|d[o+1]<<8;
import {execSync} from 'node:child_process';const nom=execSync("node tx.mjs negro2 s '.' 2>/dev/null | awk '$1==409'",{maxBuffer:1e8}).toString().split('\n').map(l=>l.match(/"(.*)"/)?.[1]);
for(let i=0;i<128;i++){const o=i*16,f=u(o+4);console.log(i,nom[i],Buffer.from(d.slice(o,o+16)).toString('hex').replace(/(....)/g,'$1 '),f.toString(2).padStart(16,'0'))}
