import fs from 'node:fs'; import {leer,escribir} from '/home/claude/pruebas/base.mjs'; const g=process.argv[2];
const r=new Uint8Array(fs.readFileSync(`/home/claude/roms/ds/${g}.nds`)),b=await leer(r),R=structuredClone(b),M=new Map(b.especies.map(e=>[e.id,e]));
const L=b.especies.filter(e=>!e.forma_de&&!e.evoluciones?.length&&e.stats&&Object.values(e.stats).reduce((a,c)=>a+c)>=480&&Object.values(e.stats).reduce((a,c)=>a+c)<=540&&e.id!=='unown');
const ata=e=>{const p=[...(e.aprendizaje.nivel??[]).map(x=>x.movimiento??x.id??x[1]??x[0])].filter(x=>typeof x==='string');return [...new Set(p)].slice(-4)};
let k=0; for(const x of R.frente){ if(x.tipo==='sala'){const t=M.get(x.especie).tipos[0],c=L.filter(e=>e.tipos.includes(t));if(!c.length)continue;const e=c[k++%c.length];x.especie=e.id;const m=ata(e);x.movimientos=[...m,null,null,null,null].slice(0,4)}
 else if(x.tipo==='frente'&&+x.id.slice(3)<=150){const e=L[(k++*7)%L.length];x.especie=e.id;const m=ata(e);x.movimientos=[...m,null,null,null,null].slice(0,4)} }
const j=['mewtwo','rayquaza','lugia'];['as-0-0-0','as-0-0-1','as-0-0-2'].forEach((i,n)=>{R.frente.find(x=>x.id===i).especie=j[n]});
const w=escribir(r,b,R);console.log(L.length,w.cambios,w.noAplicados);fs.writeFileSync(`${g}_f.nds`,w.rom);
const l=await leer(new Uint8Array(w.rom));console.log(JSON.stringify(l.frente)===JSON.stringify(R.frente));fs.writeFileSync(`${g}_f.json`,JSON.stringify(l.frente));
