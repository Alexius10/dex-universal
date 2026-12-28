// hacks con todo en la mochila desde el inicio, para usarlo sin Pokémon
import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs'; const [,,ruta,dst,lista='protein,iron,carbos']=process.argv;
const r0=new Uint8Array(fs.readFileSync(ruta)), b=await leer(r0), e=structuredClone(b), jb=b.manifiesto.juego_base;
const M={ivev:true,caramelo:true,repelente:true,botiquin:true,mo:true,recordador:{tipo:'gratis'}}; if(lista&&!['cristal','oro-plata'].includes(jb)) M.mochila=lista.split(',').map(o=>({objeto:o,n:3}));
if(['cristal','oro-plata'].includes(jb)) e.reglas.parches_cristal={...M}; else e.reglas.parches_gba=M;
const w=escribir(r0,b,e); console.log(jb,w.cambios.join(' | ').slice(0,500),w.noAplicados); fs.writeFileSync(dst,new Uint8Array(w.rom));
