import {G,guion} from './z.mjs'; const W=process.argv.slice(2).map(Number);
for(let i=0;i<G.length;i++){let r;try{r=guion(i)}catch{continue}
const d=G[i],dv=new DataView(d.buffer,d.byteOffset,d.byteLength),l=r?.l??[];l.forEach((x,k)=>{const f=l[k+1]?.o??d.length;const v=[];for(let p=x.a;p+1<Math.min(f,x.a+12);p+=2)v.push(dv.getUint16(p,true));if(v.some(y=>W.includes(y)))console.log(i,x.o.toString(16),x.c.toString(16),v.join())})}
