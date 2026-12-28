import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba'));
const base = await leer(rom); const R = structuredClone(base);
const x = R.objetos_mapa.find(x => x.lugar === 'Ciudad Plateada' && x.oculto); console.log(x.objeto); x.objeto = 'rare-candy';
const r = escribirGen5(rom.slice().buffer, base, R); console.log(r.cambios, r.noAplicados);
const b = new Uint8Array(r.rom);
const H = 0x34c56c, v = new DataView(b.buffer); const ev = v.getUint32(H + 4, true) - 0x8000000, nW = b[ev + 1], pw = v.getUint32(ev + 8, true) - 0x8000000;
for (let i = 0; i < nW; i++) { b[pw + i * 8 + 5] = 0; b[pw + i * 8 + 6] = 2; b[pw + i * 8 + 7] = 3; }
fs.writeFileSync('/tmp/obj103p.gba', b);
