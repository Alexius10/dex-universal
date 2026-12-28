import fs from 'node:fs';
export const L=(process.env.SRC??'/home/claude/dex-universal/app/src')+'/lib/'; const { leerRomDS }=await import(L+'rom/gen5.js'), { resolver }=await import(L+'datos.js'), { escribirGen5 }=await import(L+'rom/gen5-escritura.js');
export const P='/home/claude/dex-universal/app/public/'; export const cargar=id=>{const p=JSON.parse(fs.readFileSync(P+'paquetes/'+id+'.json'));return p.manifiesto.extiende?resolver(cargar(p.manifiesto.extiende),p):p};
export const rom=n=>new Uint8Array(fs.readFileSync(n.includes("/")?"/home/claude/roms/"+n:n==="cristal"?"/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc":`/home/claude/roms/gs/${n}.gbc`));
export const leer=async r=>(await leerRomDS(async(o,l)=>r.subarray(o,o+l),async g=>JSON.parse(fs.readFileSync(P+`mapas/gen${g}.json`)),JSON.parse(fs.readFileSync(P+'mapas/nombres.json')),async id=>cargar(id))).paquete;
export const escribir=(r,b,e)=>escribirGen5(r.slice().buffer,b,e);
export function cuenta() { let mal = 0; return { ok: (c, t) => { console.log(c ? 'OK' : 'FALLO', t); if (!c) mal++; }, fin: () => { console.log('FALLOS', mal); process.exit(mal ? 1 : 0); } }; }
