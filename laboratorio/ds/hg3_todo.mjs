import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs';
const N={sudowoodo:'roserade',lapras:'gastrodon',gyarados:'milotic',electrode:'magnezone','ho-oh':'rayquaza',lugia:'dialga',snorlax:'garchomp',articuno:'regigigas',zapdos:'darkrai',moltres:'heatran',mewtwo:'celebi',suicune:'jirachi',kyogre:'palkia',groudon:'palkia',rayquaza:'mew',latios:'cresselia',latias:'cresselia'};
const T={onix:['gible','pichu'],machop:['riolu','abra'],voltorb:['shinx','psyduck'],dodrio:['staravia','growlithe'],steelix:['bastiodon'],magneton:['probopass','ponyta'],xatu:['mismagius','vulpix'],pikachu:['pachirisu','eevee'],rhyhorn:['cranidos','cubone'],beldum:['bronzor','dratini']};
const P={spearow:'starly',shuckle:'spiritomb'};
for(const [n,o] of [['hgss','hg'],['ss','ss']]){const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${n}.nds`)); const b=await leer(r),R=structuredClone(b);
 for(const e of R.encuentros){const k=e.id.replace(/^hgss-[a-z]+-/,''); if(['fijo','evento'].includes(e.tipo))e.especie=N[k]; else if(e.tipo==='prestado')e.especie=P[k]; else if(e.tipo==='intercambio'){e.especie=T[k][0]; if(T[k][1])e.pide=T[k][1]}}
 console.log(n,R.encuentros.filter(e=>!e.especie)); const w=escribir(r,b,R); console.log(w.noAplicados); fs.writeFileSync(`/tmp/hg3/${o}_todo.nds`,new Uint8Array(w.rom)); }
