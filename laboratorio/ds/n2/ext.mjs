import fs from 'node:fs'; import crypto from 'node:crypto';
const L='/home/claude/dex-universal/app/src/lib/rom/'; const {abrirNDS,narc}=await import(L+'nds.js');
for(const g of ['negro','negro2','blanco2']){const fd=fs.openSync(`/home/claude/roms/ds/nb/${g}.nds`,'r');const leer=async(o,n)=>{const b=Buffer.alloc(n);fs.readSync(fd,b,0,n,o);return new Uint8Array(b)};
const r=await abrirNDS(leer),D=`/tmp/n2/${g}`;fs.mkdirSync(D+'/ov',{recursive:true});fs.writeFileSync(D+'/arm9.bin',await r.arm9());
const ov=await r.overlays();const t=[];for(const o of ov){const d=await r.overlay(o);fs.writeFileSync(`${D}/ov/${o.id}.bin`,d);t.push([o.id,o.ram.toString(16),d.length])}fs.writeFileSync(D+'/ov.json',JSON.stringify(t));
const idx=[];for(let i=0;i<310;i++){const p=`a/${String(Math.floor(i/100))}/${Math.floor(i/10)%10}/${i%10}`;let d;try{d=await r.archivo(p)}catch{continue}
const h=crypto.createHash('md5').update(d).digest('hex').slice(0,8);let n=null,s='';if(d[0]===0x4e&&d[1]===0x41){const f=narc(d);n=f.length;s=[...new Set(f.map(x=>x.length))].slice(0,5).join(',')}idx.push([p,d.length,h,n,s]);
if(d.length<14e6)fs.mkdirSync(D+'/a',{recursive:true}),fs.writeFileSync(`${D}/a/${String(i).padStart(3,'0')}.narc`,d)}
fs.writeFileSync(D+'/idx.json',JSON.stringify(idx));console.log(g,r.titulo,r.codigo,ov.length,idx.length)}
