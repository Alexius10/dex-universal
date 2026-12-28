import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs';
const C={g:{tipo:'gratis'},d:{tipo:'dinero',cantidad:500},o:{tipo:'objeto',objeto:'heart-scale'}};
for(const [g,c] of process.argv.slice(2).map(x=>x.split(':'))){const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${g}.nds`)),b=await leer(r),R=structuredClone(b);
R.reglas.parches_gba={texto:true,botiquin:true,recordador:C[c],...(process.env.IV?{ivev:true}:{})};
const w=escribir(r,b,R); console.log(g,c,w.cambios,w.noAplicados); const l=await leer(new Uint8Array(w.rom)); console.log(JSON.stringify(l.reglas.parches_gba)); fs.writeFileSync(`/tmp/hg4/${g}_${c}.nds`,new Uint8Array(w.rom)); const w2=escribir(new Uint8Array(w.rom),l,l); console.log('otra vez',w2.cambios,w2.noAplicados)}
