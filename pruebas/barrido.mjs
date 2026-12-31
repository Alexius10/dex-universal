// v1.75: barrido completo: cada especie en cada regalo, combate fijo, intercambio e inicial; cada objeto en cada sitio y tienda. Escribe, relee y compara.
// uso: node barrido.mjs <rom> [paso] [desde]   (paso 1 = todas las especies)
import fs from 'node:fs'; import {leer,escribir} from './base.mjs';
const [,,f,paso='1',des='0']=process.argv, r=new Uint8Array(fs.readFileSync(f)), b=await leer(r); const jb=b.manifiesto.juego_base;
const esp=b.especies.filter(e=>!e.forma_de&&e.id!=='unown'&&e.id!=='egg').map(e=>e.id), obj=b.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^(hm|objeto-)/.test(o.id)).map(o=>o.id), tnd=b.objetos.filter(o=>o.precio>0&&o.bolsillo==='objetos'&&!/^objeto-|mail$/.test(o.id)).map(o=>o.id);
const vistos=new Map(), S=['regalos','encuentros','objetos_mapa','tiendas','entrenadores','zonas','especies','movimientos']; const fr=o=>JSON.stringify(o,(k,v)=>k==='crudo'?undefined:v);
const apunta=(k,e)=>{const v=vistos.get(k)??{n:0,e};v.n++;vistos.set(k,v)}; let nv=0;
for(let k=+des%+paso;k<esp.length;k+=+paso) for(const modo of ['rota','igual']){
  if(modo==='igual'&&jb==='hgss')continue; // en Oak y los Casinos no se admiten iguales
  const x=structuredClone(b), n=2+k%98;
  x.regalos.forEach((g,i)=>{ g.especie=esp[modo==='rota'?(k+i*7)%esp.length:k]; if(!g.huevo&&!g.sin_nivel)g.nivel=g.nivel_comun?n:2+(k+i)%98; });
  (x.encuentros??[]).forEach((g,i)=>{ if(g.tipo==='concurso'||modo==='igual'&&/errante|casino/.test(g.id))return; if(g.especie)g.especie=esp[modo==='rota'?(k+i*7+3)%esp.length:k]; if(g.pide)g.pide=esp[(k+i*5+1)%esp.length]; if(g.nivel>=2)g.nivel=2+(k+(/errante/.test(g.id)?0:i*3))%98; });
  if(modo==='rota'){ (x.objetos_mapa??[]).forEach((o,i)=>{if(!o.fijo)o.objeto=obj[(k+i)%obj.length]}); (x.tiendas??[]).forEach((t,i)=>{if(t.objetos)t.objetos=t.objetos.map((_,j)=>tnd[(k+i*3+j)%tnd.length]).filter((v,q,a)=>a.indexOf(v)===q)}); }
  let w,l; try{ w=escribir(r,b,x); if(!(w.rom instanceof Uint8Array))w.rom=new Uint8Array(w.rom); l=await leer(w.rom); }catch(e){ apunta('EXCEPCIÓN '+e.message.slice(0,150),[esp[k],modo]); continue; }
  w.rom=null; if(b.manifiesto.juego_base.length<5||r.length>4e8){await new Promise(r=>setTimeout(r,5));globalThis.gc?.();} const quito=new Set(w.noAplicados.map(t=>t.split(':')[0]));
  for(const t of w.noAplicados) apunta('NA '+t.replace(/\d+/g,'#').slice(0,130),[esp[k],modo]);
  for(const s of S){ const m=new Map((l[s]??[]).map(e=>[e.id,e])); if((l[s]??[]).length!==(x[s]??[]).length) apunta(s+' cantidad',[esp[k],modo,x[s]?.length,l[s]?.length]);
    for(const e of x[s]??[]){ const y=m.get(e.id); nv++; if(!y){apunta(s+' falta '+e.id,[esp[k],modo]);continue} if(quito.has(e.nombre)||quito.has(e.lugar))continue;
      for(const c of Object.keys(e)) if(fr(e[c])!==fr(y[c])&&c!=='crudo') apunta(`${s}.${c}`,[esp[k],modo,e.id,fr(e[c])?.slice(0,90),fr(y[c])?.slice(0,90)]); } }
}
const mal=[...vistos.keys()].filter(k=>!k.startsWith('NA ')).length; for(const [k,v] of vistos) console.log(v.n+'×',k,JSON.stringify(v.e)); console.log(f.split('/').pop(),'comparaciones',nv,'FALLOS',mal); process.exit(mal?1:0);
