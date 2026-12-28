import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { cargarFuentes } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { otraVersion, ponerExclusivos } from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/em/ind-pes.gba'));
const b = await leer(d); const E = b.indices_juego.especies;
for (let i = 0x200000; i < 0x300000; i++) {
  if (d[i] === 0x79 && [...d.subarray(i + 6, i + 15)].every(x => x === 0)) {
    const s = d[i + 1] | d[i + 2] << 8, lv = d[i + 3];
    if (s > 0 && s < 440 && lv > 0 && lv <= 100) console.log('givemon', i.toString(16), s, E[s], 'nv', lv, 'obj', d[i+4]|d[i+5]<<8, 'antes', [...d.subarray(i - 12, i)].map(x => x.toString(16).padStart(2, '0')).join(''));
    if (s >= 0x4000 && s < 0x4100) console.log('givemon VAR', i.toString(16), s.toString(16), 'nv', lv);
  }
  if (d[i] === 0x7a && d[i + 3] === 0x00 + 0 && false) {}
}
for (let i = 0x200000; i < 0x300000; i++) if (d[i] === 0x7a) { const s = d[i + 1] | d[i + 2] << 8; if (E[s] && (d[i - 3] === 0x29 || d[i-1]===0x00)) {} }
const inv = Object.fromEntries(Object.entries(E).map(([k, v]) => [v, +k]));
console.log('wynaut', inv.wynaut, 'chikorita', inv.chikorita, 'treecko', inv.treecko);
for (const sp of ['wynaut', 'chikorita', 'cyndaquil', 'totodile', 'treecko', 'torchic', 'mudkip']) {
  const s = inv[sp]; const hits = [];
  for (let i = 0; i < 0x700000; i++) if (d[i] === (s & 255) && d[i + 1] === (s >> 8)) { if (d[i - 1] === 0x79 || d[i - 1] === 0x7a || d[i - 1] === 0x7d) hits.push(i.toString(16) + ':' + d[i - 1].toString(16) + ':' + [...d.subarray(i - 6, i + 12)].map(x => x.toString(16).padStart(2, '0')).join('')); }
  console.log(sp, hits.slice(0, 6));
}
