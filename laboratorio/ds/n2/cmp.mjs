import fs from 'node:fs';const L='/home/claude/dex-universal/app/src/lib/rom/';const {narc,u16,u32,textosGen5}=await import(L+'nds.js');
const N=n=>narc(new Uint8Array(fs.readFileSync(`negro2/a/${n}.narc`)));const ic=N('007'),pal=ic[0];const nom=textosGen5(N('002')[90]);
const out={};for(let s=494;s<=649;s++){const f=ic[8+2*s];const px=[];for(let y=0;y<32;y++)for(let x=0;x<32;x++){const b=48+((y>>3)*4+(x>>3))*32+(y&7)*4+((x&7)>>1);const v=f[b];px.push(x&1?v>>4:v&15)}out[s]={n:nom[s].replace(/\0/g,''),px}}
fs.writeFileSync('ico.json',JSON.stringify({out,pal:Array.from({length:48},(_,i)=>u16(pal,40+2*i))}));console.log(ic.length,ic[7+2*494]?.length);
const a9=new Uint8Array(fs.readFileSync('negro2/arm9.bin'));const {buscarTodas}=await import(L+'buscar.js');const h='0011111100000000222211110011222200000022110000 22'.replace(/ /g,'').match(/../g).map(x=>parseInt(x,16));const p=buscarTodas(a9,h);console.log('paletas',p.map(x=>x.toString(16)),ic.slice(0,12).map(x=>x.length));
const J=JSON.parse(fs.readFileSync('ico.json'));for(const s in J.out)J.out[s].p=a9[p[0]+ +s]&15;fs.writeFileSync('ico.json',JSON.stringify(J));
