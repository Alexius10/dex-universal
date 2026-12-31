import fs from 'node:fs'; const {narc}=await import('/home/claude/dex-universal/app/src/lib/rom/nds.js');
const N=(f,j='negro2')=>narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${j}/a/${f}.narc`))),u=(d,o)=>d[o]|d[o+1]<<8,h=d=>Buffer.from(d).toString('hex');
const nom=new Map(JSON.parse(fs.readFileSync('/tmp/n2/negro2.json')).especies.filter(e=>!e.forma_de).map((e,i)=>[i+1,e.nombre]));
for(const [A,B,C] of [[248,249,250],[251,252,253],[254,255,256]]){const a=N(A),b=N(B),c=N(C);console.log('=====',A,B,C);
 const uso=new Map();b.forEach((x,i)=>{const L=[];for(let k=0;k<u(x,0);k++);for(let o=2;o+1<x.length;o+=2)L.push(u(x,o));console.log(i,h(a[i]),'cab',u(x,0),'n',L[0],'|',L.slice(1).filter(Boolean).map(n=>n+':'+nom.get(u(c[n]??[0,0],0))).join(' '))})}
const x=N(257),y=N(211);console.log('257=211',x.filter((q,i)=>h(q)===h(y[i])).length);
