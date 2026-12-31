import fs from 'node:fs';const A=JSON.parse(fs.readFileSync('zA.json')),B=JSON.parse(fs.readFileSync('zB.json'));
const par=new Map();let raro=0;
A.forEach((z,k)=>{const y=B[k];if(y.id!==z.id||y.nombre!==z.nombre){console.log('zona',z.id,z.nombre,y.id,y.nombre);raro++}
const cl=m=>[m.clave,m.temporada,m.condicion,m.nombre].join('|');const mA=z.metodos.map(cl),mB=y.metodos.map(cl);if(JSON.stringify(mA)!==JSON.stringify(mB))console.log(z.id,z.nombre,'métodos',mA.filter(x=>!mB.includes(x)),mB.filter(x=>!mA.includes(x)));
z.metodos.forEach((m,j)=>{const n=y.metodos.find(q=>cl(q)===cl(m));if(!n)return;if(m.ranuras.length!==n.ranuras.length)console.log(z.id,cl(m),'n ranuras',m.ranuras.length,n.ranuras.length);m.ranuras.forEach((r,i)=>{const s=n.ranuras[i];if(!s)return;if(r.especie!==s.especie){const p=r.especie+' '+s.especie;par.set(p,[...(par.get(p)??[]),`${z.id.slice(5)}${m.clave}${m.temporada??''}:${i}`])}else if(r.nivel_min!==s.nivel_min||r.nivel_max!==s.nivel_max)console.log('nivel',z.id,cl(m),i,r.especie)})})});
for(const [p,l] of par)console.log(p,l.length,l.slice(0,6).join(' '));
const S=(Z,f=()=>1)=>new Set(Z.flatMap(z=>z.metodos.filter(f).flatMap(m=>m.ranuras.map(r=>r.especie))));const a=S(A),b=S(B);console.log('solo A',[...a].filter(x=>!b.has(x)).join(),'\nsolo B',[...b].filter(x=>!a.has(x)).join());const nc=m=>m.condicion!=='claro';const a2=S(A,nc),b2=S(B,nc);console.log('sin claros A',[...a2].filter(x=>!b2.has(x)).join(),'\nB',[...b2].filter(x=>!a2.has(x)).join());
console.log(new Set(A.flatMap(z=>z.metodos.map(m=>m.clave+'/'+m.condicion))))
