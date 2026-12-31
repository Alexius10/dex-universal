import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,textosGen5}=await import(L+'nds.js');
const f=(g,w)=>narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${g}/a/${w}.narc`))).map(x=>{try{return textosGen5(x)}catch{return []}});
const [A,B]=[f('negro',process.argv[2]),f('negro2',process.argv[2])];
for(const n of process.argv.slice(3).map(Number)){const a=A[n];const s=new Set(a.filter(x=>x.length>2));const p=B.map((b,i)=>[b.filter(x=>s.has(x)).length,i,b.length]).sort((x,y)=>y[0]-x[0])[0];console.log(n,a.length,'→',p[1],'coinciden',p[0],'de',p[2],JSON.stringify(a[1]).slice(0,60))}
