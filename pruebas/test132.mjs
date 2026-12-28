// v1.70: «ivev» en los juegos de GBA: se escribe, se relee, no se repite, convive con las demás y no se puede quitar
import fs from 'node:fs'; import {leer,escribir} from './base.mjs'; const {CON_IVEV}=await import('/home/claude/dex-universal/app/src/lib/mejoras.js'); let mal=0; const ok=(c,t)=>{console.log(c?'OK ':'FALLO',t);if(!c)mal++},ig=(a,b)=>!Buffer.compare(Buffer.from(a),Buffer.from(b));
for(const f of ['fr/pkrofu.gba','vh.gba','em/ind-pes.gba','rs/rubi.gba','rs/zafiro.gba']){const r0=new Uint8Array(fs.readFileSync('/home/claude/roms/'+f)),b=await leer(r0); if(!CON_IVEV.includes(b.manifiesto.juego_base))continue;
 const con=async(R,B,p)=>{const e=structuredClone(B);e.reglas.parches_gba=p;const w=escribir(R,B,e),S=new Uint8Array(w.rom);return{w,S,l:await leer(S)}};
 ok(!b.reglas.parches_gba?.ivev,f+': la original no lo lleva'); const u=await con(r0,b,{ivev:true}); ok(!u.w.noAplicados.length&&JSON.stringify(u.l.reglas.parches_gba)==='{"ivev":true}',`${f}: ${u.w.cambios} ${u.w.noAplicados}`);
 let n=0;for(let i=0;i<r0.length;i++)if(r0[i]!==u.S[i])n++; ok(n<1600&&r0.length===u.S.length,`${f}: cambian ${n} bytes`); const v=await con(u.S,u.l,{ivev:true}); ok(ig(u.S,v.S),f+': hack sobre hack igual');
 const t=await con(u.S,u.l,{ivev:true,limite:true,topes:{},botiquin:true,recordador:{tipo:'gratis'},caramelo:true,repelente:true,mo:true,dobles:true,texto:true,mt:true,correr:true,obediencia:true,tickets:true}); ok(!t.w.noAplicados.length&&t.l.reglas.parches_gba.ivev&&t.l.reglas.parches_gba.limite,`${f}: con las demás ${t.w.noAplicados}`);
 const q=await con(u.S,u.l,null); ok(q.w.noAplicados.some(x=>/IV/.test(x)),`${f}: no se puede quitar: ${q.w.noAplicados}`)}
console.log('FALLOS',mal);process.exit(mal?1:0)
