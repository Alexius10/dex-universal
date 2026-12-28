import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { PNG } from '/tmp/sp/png.mjs';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const orig = new Uint8Array(fs.readFileSync(process.argv[2]));
const t0 = Date.now();
const r = await leerRomDS(async (o, l) => orig.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const s = r.sprites; console.log('t', Date.now() - t0, 'ms; sprites', s && Object.keys(s.indice).length, 'bytes', s?.datos.length, 'anims', s && Object.keys(s.anims ?? {}).length);
// mosaico de algunos
const ids = (process.argv[3] ?? 'bulbasaur,charizard,pikachu,mewtwo,typhlosion,lugia,blaziken,rayquaza').split(',');
const T = 96, cols = ids.length, out = new Uint8Array(cols * T * 2 * T * 4).fill(235);
const W = cols * T;
ids.forEach((id, k) => { const e = s.indice[id]; if (!e) return console.log('falta', id); const [off, w, h, n] = e;
  for (let sh = 0; sh < 2; sh++) for (let f = 0; f < 1; f++) { const b = off + 96 + f * w * h, po = off + sh * 48;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = s.datos[b + y * w + x]; if (v === 255) continue; const q = ((y + sh * T) * W + k * T + x) * 4; out[q] = s.datos[po + v*3]; out[q+1] = s.datos[po+v*3+1]; out[q+2] = s.datos[po+v*3+2]; out[q+3] = 255; } } });
fs.writeFileSync('/tmp/sp/mos.png', PNG(W, 2 * T, out));
