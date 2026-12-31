import fs from 'node:fs'; import {G,INI,guion,zonas,lug,F2Z} from './z.mjs'; const u=(d,o)=>d[o]|d[o+1]<<8;
const ent=JSON.parse(fs.readFileSync('negro2.json')).entrenadores,by=new Map(ent.map(t=>[t.indice,t]));
const S=process.argv[2].split(',').map(Number);
for(let i=0;i<G.length;i++){if(G[i].length<8||INI.has(i))continue;const r=guion(i).l;r.forEach((x,k)=>{if(x.c!==0x85&&x.c!==0x86)return;const t=x.c===0x85?[u(G[i],x.a)]:[u(G[i],x.a+2),u(G[i],x.a+4)];if(!t.some(z=>S.includes(z)))return;
 // recorre desde aquí: ¿8c alcanzable?
 const by2=new Map(r.map((y,n)=>[y.o,n]));const seen=new Set(),p=[k+1];let c8c=[],c8e=[],n=0;while(p.length&&n++<200){let q=p.pop();while(q!=null&&!seen.has(q)&&r[q]){seen.add(q);const y=r[q];if(y.c===0x8c){c8c.push(y.o);break}if(y.c===0x8e){c8e.push(y.o);break}if(y.c===0x85||y.c===0x86||y.c===2||y.c===5)break;const dv=new DataView(G[i].buffer,G[i].byteOffset);if(y.c===0x1e){q=by2.get(y.a+4+dv.getInt32(y.a,true));continue}if(y.c===0x1f)p.push(by2.get(y.a+5+dv.getInt32(y.a+1,true)));q++}}
 const z=(F2Z.get(i)??[])[0];console.log(t.join('+'),t.map(q=>by.get(q)?.nombre+' '+(by.get(q)?.equipo??[]).map(m=>m.nivel).join('/')).join(' + '),'|',i,lug[zonas[z]?.b[26]],'+'+(zonas[z]?.w[17]>>13),'| pierde:',c8c.length?'SÍ':'NO',c8e.length)})}
