import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,textosGen5}=await import(L+'nds.js');
const tx=narc(new Uint8Array(fs.readFileSync('/tmp/n2/negro2/a/002.narc')));const A=textosGen5(tx[383]),B=textosGen5(tx[485]);console.log('383 vs 485');for(let i=0;i<236;i+=1)if(A[i]!==B[i]&&i<30)console.log(i,A[i],'|',B[i]);
const td=JSON.parse(fs.readFileSync('td.json')),b=JSON.parse(fs.readFileSync('negro2.json'));const by=new Map(b.entrenadores.map(t=>[t.indice,t]));
let out='';td.forEach((d,i)=>{const t=by.get(i);if(!t){out+=`${i} -- [${d.join(',')}]\n`;return}out+=`${i}|${A[d[1]]}(${d[1]})|${t.nombre}|${'IDTR'[d[2]]}|ia${d[12]|d[13]<<8}|b${d[0]}|cur${d.slice(4,12)}|d${d[16]}${d.slice(17).join('.')}| ${t.equipo?.map(m=>m.especie+' '+m.nivel+(m.objeto?'@'+m.objeto:'')).join(', ')}\n`});
fs.writeFileSync('ent.txt',out);console.log('ultimos campos distintos',td.slice(0,5));
console.log(td.reduce((s,d)=>{s[d[2]]=(s[d[2]]??0)+1;return s},{}));
