// uso: node tx.mjs juego sistema|historia patron  | node tx.mjs juego s N
import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,textosGen5}=await import(L+'nds.js');
const [g,w,p]=process.argv.slice(2); const f=narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${g}/a/${w==='s'?'002':'003'}.narc`)));
if(/^\d+$/.test(p)){textosGen5(f[+p]).forEach((x,i)=>console.log(i,JSON.stringify(x)))}else{const R=new RegExp(p);f.forEach((x,i)=>{let t;try{t=textosGen5(x)}catch{return}t.forEach((s,k)=>{if(R.test(s))console.log(i,k,'/',t.length,JSON.stringify(s).slice(0,200))})})}
