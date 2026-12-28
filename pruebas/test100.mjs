// v1.53: base de DS: textos, arm9, overlays, código en la ITCM, parche y segunda vuelta
import fs from 'node:fs'; import {crc32 as zcrc} from 'node:zlib'; const L='/home/claude/dex-universal/app/src/lib/rom/'; const {romEditable,crc32,crearBPSPaginas}=await import(L+'nds-escritura.js'),{codigoNDS,abrirTextos4,cerrarTextos4,bARM,blThumb}=await import(L+'codigo-nds.js'),{narc,u32}=await import(L+'nds.js');
let mal=0;const ok=(c,...t)=>{console.log(c?'OK ':'FALLO',...t);if(!c)mal++}; const R0=new Uint8Array(fs.readFileSync('/home/claude/roms/pt/platino_nointro.nds')); const eq=(a,b)=>a.length===b.length&&Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.length),Buffer.from(b.buffer,b.byteOffset,b.length))===0;
for(const n of [0,1,7,8,9,1000,1<<20]) ok(crc32(R0.subarray(5,5+n))===zcrc(R0.subarray(5,5+n)),'crc',n); let t=performance.now(); const crc=crc32(R0); console.log('crc ms',Math.round(performance.now()-t)); ok(crc===zcrc(R0),'crc ROM');
let R=romEditable(R0.slice().buffer); const T=narc(R.leer('msgdata/pl_msg.narc')); ok(T.every(b=>eq(cerrarTextos4(abrirTextos4(b)),b)),'textos: abrir y cerrar',T.length);
let C=codigoNDS(R); C.cerrar(); ok(eq(R.rom,R0),'sin cambios');
C.arm9(); C.overlay(78); C.cerrar(); ok(eq(R.rom,R0),'leer no cambia nada');
const l0=C.itcmLibre(); console.log('ITCM',l0.dir.toString(16),l0.quedan); ok(l0.dir===0x1ff8680,'ITCM');
const cont=(d)=>{const w=x=>[x&255,(x>>>8)&255,(x>>>16)&255,x>>>24];return [0xe59f0010,0xe5901000,0xe2811001,0xe5801000,0xe3a00000,0xea000001,d+0x1c,0,0xee070f90,0xe12fff1e].flatMap(w)};
const d=C.reservar(cont); C.poner(null,0x20c435c,bARM(0x20c435c,d)); C.poner(78,0x21d0f80+0x1bc0,[133,0,0,0,447&255,1,0,0,443&255,1,0,0]); C.cerrar();
const leida=(r)=>{const o=u32(r,0x20);return r.subarray(o,o+u32(r,0x2c))}; ok(u32(R.rom,0x20)===0x4000,'el arm9 sigue en su sitio');
// los demás archivos, iguales
const files=r=>{const f=u32(r,0x48),n=u32(r,0x4c)/8;return [...Array(n)].map((_,i)=>r.subarray(u32(r,f+i*8),u32(r,f+i*8+4)))}; const A=files(R0),B=files(R.rom); const dis=A.map((x,i)=>eq(x,B[i])?-1:i).filter(i=>i>=0); ok(dis.length===1,'solo cambia un archivo',dis);
ok(eq(R0.subarray(u32(R0,0x50),u32(R0,0x50)+u32(R0,0x54)),R.rom.subarray(u32(R.rom,0x50),u32(R.rom,0x50)+u32(R.rom,0x54))),'tabla de overlays');
const libres=B.map((x,i)=>[x.byteOffset,x.byteOffset+x.length,i]).filter(x=>x[1]>x[0]).sort((a,b)=>a[0]-b[0]); ok(libres.every((x,i)=>!i||x[0]>=libres[i-1][1])&&libres[0][0]>=0x4000+leida(R.rom).length,'nada se pisa');
// parche
const bps=crearBPSPaginas(R.rom,R.paginas,crc); fs.writeFileSync('/tmp/pt100.bps',bps); fs.writeFileSync('/tmp/pt100.nds',R.rom); console.log('parche',bps.length);
// segunda vuelta con 20 KB
const R2=romEditable(R.rom.slice().buffer),C2=codigoNDS(R2),l2=C2.itcmLibre(); ok(l2.dir===d+64,'2.ª vuelta: detrás de lo anterior',l2.dir.toString(16)); const p=C2.reservar(Uint8Array.from({length:20000},(_,i)=>i*7&255)); C2.cerrar(); const a2=codigoNDS(romEditable(R2.rom.slice().buffer)); ok(a2.itcmLibre().dir===((p+20000+31)&~31),'2.ª vuelta releída'); fs.writeFileSync('/tmp/pt100b.nds',R2.rom); fs.writeFileSync('/tmp/pt100b.bps',crearBPSPaginas(R2.rom,R2.paginas,crc32(R.rom))); {const f2=files(R2.rom);ok(f2.every((x,i)=>eq(x,B[i])),'2.ª vuelta: archivos movidos iguales');const o=u32(R2.rom,0x20)+leida(R2.rom).length;ok(f2.every(x=>!x.length||x.byteOffset>=o),'2.ª vuelta: nada se pisa');ok(u32(R2.rom,0x50)!==u32(R0,0x50),'tabla de overlays movida')} let e=''; try{C2.reservar(new Uint8Array(20000))}catch(x){e=x.message} ok(/memoria/.test(e),'avisa si no cabe');
console.log('fallos',mal);process.exit(mal?1:0);
