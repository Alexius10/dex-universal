// v1.51: errores encontrados con fuzz.mjs
import fs from 'node:fs'; import {leer,escribir,cargar,rom} from './base.mjs'; const L='/home/claude/dex-universal/app/src/lib/';
const {calcularReceta}=await import(L+'receta.js'),{cargarFuentes}=await import(L+'actualizar.js'); const f=await cargarFuentes(async id=>cargar(id)); let mal=0; const ok=(c,...t)=>{console.log(c?'OK ':'FALLO',...t);if(!c)mal++};
// 1 Oro/Plata: hack con Recordador y sin mover la tabla; encima, la Regulación actual (que obliga a moverla)
for(const v of ['oro','plata']){const r=rom(v),b=await leer(r),e=structuredClone(b);e.reglas.parches_cristal={recordador:{tipo:'gratis'},topes:{}};const w=escribir(r,b,e),b2=await leer(w.rom);
 const {R}=calcularReceta(b2,{regulacion:{movs:{campos:null},esp:{campos:null}}},f,b2.reglas);const w2=escribir(w.rom,b2,R),l=await leer(w2.rom);
 ok(!w2.noAplicados.length,v,'sin nada fuera',w2.noAplicados.slice(0,2));ok(JSON.stringify(l.especies.map(x=>x.aprendizaje.nivel))===JSON.stringify(R.especies.map(x=>x.aprendizaje.nivel)),v,'movimientos por nivel');ok(l.reglas.parches_cristal?.recordador?.tipo==='gratis',v,'Recordador');
 const d=new Uint8Array(w2.rom); let p=-1;for(let i=0;i<d.length-40;i++)if(d[i]===0x3d&&d[i+1]===0x4f&&d[i+2]===6&&d[i+4]===0x21&&d[i+9]===0x3e&&d[i+14]===0x3e&&d[i+26]===0x3e&&d[i+36]===0x3e&&d[i+35]===0x47){p=i;break} ok(p>0&&[10,15,27,37].every(k=>d[p+k]===0x71),v,'el Recordador lee el banco nuevo',p.toString(16),d[p+10]); if(process.argv[2])fs.writeFileSync(`/tmp/gs/rec2_${v}.gbc`,d)}
// 2 3.ª gen: intercambiar lo que enseñan dos MT
for(const g of ['fr/pkrofu.gba','em/ind-pes.gba','rs/rubi.gba']){const r=new Uint8Array(fs.readFileSync('/home/claude/roms/'+g)),b=await leer(r),e=structuredClone(b);const A=e.maquinas.find(m=>m.id==='tm26'),B=e.maquinas.find(m=>m.id==='tm13');[A.movimiento,B.movimiento]=[B.movimiento,A.movimiento];
 const w=escribir(r,b,e),l=await leer(new Uint8Array(w.rom));const c=x=>JSON.stringify(x.especies.map(s=>[s.id,s.aprendizaje.maquinas]));ok(c(l)===c(e),g,'MT intercambiadas');}
// 3 3.ª gen: un movimiento con más de 40 PP junto a Fuerza Bruta no se toma por un combate fijo
{const r=new Uint8Array(fs.readFileSync('/home/claude/roms/em/ind-pes.gba')),b=await leer(r),e=structuredClone(b);for(const m of e.movimientos)if(m.pp)m.pp=60;const l=await leer(new Uint8Array(escribir(r,b,e).rom));ok(l.encuentros.length===b.encuentros.length,'combates fijos',l.encuentros.length,b.encuentros.length)}
// 4 2.ª gen: la firma de un regalo repetida por casualidad en datos nuevos
for(const v of ['cristal','oro','plata']){const r=rom(v).slice(),b=await leer(r);for(const [k,s] of [[0x1f0000,[0x2e,0xaf,5]],[0x1f0010,[0x2d,104,15,0,0]],[0x1f0020,[0x2d,133,15,0,0]]])r.set(s,k);const l=await leer(r);ok(l.regalos.length===b.regalos.length&&l.encuentros.length===b.encuentros.length,v,'regalos y premios con firma repetida')}
console.log('fallos',mal);process.exit(mal?1:0);
