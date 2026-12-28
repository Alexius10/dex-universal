// v1.60: comprobación tras generar en uso normal (sin falsas alarmas) y tutores que sobreviven a la Regulación. uso: node test113.mjs <juego>
import fs from 'node:fs'; let fallos=0; const cual=process.argv[2]; import {leer,escribir,cargar} from '/home/claude/pruebas/base.mjs'; const L='/home/claude/dex-universal/app/src/lib/';
const {verificarRom}=await import(L+'verificarRom.js'),{calcularReceta}=await import(L+'receta.js'),{cargarFuentes}=await import(L+'actualizar.js'),{PERFILES}=await import(L+'dificultad.js'); const F=await cargarFuentes(async id=>cargar(id));
for(const [g,r] of Object.entries({am:'am/Pokemon - Edicion Amarilla - Edicion Especial Pikachu (Spain) (GBC,SGB Enhanced).gb',cristal:'cr/Pokemon - Edicion Cristal (Spain).gbc',oro:'gs/oro.gbc',frlg:'fr/pkrofu.gba',e:'em/ind-pes.gba',rubi:'rs/rubi.gba',pt:'pt/platino_nointro.nds',dia:'dp/diamante.nds',per:'dp/perla.nds',hgss:'ds/hgss.nds',ss:'ds/ss.nds',bw:'ds/bw.nds',b2w2:'ds/b2w2.nds'})){
if(g!==cual)continue;
 const rom=new Uint8Array(fs.readFileSync('/home/claude/roms/'+r)),b=await leer(rom);
 for(const [n,rec] of Object.entries({nada:{},regul:{regulacion:{movs:{campos:null},esp:{campos:null}}},evo:{evo:true},azar:{aleatorio:{v:2,semilla:7,salv:true,ent:true,reg:true,movs:true,hab:true,enc:true,modoSalv:'zona',modoIni:'parecida'}},dif:{dificultad:{porcentaje:20,evolucionar:true,modo:'tramos',semilla:3,jefes:PERFILES.dificil.jefes}}})){
  const x=calcularReceta(b,rec,F,structuredClone(b.reglas)), e={...b,...x.R,reglas:{...b.reglas,...(x.R.reglas??{})}}; const w=escribir(rom,b,e), v=verificarRom(b,e,await leer(new Uint8Array(w.rom)));
  const T=z=>z.especies.reduce((q,y)=>q+(y.aprendizaje?.tutor?.length??0),0); const malT=n==='regul'&&T(e)<T(b)*.9; if(v.mal.length||v.extra.length||w.noAplicados.length||malT){fallos++;console.log('FALLO')}
  console.log(g,n,T(b),T(e),v.bien+'/'+v.total,'mal',v.mal.length,v.mal.slice(0,2),'extra',v.extra.length,v.extra.slice(0,2),'noAplicados',w.noAplicados.length,w.noAplicados.slice(0,1));}}
process.exit(fallos?1:0);
