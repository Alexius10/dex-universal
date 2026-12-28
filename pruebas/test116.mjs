// v1.62: Frente Batalla de Platino. Lectura, escritura, Ases con copia propia, tablas de la Sala, aleatorio y sorteos del juego imitados
import fs from 'node:fs'; import {leer,escribir} from './base.mjs'; const JG=process.argv[2]??'pt',HG=JG!=='pt',FAM=HG?'hgss':'pt',OVN=HG?80:104; // v1.83: hgss | ss
const S='/home/claude/dex-universal/app/src/lib/';
const {frenteViable4,RUTAS_FRENTE4}=await import(S+'rom/frente4.js'),{azarFrente}=await import(S+'aleatorio.js'),{verificarRom}=await import(S+'verificarRom.js'),{romEditable}=await import(S+'rom/nds-escritura.js'),{codigoNDS}=await import(S+'rom/codigo-nds.js'),{narc}=await import(S+'rom/nds.js');
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);mal+=!c}, c=x=>structuredClone(x), J=JSON.stringify;
let s=7; const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
const u16=(d,o)=>d[o]|d[o+1]<<8, r0=new Uint8Array(fs.readFileSync(HG?`/home/claude/roms/ds/${JG}.nds`:'/home/claude/roms/pt/platino_nointro.nds')), b=await leer(r0), EQ=b.manifiesto.lectura.equiposFrente;
const tip=p=>{const m=new Map(p.especies.map(e=>[e.id,e.tipos]));return x=>m.get(x.especie)};
ok(b.frente.filter(x=>x.tipo==='frente').length===950&&b.frente.filter(x=>x.tipo==='sala').length===477&&b.frente.filter(x=>x.tipo==='as').length===24,'950, 477 y 24');
ok(!frenteViable4(b.frente,EQ,tip(b)).length,'el original vale');
ok(!Buffer.compare(Buffer.from(escribir(r0,b,c(b)).rom),Buffer.from(r0)),'sin cambios, idéntica');
// lo que hay de verdad en la ROM, sin pasar por el lector
const crudo=rom=>{const R=romEditable(rom),o=codigoNDS(R).overlay(OVN).d,n=k=>narc(R.leer(RUTAS_FRENTE4[FAM][k]));return{m:n('mons'),e:n('ent'),s:n('sala'),o}};
const lista=d=>Array.from({length:u16(d,2)},(_,k)=>u16(d,4+2*k)), TE=HG?0x12ab0:0x12a34, TT=TE+954, SO=HG?0xd5fe:0x223b35e-0x222dee0;
// sorteos del juego: equipos, Fábrica y Sala; devuelve cuántas veces no acaba
function sorteos(rom,veces){ const {m,e,s:sa,o}=crudo(rom), M=n=>[u16(m[n],0),u16(m[n],12)], R=n=>Math.floor(rnd()*n); let cuelga=0,sala=0;
  const sacar=(uno,n,fuera=[])=>{const l=[...fuera];let k=0,v=0;while(k<n){if(v++>200000){cuelga++;return l}const x=M(uno());if(l.some(y=>y[0]===x[0]||y[1]===x[1]))continue;l.push(x);k++}return l};
  for(let v=0;v<veces;v++){ for(let t=0;t<315;t++){if(t>=307&&t<=310)continue;const l=lista(e[t]);sacar(()=>l[R(l.length)],3)}
    for(const [a,z] of [[1,150],[151,250],[251,350],[351,486],[487,622],[623,758],[759,894],[351,950],[623,950],[759,950]]){const u=()=>z-R(z-a+1);const q=sacar(u,6);sacar(u,3,q);const w=sacar(u,6,q);sacar(u,4,w)} }
  // Sala: 10 combates seguidos con el mismo tipo en el tramo de cada rango
  const suma=o[SO]===0x40?1:0;
  for(let v=0;v<veces*6;v++)for(const [a,z] of [[1,154],[1,270],[155,375],[271,477]])for(let t=0;t<18;t++){if(t===9)continue;const ya=[],yo=u16(o,TE+2*(a-1+R(z-a)));
    for(let k=0;k<10;k++){let i=a+R(z-a+suma)-1,ini=i,vuelta=false,g=0;for(;;){if(g++>5000){sala++;break}const usado=vuelta?ya[k-1]===i+1:ya.includes(i+1);if(!usado&&(u16(o,TT+4*i)===t||u16(o,TT+4*i+2)===t)&&u16(o,TE+2*i)!==yo){ya.push(i+1);break}i++;if(i+1>=z)i=a-1;if(i===ini)vuelta=true}}}
  return sala?`${cuelga} y Sala ${sala}`:cuelga; }
{const e=c(b),F=id=>e.frente.find(x=>x.id===id); // cambios a mano
 Object.assign(F('bf-469'),{especie:'pikachu',movimientos:['thunderbolt','surf',null,null],objeto:'light-ball',naturaleza:'timid',evs:24}); // el Rhyperior que comparte Jericor
 Object.assign(F('as-0-0-1'),{especie:'gyarados',movimientos:['waterfall','bite','ice-fang','dragon-dance']}); Object.assign(F('as-2-1-0'),{objeto:null});
 Object.assign(F('sb-1'),{especie:'tangela'}); Object.assign(F('sb-269'),{movimientos:['psychic','bug-buzz',null,null]});
 const w=escribir(r0,b,e),l=await leer(new Uint8Array(w.rom)); ok(!w.noAplicados.length,w.cambios.join(', ')+w.noAplicados); ok(J(l.frente)===J(e.frente),'releído igual'); const v=verificarRom(b,e,l); ok(v.total===5&&v.bien===5&&!v.extra.length,'comprobación '+J(v));
 const x=crudo(w.rom),y=crudo(r0); ok(J(lista(x.e[305]))==='[951,952,953]'&&u16(x.m[951],0)===u16(y.m[469],0),'Jericor: copia propia '+lista(x.e[305])); ok(lista(x.e[313]).length===6&&J(lista(x.e[313]))==='[963,964,965,966,967,968]','Kokuran: '+lista(x.e[313]));
 ok(u16(x.o,TE)===114&&u16(x.o,TT)===12&&u16(x.o,TT+2)===12,'tablas de la Sala: Tangela, Planta '+[u16(x.o,TE),u16(x.o,TT)]); ok(u16(x.s[269],14)===u16(y.s[269],14)&&u16(x.s[269],14)>0,'Wormadam conserva la forma'); ok(x.o[SO]===0,'sorteo de la Sala arreglado');
 // encima de ese hack
 const e2=c(l); e2.frente.find(z=>z.id==='as-0-0-1').especie='milotic'; e2.frente.find(z=>z.id==='sb-1').especie='bulbasaur'; const w2=escribir(new Uint8Array(w.rom),l,e2),l2=await leer(new Uint8Array(w2.rom)); ok(!w2.noAplicados.length&&J(l2.frente)===J(e2.frente),'hack sobre hack '+w2.noAplicados); ok(crudo(w2.rom).m.length===x.m.length,'sin más copias'); ok(u16(crudo(w2.rom).o,TT+2)===3,'Bulbasaur vuelve a Planta/Veneno');
}
// lo que colgaría no se escribe
for(const [n,f] of [['todos iguales',e=>e.frente.forEach(x=>{if(x.tipo==='frente')x.especie='mew'})],['todos con Restos',e=>e.frente.forEach(x=>{if(x.tipo==='frente')x.objeto='leftovers'})],['Jericor repetido',e=>{e.frente.find(x=>x.id==='as-0-0-0').especie='milotic'}],['Sala sin fantasmas',e=>e.frente.forEach(x=>{if(x.tipo==='sala')x.especie='rattata'})]]){const e=c(b);f(e);const w=escribir(r0,b,e);ok(w.noAplicados.length===1&&!w.cambios.length,n+': '+w.noAplicados);}
// tipos cambiados sin tocar el Frente
{const e=c(b);e.especies.find(x=>x.id==='bulbasaur').tipos=['fire'];const w=escribir(r0,b,e),o=crudo(w.rom).o;ok(!w.noAplicados.length&&u16(o,TT)===10&&u16(o,TT+2)===10,'Bulbasaur de Fuego también en la Sala '+w.noAplicados);}
{const e=c(b);e.especies.forEach(x=>{x.tipos=x.tipos.map(t=>t==='ghost'?'dark':t)});const w=escribir(r0,b,e),o=crudo(w.rom).o,o0=crudo(r0).o;ok(w.noAplicados.length===1&&/Sala/.test(w.noAplicados[0])&&!Buffer.compare(Buffer.from(o.subarray(TT,TT+1908)),Buffer.from(o0.subarray(TT,TT+1908))),'sin tipo Fantasma: '+w.noAplicados);}
// aleatorio
{const h=sorteos(r0,3);ok(String(h).startsWith('0'),'sorteos en el original: '+h);}
for(const [libre,n] of [[false,1],[false,2],[true,3],[true,4],[true,5]]){s=n*991;const e=c(b);e.frente=azarFrente(b,b.frente,rnd,{libre,equiposFrente:EQ});const m=frenteViable4(e.frente,EQ,tip(e));ok(!m.length,`aleatorio ${libre?'cualquiera':'parecida'} ${n} vale ${m.map(x=>x.texto).slice(0,2)}`);const w=escribir(r0,b,e),l=await leer(new Uint8Array(w.rom));ok(!w.noAplicados.length&&J(l.frente)===J(e.frente),'escrito y releído '+w.noAplicados);const h=sorteos(w.rom,3);ok(h===0,'sorteos que no acaban: '+h);if(n===5)fs.writeFileSync('/tmp/t116.nds',new Uint8Array(w.rom));}
// v1.83: en la Sala, quitando el Pokémon más repetido de un tipo, quedan otros dos (el tuyo no sale)
{let malas=0;const T=tip(b);for(let n=1;n<=14;n++){s=n*991;const F=azarFrente(b,b.frente,rnd,{libre:n%2===0,equiposFrente:EQ});for(const [a,z] of [[1,154],[1,270],[155,375],[271,477]]){const p={};for(const x of F){const k=+x.id.slice(3);if(x.tipo!=='sala'||k<a||k>=z)continue;for(const t of new Set(T(x)))(p[t]??=[]).push(x.especie)}for(const t in p){const q={};p[t].forEach(e=>q[e]=(q[e]??0)+1);if(p[t].length-Math.max(...Object.values(q))<2)malas++}}}ok(!malas,'14 azares, sin tipos con riesgo en la Sala: '+malas);}
console.log('FALLOS',mal);process.exit(mal?1:0);
