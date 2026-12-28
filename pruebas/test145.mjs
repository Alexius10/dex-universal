// v1.81: objetos de evento y Hack rápido en HeartGold y SoulSilver
import fs from 'node:fs'; import {leer,escribir} from './base.mjs'; const L='/home/claude/dex-universal/app/src/lib/';
const {calcularHackRapido,recetaDeRapido}=await import(L+'hackRapido.js'),{calcularReceta}=await import(L+'receta.js'),{crearCodigo,leerCodigo,claveJuego}=await import(L+'codigoRapido.js'),{verificarRom}=await import(L+'verificarRom.js'),{obtenibles}=await import(L+'obtenibles.js'),{MEJORAS_HG}=await import(L+'mejoras.js');
let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);mal+=!c}; const g=process.argv[2],s=g==='ss';
const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${g}.nds`)),b=await leer(r), id=`hgss-fijo-${s?'groudon':'kyogre'}`;
const hacer=(r,b,f)=>{const R=structuredClone(b);f(R);const w=escribir(r,b,R);return {R,w,rom:new Uint8Array(w.rom)}};
{ const x=hacer(r,b,R=>{R.reglas.parches_gba={tickets:true}}),l=await leer(x.rom),v=verificarRom(b,x.R,l);
  ok(!x.w.noAplicados.length&&l.reglas.parches_gba?.tickets===true&&Object.keys(l.reglas.parches_gba).length===1,g+' objetos de evento: escritos y releídos, sin mochila a la vista'); ok(!v.mal.length&&!v.extra.length,g+' nada más cambia '+v.mal.concat(v.extra).slice(0,2));
  const y=hacer(x.rom,l,R=>{R.encuentros.find(e=>e.id===id).especie='snorlax'}); ok(!y.w.noAplicados.length&&y.w.cambios.some(c=>/Rayquaza.*Snorlax/.test(c)),g+' al cambiar el de la torre en un hack ya hecho, cambia también quién abre Rayquaza');
  const l2=await leer(y.rom),z=hacer(y.rom,l2,R=>{R.encuentros.find(e=>e.id===id).especie=s?'groudon':'kyogre'}); ok(!z.w.noAplicados.length,g+' y se puede volver atrás');
  const o=obtenibles(x.R); ok(o.get(s?'latias':'latios').otro.some(t=>/Misticristal/.test(t))&&o.get('rayquaza').otro.some(t=>/llevando a (Kyogre|Groudon)/.test(t)),g+' ¿qué se puede conseguir?: ya no son de evento');
  ok(!obtenibles(b).get('rayquaza').otro.length&&obtenibles(b).get('rayquaza').evento.length===1,g+' sin la mejora, siguen siendo de evento'); }
{ const k=claveJuego(b.manifiesto); ok(k===(s?'soulsilver':'heartgold'),g+' clave '+k); const mejoras=Object.fromEntries(['limite','caramelo','repelente','correr','mt','texto','obediencia','botiquin','mo','recordador','tickets','dobles','evonac','vida','miel','feebas','ivev'].map(m=>[m,MEJORAS_HG.includes(m)]));
  const o={regMov:false,regEsp:false,salv:true,ent:true,evo:true,hab:true,habCada:true,suelo:true,variedad:true,perfil:'dificil',semilla:4242,mejoras}, cod=crearCodigo(k,o),d=leerCodigo(cod);
  ok(cod.startsWith(s?'FR1-S-':'FR1-H-')&&d.juego===k&&MEJORAS_HG.every(m=>d.o.mejoras[m])&&!d.o.mejoras.miel&&!d.o.mejoras.correr,g+' código '+cod);
  const h=calcularHackRapido(b,b,null,o); ok(MEJORAS_HG.every(m=>h.reglas.parches_gba[m])&&Object.keys(h.reglas.parches_gba).every(m=>MEJORAS_HG.includes(m)||m==='topes'),g+' las 13 mejoras y ninguna de otro juego'); ok(/objetos de evento/.test(h.resumen.join()),g+' resumen: '+h.resumen.at(-1));
  const viaReceta=q=>{const p=calcularReceta(b,recetaDeRapido(q),null,b.reglas).R; return p}, dos=[viaReceta(o),viaReceta({...d.o,semilla:d.o.semilla})]; ok(JSON.stringify(dos[0])===JSON.stringify(dos[1]),g+' el código da el mismo hack');
  const R={...b,...h.porSeccion,reglas:{...b.reglas,...h.reglas}},w=escribir(r,b,R),l=await leer(new Uint8Array(w.rom)),v=verificarRom(b,R,l); ok(!w.noAplicados.length,g+' Hack rápido escrito '+w.noAplicados.slice(0,3)); ok(!v.mal.length&&!v.extra.length,g+' y releído '+v.mal.concat(v.extra).slice(0,3));
  if(process.argv[3])fs.writeFileSync(process.argv[3],w.rom); }
console.log('fallos',mal); process.exitCode=mal?1:0;
