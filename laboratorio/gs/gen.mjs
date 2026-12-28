import {rom,leer,escribir} from '/home/claude/gs/base.mjs'; import fs from 'node:fs';
const v=process.argv[2]??'oro', r=rom(v), b=await leer(r), e=structuredClone(b);
const obj=n=>b.objetos.find(x=>x.nombre.toLowerCase()===n.toLowerCase())?.id??(()=>{throw n})();
for(const m of e.zonas.find(x=>x.nombre==='Ruta 29').metodos) for(const q of m.ranuras){q.especie='larvitar';q.nivel_min=q.nivel_max=3}
e.regalos.forEach((g,i)=>{g.especie=['dratini','dratini','dratini','lapras','mew','porygon'][i]; g.nivel=[30,30,30,5,33,44][i]; if(!g.huevo)g.objeto=obj('Restos')});
for(const x of e.objetos_mapa) if(/Ruta 29\b/.test(x.lugar)) x.objeto=obj('Pepita');
for(const t of e.tiendas.slice(0,2)) t.objetos=[obj('Pepita'),...['Superpoción','Ultra Ball','Revivir'].map(n=>{try{return obj(n)}catch{return obj('Poción')}}),...t.objetos].slice(0,8);
const E=id=>e.encuentros.find(x=>x.id===id), P=(id,s,n)=>{const x=E(id);x.especie=s;if(n)x.nivel=n};
P('cr-fijo-sudowoodo','snorlax',21);P('cr-fijo-hooh','mewtwo',55);P('cr-fijo-lugia','articuno',56);P('cr-casino-abra','houndour',11);P('cr-casino-'+(v==='oro'?'ekans':'sandshrew'),'magmar',12);P('cr-casino-dratini','scizor',13);
P('cr-casino-mrmime','tyranitar',14);P('cr-errante-1','moltres',41);P('cr-errante-2','zapdos',41);P('cr-errante-3','celebi',41); const q=E('cr-intercambio-1'); q.pide='pidgey'; q.especie='togetic';
for(const m of e.zonas.find(z=>z.id==='cr-arbol-2').metodos) for(const q of m.ranuras){q.especie='chansey';q.nivel_min=q.nivel_max=9}
if(process.argv[3]==='tras') e.entrenadores.forEach((t,i)=>{if(i>430)return; t.con_movimientos=true; const q=t.equipo[0]; t.equipo=[...Array(i<250?4:3)].map((_,k)=>({...q,nivel:Math.min(100,q.nivel+k),especie:b.especies[(i*7+k*31)%200].id,movimientos:['tackle','surf','cut']}))});
else e.entrenadores.forEach(t=>{t.equipo[0]={...t.equipo[0],especie:'magikarp',nivel:Math.min(100,t.equipo[0].nivel+1)}});
e.reglas.jefes_cristal={ia:true,curas:true};
const s=escribir(r,b,e); console.log(s.noAplicados,s.cambios.length); fs.writeFileSync(`/tmp/gs/${v}${process.argv[3]??''}.gbc`,s.rom); fs.writeFileSync(`/tmp/gs/${v}${process.argv[3]??''}.json`,JSON.stringify(e.entrenadores.map(t=>({c:t.crudo.clase,n:t.crudo.n,nom:t.nombre,e:t.equipo.map(m=>[b.especies.find(x=>x.id===m.especie).numero,m.nivel])}))));
