import fs from 'node:fs';const L='/home/claude/dex-universal/pruebas/base.mjs';process.chdir('/home/claude/dex-universal/pruebas');const {leer,rom}=await import(L);
const A=await leer(rom('ds/nb/negro2.nds')),B=await leer(rom('ds/nb/blanco2.nds'));fs.writeFileSync('/tmp/n2/zA.json',JSON.stringify(A.zonas));fs.writeFileSync('/tmp/n2/zB.json',JSON.stringify(B.zonas));
console.log(A.zonas.length,B.zonas.length,Object.keys(A.zonas[0]),JSON.stringify(A.zonas[0]).slice(0,400));
