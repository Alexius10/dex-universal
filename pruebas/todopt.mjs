// Revisión a fondo de Platino: todo cambiado a la vez, releer, hack sobre hack ×3 y volver al original
import fs from 'node:fs'; import {leer,escribir} from './base.mjs';
const {azarFrente}=await import('/home/claude/dex-universal/app/src/lib/aleatorio.js'); let f=0; const ok=(c,t)=>{if(!c){f++;console.log('FALLO',t);}else console.log('ok ',t);}; const c=x=>structuredClone(x);
let s=+(process.argv[2]??1); const rnd=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff;},ent=(a,b)=>a+Math.floor(rnd()*(b-a+1)),uno=l=>l[ent(0,l.length-1)];
const R0=new Uint8Array(fs.readFileSync(process.argv[3]??'/home/claude/roms/pt/platino_nointro.nds')),b=await leer(R0);
const HG=b.manifiesto.juego_base==='hgss',BW=b.manifiesto.juego_base==='bw'; // v1.84, v1.89
const EV=b.especies.filter(e=>!e.forma_de).map(e=>e.id),MV=b.movimientos.filter(m=>m.id!=='struggle').map(m=>m.id),TI=b.tipos.map(t=>t.id).filter(t=>t!=='fairy');
const OB=b.objetos.filter(o=>b.tiendas.some(t=>t.objetos.includes(o.id))).map(o=>o.id);
function todo(e){
  for(const x of e.especies){for(const k in x.stats)x.stats[k]=ent(1,255);if(!x.forma_de)x.tipos=[uno(TI)];}
  for(const m of e.movimientos){if(m.potencia>1)m.potencia=ent(2,250);if(m.id!=='struggle')m.tipo=uno(TI);}
  for(const t of e.entrenadores)for(const p of t.equipo){p.nivel=ent(1,100);p.especie=uno(EV);if(t.con_movimientos)p.movimientos=[...new Set([uno(MV),uno(MV),uno(MV)])];}
  for(const z of e.zonas)for(const m of z.metodos)for(const r of m.ranuras){r.especie=uno(EV);r.crudo={forma:0};}
  if(HG){const g=[...EV].sort(()=>rnd()-.5);for(const x of e.regalos)x.especie=g.pop();}else for(const x of e.regalos)x.especie=uno(EV);
  const err=[...EV].sort(()=>rnd()-.5);
  for(const x of e.encuentros){x.especie=err.pop();if(x.nivel)x.nivel=ent(1,100);if(x.pide)x.pide=err.pop();}
  const mt=[...MV].sort(()=>rnd()-.5);for(const m of e.maquinas)if(m.id.startsWith('tm'))m.movimiento=mt.pop();
  for(const x of e.especies)if(x.aprendizaje?.maquinas)x.aprendizaje.maquinas=e.maquinas.filter(()=>rnd()<.4).map(m=>m.movimiento).filter((v,i,a)=>a.indexOf(v)===i).sort();
  for(const o of e.objetos_mapa??[]){if(OB.includes(o.objeto)||o.precio!=null)o.objeto=uno(OB);if(o.precio!=null)o.precio=ent(1,65535);}
  let nn=0;for(const x of e.especies)if(!x.forma_de&&rnd()<.3)x.nombre='Bicho '+(++nn);for(const m of e.movimientos)if(m.id!=='struggle'&&rnd()<.3)m.nombre='Golpe '+(++nn);
  e.reglas={...e.reglas,parches_gba:{texto:true,mt:true,obediencia:true,caramelo:true,repelente:true,botiquin:true,mo:true,tickets:true,dobles:true,vida:true,miel:true,feebas:true,ivev:true,limite:true,topes:{},recordador:{tipo:'dinero',cantidad:ent(1,9999)},mochila:[{objeto:uno(OB),n:ent(1,50)},{objeto:'master-ball',n:3}].filter(x=>!['rare-candy','repel'].includes(x.objeto))}}; // v1.61
  if(HG)for(const k of ['miel','feebas'])delete e.reglas.parches_gba[k];
  if(e.frente)e.frente=azarFrente(e,e.frente,rnd,{libre:true,equiposFrente:e.manifiesto.lectura.equiposFrente}); // v1.62
  for(const t of e.tiendas){t.objetos=[...new Set(Array.from({length:ent(1,12)},()=>uno(OB)))];}
}
let r=R0,p=b; const SEC=['especies','movimientos','entrenadores','zonas','regalos','encuentros','maquinas','tutores','objetos_mapa','tiendas','evoluciones','frente'];
const norma=(k,x)=>{x=c(x);if(k==='tiendas')x.objetos=[...x.objetos].sort();if(k==='entrenadores')for(const m of x.equipo){m.crudo.forma=0;if(BW)m.crudo.extra=0;}if(BW&&k==='zonas')for(const m of x.metodos)for(const y of m.ranuras)if(y.crudo)y.crudo.forma=0;return x;}; // las MT van al final de la tienda; la forma original no vuelve si el Pokémon se cambió en la ROM de partida
const cmp=(e,q,t)=>{e=c(e);q=c(q);for(const k of SEC)for(const p of [e,q])if(p[k])p[k]=p[k].map(x=>norma(k,x));for(const k of SEC){if(!e[k])continue;const d=e[k].filter((x,i)=>JSON.stringify(x)!==JSON.stringify(q[k][i]));ok(!d.length&&e[k].length===q[k].length,`${t} ${k} ${d.length} ${d.length?JSON.stringify(d[0]).slice(0,300)+' <> '+JSON.stringify(q[k][e[k].indexOf(d[0])]).slice(0,300):''}`);}};
for(let v=1;v<=3;v++){const e=c(p);todo(e);const w=escribir(r,p,e);ok(!w.noAplicados.length,`vuelta ${v} no aplicados ${w.noAplicados.length} ${w.noAplicados.slice(0,4).join(' | ')}`);const q=await leer(w.rom);cmp(e,q,'vuelta '+v);r=w.rom;p=q;if(v===3)fs.writeFileSync(HG?`/tmp/todopt_${b.manifiesto.codigo_juego}.nds`:'/tmp/todopt.nds',r);console.log('tamaño',r.length);}
{const e=c(p);for(const k of SEC)if(b[k])e[k]=c(b[k]);const w=escribir(r,p,e);ok(!w.noAplicados.length,'volver: '+w.noAplicados.slice(0,4).join(' | '));const q=await leer(w.rom);cmp(b,q,'volver');}
// Los 493 Pokémon y todos los niveles límite en cada combate fijo, errante e intercambio (HeartGold y SoulSilver: en barrido.mjs)
if(!HG&&!BW){const {leerEncuentros4,escribirEncuentros4}=await import('/home/claude/dex-universal/app/src/lib/rom/encuentros4.js');let mal=0;for(let n=1;n<=493;n+=1){const e=c(b);const id=b.especies.find(x=>x.numero===n&&!x.forma_de).id;const ot=b.especies.find(x=>x.numero===(n%493)+1&&!x.forma_de).id;for(const x of e.encuentros){if(x.tipo==='errante')continue;x.especie=id;if(x.nivel)x.nivel=[1,31,76,100][n%4];if(x.pide)x.pide=ot;}if(n%41&&![31,76,142,236,292].includes(n))continue;const w=escribir(R0,b,e);const q=await leer(w.rom);if(w.noAplicados.length||JSON.stringify(q.encuentros)!==JSON.stringify(e.encuentros)){mal++;console.log('mal con',id,w.noAplicados[0]??'');}}ok(!mal,'especies y niveles con número de orden');}
console.log('FALLOS',f);process.exit(f?1:0);
