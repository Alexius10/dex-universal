import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js'; import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js'; import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { azarFrente, generador } from "/home/claude/dex-universal/app/src/lib/aleatorio.js"; import { localizarFrente3 } from '/home/claude/dex-universal/app/src/lib/rom/frente3.js';
const P='/home/claude/dex-universal/app/public/';const cargar=id=>{const p=JSON.parse(fs.readFileSync(P+'paquetes/'+id+'.json'));return p.manifiesto.extiende?resolver(cargar(p.manifiesto.extiende),p):p};
const rom=new Uint8Array(fs.readFileSync('/home/claude/roms/em/ind-pes.gba'));
const b=(await leerRomDS(async(o,l)=>rom.subarray(o,o+l),async g=>JSON.parse(fs.readFileSync(P+`mapas/gen${g}.json`)),JSON.parse(fs.readFileSync(P+'mapas/nombres.json')),async id=>cargar(id))).paquete;
const e=structuredClone(b); e.frente=azarFrente(b,b.frente,generador(7),{libre:true});
const iguales=e.frente.filter((x,i)=>JSON.stringify(x)===JSON.stringify(b.frente[i])).length;
const r=escribirGen5(rom.slice().buffer,b,e); console.log(r.cambios,r.noAplicados,'sin cambiar',iguales,'de',b.frente.length); fs.writeFileSync('/tmp/fr_az.gba',new Uint8Array(r.rom)); console.log(JSON.stringify(localizarFrente3(new Uint8Array(r.rom))));
