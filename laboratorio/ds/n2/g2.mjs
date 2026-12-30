import fs from 'node:fs'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {narc,u16,u32}=await import(L+'nds.js'); const {entradas5}=await import(L+'guiones5.js');
export const TAM=fs.readFileSync('/tmp/n2/tam2.txt','utf8').trim(); const SALTO={0x1e:0,0x1f:1,4:0,0x20:1},FIN=new Set([2,5,0x1e]);
export const G=narc(new Uint8Array(fs.readFileSync(`/tmp/n2/${process.env.G??'negro2'}/a/056.narc`)));
export const EXT=JSON.parse(fs.readFileSync('/tmp/n2/ext2.json','utf8'));
export function ord(d,x=''){const tm=c=>c<1000?TAM[c]:x[c-1000];const pend=entradas5(d),I=new Map(),de=new Map();for(const p of pend)de.set(p,-1);let err=null;while(pend.length&&!err){let o=pend.pop(),pr=null;while(!I.has(o)){if(!(o>=0&&o+2<=d.length)){err=[o,'fuera',pr];break}const c=u16(d,o),n=parseInt(tm(c)??'-',36),a=o+2,q=a+n;if(!(n>=0)||q>d.length){err=[o,'orden '+c.toString(16),pr];break}I.set(o,{o,c,a});if(c in SALTO)pend.push(q+(u32(d,a+SALTO[c])|0));if(FIN.has(c))break;pr=c;o=q}}
 return{err,x,l:[...I.values()].sort((x,y)=>x.o-y.o)}}
if(process.argv[1].endsWith('g2.mjs')){let ok=0,mal=[];const culpa={};G.forEach((d,i)=>{if(d.length<8)return;if(u16(d,0)<0x10&&u16(d,0)>0&&u16(d,2)===0&&0)return;const r=ord(d);
 // solapes: ordenes que empiezan dentro de otra
 let sol=null;for(let k=1;k<r.l.length;k++){const p=r.l[k-1],n=parseInt(TAM[p.c],36);if(p.a+n>r.l[k].o){sol=p.c;break}}
 if(r.err||sol!=null){mal.push([i,r.err,sol]);const k=(sol??r.err?.[2])?.toString(16);culpa[k]=(culpa[k]??0)+1}else ok++});console.log(ok,mal.length,Object.entries(culpa).sort((a,b)=>b[1]-a[1]).slice(0,40));console.log(mal.slice(0,12))}
