import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,textosGen5}=await import(L+'nds.js');
const N=(g,n)=>narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${g}/a/${String(n).padStart(3,'0')}.narc`)));
const g='negro2',b=JSON.parse(fs.readFileSync('/tmp/n2/negro2.json')),td=N(g,91),tx=N(g,2);let cl=null,nm=null;const cand=[];
tx.forEach((x,i)=>{let t;try{t=textosGen5(x)}catch{return}if(t.some(s=>/^Líder/.test(s)))cand.push(i+':'+t.length+':'+t.findIndex(s=>/^Líder/.test(s)));});console.log('cand',cand.join(' '), 'max clase',Math.max(...td.map(d=>d[1]??0)),td.length);
fs.writeFileSync('/tmp/n2/td.json',JSON.stringify(td.map(d=>[...d])));
