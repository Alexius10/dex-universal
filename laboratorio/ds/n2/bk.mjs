import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,textosGen5}=await import(L+'nds.js');
const A=narc(new Uint8Array(fs.readFileSync('/tmp/n2/negro2/a/003.narc')));
for(const a of process.argv.slice(2)){const [n,r]=a.split(':');const t=textosGen5(A[+n]);const [x,y]=(r??'0-99').split('-').map(Number);t.forEach((s,i)=>{if(i>=x&&i<=(y??x))console.log(n,i,s.replace(/\n/g,' ').replace(/\0/g,'').slice(0,150))})}
