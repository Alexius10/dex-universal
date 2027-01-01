// v1.51: pruebas al azar: receta, mejoras y cambios a mano al azar en cada juego; escribir, releer, comparar y segunda vuelta.
// uso: node fuzz.mjs <juego|todos> <n> [semilla inicial] [--huella fichero]
import {createHash} from 'node:crypto'; const HUELLA=process.argv.includes('--huella')?process.argv[process.argv.indexOf('--huella')+1]:null;
import fs from 'node:fs'; import crypto from 'node:crypto'; import {leer,escribir,cargar} from './base.mjs';
const L=(process.env.SRC??'/home/claude/dex-universal/app/src')+'/lib/';
const {calcularReceta}=await import(L+'receta.js'),{cargarFuentes}=await import(L+'actualizar.js'),{PERFILES,tramosDe}=await import(L+'dificultad.js'),{validar}=await import(L+'datos.js'),{avisosHack}=await import(L+'avisos.js');
const {verificarRom}=process.env.SRC?{}:await import(L+'verificarRom.js');
const ROMS={ss:'ds/ss.nds',cristal:'cr/Pokemon - Edicion Cristal (Spain).gbc',oro:'gs/oro.gbc',plata:'gs/plata.gbc',frlg:'fr/pkrofu.gba',vh:'vh.gba',e:'em/ind-pes.gba',rubi:'rs/rubi.gba',zafiro:'rs/zafiro.gba',am:'am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb',pt:'pt/platino_nointro.nds',hgss:'ds/hgss.nds',dia:'dp/diamante.nds',per:'dp/perla.nds',bw:'ds/nb/negro.nds',blanco:'ds/nb/blanco.nds',negro2:'ds/nb/negro2.nds',blanco2:'ds/nb/blanco2.nds'};
let VARIOS=null;try{VARIOS=(await import(L+'rom/variocolor.js')).VARIOS}catch{} // v2.03
const {conCombateReal:real=e=>e}=await import(L+'mejoras.js'); // v1.90
const {sinRepetidos4}=await import(L+'rom/zonas.js');
const fuentes=await cargarFuentes(async id=>cargar(id));
const gen=s=>{s=(s*7919+13)%2147483647;const f=()=>{s=(s*48271)%2147483647;return s/2147483647};for(let i=0;i<5;i++)f();return f};
const SEC=['especies','movimientos','entrenadores','zonas','regalos','objetos_mapa','tiendas','encuentros','maquinas','tutores','frente'];
const limpio=(s,x)=>{const y=structuredClone(x);delete y.crudo;if(s==='zonas')y.metodos?.forEach(m=>m.ranuras?.forEach(r=>{if(r.crudo)r.crudo.forma=0}));if(s==='entrenadores'){y.equipo?.forEach(m=>{delete m.crudo;delete m.iv});}for(const k of ['descripcion','descripcion_de','descripcion_cambio'])delete y[k];return y};
function comparar(R,l){const out=[];for(const s of SEC){const B=new Map((l[s]??[]).map(x=>[x.id,x]));for(const x of R[s]??[]){const y=B.get(x.id);if(!y){out.push([s,x.id,'falta']);continue}const a=limpio(s,x),b=limpio(s,y);for(const k of new Set([...Object.keys(a),...Object.keys(b)]))if(JSON.stringify(a[k])!==JSON.stringify(b[k]))out.push([s,x.id,k,JSON.stringify(a[k])?.slice(0,260),JSON.stringify(b[k])?.slice(0,260)])}}return out}
function cambios(b,rnd,g){
  const si=p=>rnd()<p, uno=a=>a[Math.floor(rnd()*a.length)], ent=(a,z)=>a+Math.floor(rnd()*(z-a+1)); const jb=b.manifiesto.juego_base;
  const reglas=structuredClone(b.reglas); const G3=['frlg','e','rs'].includes(jb),G2=['cristal','oro-plata'].includes(jb);
  if(G3||G2){ if(si(.5)) reglas.categoria_dano='por_movimiento';
    const p={}; for(const k of G3?['tickets','texto','mt','obediencia','caramelo','repelente','botiquin','correr','mo','dobles','limite',...(jb==='e'?['tutores']:jb==='frlg'?['evonac','ivev']:[]),...(jb==='e'||jb==='rs'?['ivev']:[])]:['texto','mt','obediencia','caramelo','repelente','botiquin','correr','mo','limite',...(jb==='cristal'?['gsball']:[])]) if(si(.5)) p[k]=true;
    if(p.limite) p.topes={}; if(si(.5)){const t=uno(['gratis','dinero','objeto']);p.recordador=t==='gratis'?{tipo:t}:t==='dinero'?{tipo:t,cantidad:ent(1,9999)}:{tipo:t,objeto:uno(b.objetos.filter(o=>o.precio>0&&o.bolsillo==='objetos'&&!/^objeto-|mail$/.test(o.id))).id}}
    if(Object.keys(p).length) {const kk=G3?'parches_gba':'parches_cristal',bb=b.reglas[kk]??{};reglas[kk]={...p,...Object.fromEntries(Object.entries(bb).filter(([,v])=>v))}; if(reglas[kk].limite)reglas[kk].topes={}} }
  if((jb==='pt'||jb==='dp')&&si(.7)){const p={...(b.reglas.parches_gba??{})};for(const k of ['texto','mt','obediencia','caramelo','repelente','botiquin','mo','tickets','dobles','limite','vida','miel','feebas','ivev'])if(si(.5))p[k]=true;if(p.limite)p.topes={};if(si(.5))p.recordador=si(.5)?{tipo:'dinero',cantidad:1+Math.floor(si.length*900+Math.random()*0)}:{tipo:'objeto',objeto:'pearl'};if(si(.5)){const L=b.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^hm/.test(o.id)&&!['rare-candy','repel'].includes(o.id)).filter(()=>si(.03)).slice(0,12);if(L.length)p.mochila=L.map(o=>({objeto:o.id,n:si(.5)?1:7}))}if(Object.keys(p).length)reglas.parches_gba=p}
  if(jb==='hgss'&&si(.7)){const p={...(b.reglas.parches_gba??{})};for(const k of ['texto','mt','obediencia','caramelo','mo','dobles','vida','repelente','limite','botiquin','ivev','tickets'])if(si(.5))p[k]=true;if(si(.5))p.recordador??=si(.5)?{tipo:'gratis'}:{tipo:'dinero',cantidad:500};if(p.limite)p.topes={};if(si(.5)){const L=b.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^hm/.test(o.id)&&!['rare-candy','repel'].includes(o.id)).filter(()=>si(.03)).slice(0,12);if(L.length)p.mochila=L.map(o=>({objeto:o.id,n:si(.5)?1:7}))}if(Object.keys(p).length)reglas.parches_gba=p}/* v1.77 */
  if(jb==='bw'&&si(.7)){const p={...(b.reglas.parches_gba??{})};for(const k of ['texto','obediencia','caramelo','mo','repelente','limite','sinTriples','sinDobles','botiquin','ivev','tickets'])if(si(.5))p[k]=true;if(si(.5))p.recordador??=uno([{tipo:'gratis'},{tipo:'dinero',cantidad:ent(1,65535)},{tipo:'objeto',objeto:uno(['heart-scale','pearl','nugget'])}]);if(p.limite)p.topes={};if(si(.5)){const L=b.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^hm/.test(o.id)&&!['rare-candy','repel'].includes(o.id)).filter(()=>si(.03)).slice(0,12);if(L.length)p.mochila=L.map(o=>({objeto:o.id,n:si(.5)||/^tm/.test(o.id)?1:7}))}if(Object.keys(p).length)reglas.parches_gba=p}/* v1.89 */
  if(jb==='b2w2'&&si(.7)){const p={...(b.reglas.parches_gba??{})};for(const k of ['texto','obediencia','caramelo','mo','repelente','limite','sinTriples','sinDobles','botiquin','ivev','reto','claves'])if(si(.5))p[k]=true;if(si(.5))p.recordador??=uno([{tipo:'gratis'},{tipo:'dinero',cantidad:ent(1,65535)},{tipo:'objeto',objeto:uno(['heart-scale','pearl','nugget'])}]);if(p.limite)p.topes={};if(si(.5)){const L=b.objetos.filter(o=>o.bolsillo&&o.bolsillo!=='clave'&&!/^hm/.test(o.id)&&!['rare-candy','repel'].includes(o.id)).filter(()=>si(.03)).slice(0,12);if(L.length)p.mochila=L.map(o=>({objeto:o.id,n:si(.5)||/^tm/.test(o.id)?1:7}))}if(Object.keys(p).length)reglas.parches_gba=p}/* v2.01 */
  if(VARIOS&&jb!=='amarillo'&&jb!=='am'&&si(.6)){const kk=G2?'parches_cristal':'parches_gba',x={...(reglas[kk]??b.reglas[kk]??{})};x.variocolor=uno(VARIOS);if(G2){x.limite??=false;x.topes??={};}reglas[kk]=x} // v2.03
  const receta={}; const pf=uno(['normal','dificil','muy_dificil'].filter(k=>PERFILES[k]));
  if(si(.4)) receta.regulacion={movs:{campos:null},esp:{campos:null,soloAnadir:si(.5)}};
  if(si(.6)) {const a=receta.aleatorio={v:2,semilla:ent(0,1e6)};for(const k of ['salv','ent','reg','enc','mts','tut','hab','objs','movs','todos','libre'])if(si(.5)&&(k!=='mts'&&k!=='tut'||G2||G3||jb==='pt'||jb==='dp'||jb==='bw'&&k==='mts'||jb==='b2w2'))a[k]=true;if(jb==='bw'&&si(.5))a.frente=true;a.modoSalv=uno(['zona','global','hueco']);a.modoIni=uno(['parecida','tres_fases','trio','libre']);if(si(.5))a.fre=uno(['libre','parecida']);if(si(.4)){a.suelo=uno(['libre','parecido']);a.sinRevivir=si(.3)}a.habCada=si(.5);/* v2.02 */if(a.mts&&si(.5))a.mts='libre';if(si(.5)){a.tiendas=uno(['libre','parecido']);if(si(.5))a.tiendasTodo=true}if(si(.5))a.leg=['men','may','sin'].filter(()=>si(.6));if(a.enc&&si(.3))a.legFijos='normal';}
  if(si(.4)) receta.evo=true;
  if(si(.6)) receta.dificultad={porcentaje:ent(0,60),evolucionar:si(.7),modo:uno(['tramos','sencillo','no']),semilla:ent(0,999),jefes:PERFILES[pf].jefes??PERFILES.dificil.jefes};
  const {R}=calcularReceta(b,receta,fuentes,reglas); R.reglas={...(R.reglas??{}),...reglas};
  if(reglas.categoria_dano==='por_movimiento'){const c=x=>['fuego','fire','water','grass','electric','ice','psychic','dragon','dark'].includes(x.tipo)?'especial':'fisico';R.movimientos=R.movimientos.map(m=>m.categoria||!(m.potencia>0)&&m.categoria==='estado'?m:{...m,categoria:c(m)})}
  // a mano
  const movs=b.movimientos.map(m=>m.id), esp=b.especies.filter(e=>!e.forma_de&&e.id!=='unown').map(e=>e.id), tipos=b.tipos.map(t=>t.id), obj=b.objetos.filter(o=>o.precio>0&&o.bolsillo==='objetos'&&!/^objeto-|mail$/.test(o.id)).map(o=>o.id);
  const N=(s,p,f)=>{R[s]=(R[s]??[]).map(x=>{if(!si(p))return x;const y=structuredClone(x);return f(y)??y})}; const den=uno([0,.03,.15]);
  if(den){
  N('especies',den,e=>{for(const k of Object.keys(e.stats))if(si(.3))e.stats[k]=ent(1,255);if(si(.4))e.tipos=[uno(tipos),...(si(.5)?[uno(tipos)]:[])].filter((t,i,a)=>a.indexOf(t)===i);if(si(.3))e.ratio_captura=ent(1,255);
    if(e.aprendizaje?.nivel&&si(.4)){const n=ent(1,18);const l=[];const u=new Set();while(l.length<n){const m=uno(movs);if(!u.has(m)){u.add(m);l.push([l.length?ent(2,100):1,m])}}l.sort((a,c)=>a[0]-c[0]);e.aprendizaje.nivel=l}
    if(si(.3)&&e.evoluciones?.length)e.evoluciones[0]={a:uno(esp),metodo:'subir_nivel',condiciones:{nivel_minimo:ent(2,99)}}; else if(si(.1))e.evoluciones=[];});
  N('movimientos',den,m=>{if(m.potencia>1)m.potencia=ent(2,250);if(si(.4))m.pp=ent(1,jb==='pt'||jb==='dp'||G3?64:8)*(G3?1:5);if(m.pp>(G3?64:40))m.pp=40;if(m.precision&&si(.4))m.precision=ent(30,100);if(si(.3)&&m.id!=='struggle')m.tipo=uno(tipos)});
  N('entrenadores',den,t=>{if(!t.equipo?.length||t.sin_uso)return;for(const m of t.equipo){if(si(.5))m.especie=uno(esp);if(si(.5))m.nivel=ent(1,100)}if(si(.4)&&t.equipo.length<6)t.equipo.push({...structuredClone(t.equipo[0]),especie:uno(esp),nivel:ent(1,100)});t.n_pokemon=t.equipo.length;if((jb==='bw'||jb==='b2w2')&&si(.4)&&t.combate)t.combate=uno(['individual',...(t.equipo.length>1?['doble']:[]),...(t.equipo.length>2?['triple']:[]),...(t.equipo.length>3?['rotatorio']:[])]);});
  N('zonas',den,z=>{for(const m of z.metodos)if(m.hueco_hora==null)for(const r of m.ranuras)if(r.especie&&si(.3)){r.especie=uno(esp);}});
  N('objetos_mapa',den,o=>{if(!o.fijo||o.precio!=null)o.objeto=uno(obj);if(o.precio!=null&&si(.7))o.precio=ent(1,65535)}); N('tiendas',den,t=>{if(t.objetos)t.objetos=[...new Set([...Array(ent(1,Math.min(13,t.max??13)))].map(()=>uno(obj)))]});
  N('regalos',den,r=>{r.especie=uno(esp);if(!r.huevo&&!r.sin_nivel)r.nivel=ent(2,99)}); for(const k of new Set((R.regalos??[]).map(r=>r.nivel_comun).filter(Boolean))){const g1=R.regalos?.filter(r=>r.nivel_comun===k);g1?.forEach(r=>r.nivel=g1[0].nivel)}
  if(jb==='b2w2'){ // v2.01
  N('encuentros',den,x=>{if(x.tipo==='intercambio'){x.especie=uno(esp);if(x.pide)x.pide=uno(esp)}else{x.especie=uno(esp);if(x.nivel)x.nivel=ent(5,90)}});
  N('frente',den/10,x=>{x.especie=uno(esp);x.movimientos=[uno(movs.filter(m=>m!=='struggle')),null,null,null];x.naturaleza=uno(['adamant','timid','quirky'])});
  }
  }
  return {R,receta,reglas,den};
}
const [,,cual='todos',n='10',ini='1']=process.argv; const sinSitio=(w,t)=>w.noAplicados.some(a=>{const m=a.match(/^(.+): no queda espacio libre en el banco/);return m&&t.startsWith('Pokémon: '+m[1]+' (')});/* v2.02: Amarillo: la app lo avisa y ese Pokémon se queda como estaba */ const hu=[]; let mal=0; const vistos=new Map();
for(const g of cual==='todos'?Object.keys(ROMS).filter(x=>!/2$/.test(x)):cual.split(',')){
  const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/'+ROMS[g])), b0=await leer(r0); hu.push(g+' lectura '+crypto.createHash('md5').update(JSON.stringify(b0)).digest('hex'));
  let na=0,c=0,nv=0;
  for(let s=+ini;s<+ini+ +n;s++){ let r=r0,b=b0;
    for(const vuelta of [1,2]){ globalThis.gc?.(); const rnd=gen(s*10+vuelta); let x,w,l;
      try{ x=cambios(b,rnd,g); w=escribir(r,b,x.R); if(!(w.rom instanceof Uint8Array))w.rom=new Uint8Array(w.rom); globalThis.gc?.(); l=await leer(w.rom); avisosHack(l,b); }catch(e){mal++;console.log('EXCEPCIÓN',g,s,vuelta,e.stack.split('\n').slice(0,4).join(' | '));break}
      if(HUELLA)fs.appendFileSync(HUELLA,`${g} ${s} ${vuelta} ${createHash('sha1').update(w.rom).digest('hex')} ${createHash('sha1').update(JSON.stringify([w.cambios,w.noAplicados])).digest('hex')}\n`);
      na+=w.noAplicados.length; c++; if(verificarRom){const f=verificarRom(b,{...b,...x.R,reglas:x.reglas},l);nv+=f.total;for(const [q,z] of [['VERIF mal',f.mal],['VERIF extra',f.extra]])for(const t of z){if(sinSitio(w,t))continue;const cl=g+' '+q+' '+t.replace(/^([^:]*): .*(\(.*\))$/,'$1 $2');const k=vistos.get(cl)??{n:0,ej:[s,vuelta,t,w.noAplicados.slice(0,3)]};k.n++;vistos.set(cl,k)}}
      if(['pt','dp'].includes(b.manifiesto.juego_base))for(const z of x.R.zonas??[])z.metodos=sinRepetidos4(z.metodos);/* v1.76: la misma regla exacta que usa el lector */
      if(w.noAplicados.some(t=>/^(Frente|Metro) Batalla: no se escribe\. .*se quedaría colgado buscando\.$/.test(t))){ /* protección: tiene que quedar el Frente de partida, sin tocar */
        if(JSON.stringify(l.frente)!==JSON.stringify(b.frente)){mal++;console.log('FRENTE A MEDIAS',g,s,vuelta)} x.R.frente=structuredClone(b.frente); for(const k of [...vistos.keys()])if(/VERIF mal (Frente|Metro) Batalla/.test(k)&&vistos.get(k).ej[0]===s&&vistos.get(k).ej[1]===vuelta)vistos.delete(k); }
      const d=comparar({...x.R,entrenadores:real(x.R.entrenadores,b.entrenadores,x.R.reglas,b.reglas)},l), txt=w.noAplicados.join('\n');
      const v=validar(l); if(v.errores.length){mal++;console.log('VALIDAR',g,s,vuelta,v.errores.slice(0,3))}
      for(const q of d){if(q[0]==='especies'&&sinSitio(w,'Pokémon: '+(x.R.especies.find(e=>e.id===q[1])?.nombre??'')+' ('))continue;if(q[2]==='categoria'&&q[3]==='"estado"')continue;if(q[0]==='tiendas'&&/^(fr|em|rs)/.test(q[1])&&(q[2]==='falta'||q[2]==='nombre'))continue;/* 3.ª gen: una tienda que crece cambia de sitio y de id; en las demás sí cuenta (v1.75) */const clave=g+' '+q[0]+'.'+q[2];const k=vistos.get(clave)??{n:0,ej:null};k.n++;k.ej??=[s,vuelta,...q,'| no aplicados:',w.noAplicados.slice(0,3)];vistos.set(clave,k)}
      for(const t of w.noAplicados){const clave=g+' NA '+t.replace(/\d+/g,'#').replace(/^[^:]{0,25}: movimientos por/,'X: movimientos por').replace(/«[^»]*»/g,'«»').slice(0,110);const k=vistos.get(clave)??{n:0,ej:[s,vuelta,t]};k.n++;vistos.set(clave,k)}
      const pk=k=>{const y={...(k??{})};delete y.topes;delete y.final;return JSON.stringify(Object.keys(y).filter(z=>y[z]).sort().map(z=>[z,y[z]]))}; for(const k of ['parches_gba','parches_cristal']){const A=x.reglas[k],B=l.reglas[k];if(pk(A)!==pk(B)&&vuelta===1){const cl=g+' reglas '+k;const q=vistos.get(cl)??{n:0,ej:[s,pk(A),pk(B),w.noAplicados.slice(0,3)]};q.n++;vistos.set(cl,q)}}
      if((x.reglas.categoria_dano??'')!==(l.reglas.categoria_dano??'')&&vuelta===1)console.log('DIVISIÓN',g,s,x.reglas.categoria_dano,l.reglas.categoria_dano,w.noAplicados.slice(0,2));
      hu.push(`${g} ${s} ${vuelta} `+crypto.createHash('md5').update(w.rom).digest('hex')); if(process.env.GUARDAR)fs.writeFileSync(`/tmp/fz/${g}_${s}_${vuelta}.${/gba/.test(ROMS[g])?'gba':/nds/.test(ROMS[g])?'nds':'gbc'}`,w.rom);
      r=w.rom; b=l; w=null; } }
  console.log('·',g,c,'ROM; no aplicados',na,'; cambios verificados',nv);
}
for(const [k,v] of vistos) console.log(v.n+'×',k,JSON.stringify(v.ej).slice(0,900));
if(process.env.HUELLA) fs.writeFileSync(process.env.HUELLA,hu.join('\n')); console.log('fallos',mal);
process.exitCode=mal||[...vistos.keys()].some(k=>!/ NA /.test(k))?1:0; // v1.75: antes, una diferencia al releer solo se escribía y la batería la daba por buena
