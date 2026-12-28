import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs'; const {verificarRom}=await import('/home/claude/dex-universal/app/src/lib/verificarRom.js');
const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/dp/diamante.nds')),b=await leer(r0),e=structuredClone(b); let n=0;
for(const z of e.zonas){const h=z.metodos.find(m=>m.clave==='hierba'),g=z.metodos.find(m=>/^gba_/.test(m.clave));if(h&&g){g.ranuras.forEach((r,j)=>r.especie=h.ranuras[8+j].especie);n++}}
const l=await leer(new Uint8Array(escribir(r0,b,e).rom)),v=verificarRom(b,e,l);console.log(n,v); l.zonas.find(z=>z.nombre==='Ruta 201').metodos[0].ranuras[0].especie='mew'; console.log('detecta',verificarRom(b,e,l).extra,verificarRom(b,e,l).mal.length); process.exit(v.mal.length||v.extra.length?1:0)
