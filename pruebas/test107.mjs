// v1.56: Platino: combates fijos, errantes, intercambios, árboles de miel y salvajes con condiciones
import fs from 'node:fs'; import {leer,escribir,L} from './base.mjs'; const {narc,abrirNDS,textosGen4}=await import(L+'rom/nds.js');
let f=0; const ok=(c,t)=>{console.log(c?'ok ':'FALLO',t); if(!c) f++;}; const c=x=>structuredClone(x);
const R0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')),b=await leer(R0);
for(const x of b.encuentros) console.log(x.id,x.tipo,x.especie,x.nivel??'',x.pide??'');
ok(b.encuentros.length===26,'17 fijos, 5 errantes y 4 intercambios: '+b.encuentros.length);
const sue=b.zonas.filter(z=>z.indice>=1000); console.log(sue.map(z=>z.nombre+' '+z.metodos.map(m=>m.ranuras.map(r=>r.especie).join(',')).join(' / ')).join('\n')); ok(sue.length===4,'4 listas sueltas');
const cu={};for(const z of b.zonas)for(const m of z.metodos)cu[m.clave]=(cu[m.clave]??0)+1;console.log(cu);
ok(Buffer.compare(Buffer.from(escribir(R0,b,c(b)).rom),Buffer.from(R0))===0,'sin cambios = idéntica');
const dif=(x,y,s)=>{const r=[];x[s].forEach((v,i)=>{if(JSON.stringify(v)!==JSON.stringify(y[s][i]))r.push(v.id+' '+JSON.stringify(v).slice(0,600)+' <> '+JSON.stringify(y[s][i]).slice(0,600));});return r;};
const mira=async(r0,b0,m,t)=>{const e=c(b0);m(e);const r=escribir(r0,b0,e);ok(!r.noAplicados.length,t+': aplicado '+r.noAplicados.slice(0,3).join(' '));const p=await leer(r.rom);for(const s of ['encuentros','zonas','especies','tiendas','regalos','entrenadores','tutores']){const d=dif(e,p,s);ok(!d.length&&p[s].length===e[s].length,t+': '+s+' '+(d[0]??''));}return{r:r.rom,p,e};};
const X=(e,i)=>e.encuentros.find(x=>x.id===i),Z=(e,i,k)=>e.zonas.find(z=>z.indice===i).metodos.find(m=>!k||m.clave===k);
const A=await mira(R0,b,e=>{const l=b.especies.filter(s=>!s.forma_de).map(s=>s.id);e.encuentros.forEach((x,i)=>{x.especie=l[i*13+3];if(x.nivel)x.nivel=2+i*3;if(x.pide)x.pide=l[i*9+100];});Z(e,1000,'miel_raro').ranuras[2].especie='bulbasaur';Z(e,1001).ranuras[0].especie='dratini';Z(e,1002).ranuras[15].especie='mew';Z(e,1003,'pantano_nacional').ranuras[31].especie='lugia';
 for(const k of ['enjambre','radar','gba_rubi','gba_verde_hoja'])e.zonas.find(z=>z.metodos.some(m=>m.clave===k)).metodos.find(m=>m.clave===k).ranuras[1].especie='celebi';},'A todo'); fs.writeFileSync('/tmp/pt107a.nds',A.r);
await mira(A.r,A.p,e=>{for(const x of e.encuentros){const o=X(b,x.id);Object.assign(x,{especie:o.especie});if(o.nivel)x.nivel=o.nivel;if(o.pide)x.pide=o.pide;}},'B volver al original sobre A');
await mira(A.r,A.p,e=>{X(e,'pt-errante-zapdos').nivel=7;X(e,'pt-errante-zapdos').especie='pidgey';},'C errante sobre A');
const T=async(r,k)=>textosGen4(narc(await(await abrirNDS(async(o,l)=>r.subarray(o,o+l))).archivo('msgdata/pl_msg.narc'))[k]);
for(const k of [74,97,180,643,370]){const x=await T(A.r,k),y=await T(R0,k);x.forEach((v,i)=>{if(v!==y[i])console.log(k,i,JSON.stringify(v));});}
{const e=c(b);X(e,'pt-errante-zapdos').especie='moltres';ok(escribir(R0,b,e).noAplicados.length===1,'dos errantes iguales: rechazado');}
{const e=c(b);X(e,'pt-trato-foppa').especie='finneon';ok(escribir(R0,b,e).noAplicados.length===1,'dar lo mismo que piden: rechazado');}
// Una zona donde el Pokéradar repite la hierba: la sigue al cambiarla
{const {leerZona4}=await import(L+'rom/zonas.js');const e=c(b),z=e.zonas.find(z=>z.indice<1000&&z.metodos[0].clave==='hierba'&&!z.metodos.some(m=>/radar|enjambre|gba/.test(m.clave)));z.metodos[0].ranuras.forEach(r=>{r.especie='mudkip';});const r=escribir(R0,b,e).rom;const d=narc(await(await abrirNDS(async(o,l)=>r.subarray(o,o+l))).archivo('fielddata/encountdata/pl_enc_data.narc'))[z.indice];const q=o=>d[o]|d[o+1]<<8;ok([100,104,124,128,132,136,164,168,172,196,200].every(o=>q(o)===258),'las ranuras ocultas siguen a la hierba');}
// Errante que también sale salvaje sin tocar los errantes
{const e=c(b);e.zonas[0].metodos[0].ranuras[0].especie='mesprit';const r=escribir(R0,b,e),r2=await leer(r.rom);ok(!r.noAplicados.length&&!dif(e,r2,'encuentros').length&&!dif(e,r2,'zonas').length,'Mesprit salvaje: '+r.noAplicados);const o=await(await abrirNDS(async(a,l)=>r.rom.subarray(a,a+l)));const v=await o.overlay((await o.overlays()).find(x=>x.id===6));ok(Buffer.from(v).includes(Buffer.from('013cedd50027381cf8bd','hex')),'parche por ejemplar puesto');}
console.log('FALLOS',f); process.exit(f?1:0);
