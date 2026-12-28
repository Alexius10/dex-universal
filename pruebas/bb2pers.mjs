import fs from 'node:fs';
import { abrirNDS, narc, textosGen5 } from '/home/claude/dex-universal/app/src/lib/rom/nds.js';
const f = fs.openSync(process.argv[2], 'r');
const leer = async (o, l) => { const b = Buffer.alloc(l); const n = fs.readSync(f, b, 0, l, o); return new Uint8Array(b.buffer, b.byteOffset, n); };
const rom = await abrirNDS(leer);
const per = narc(await rom.archivo('a/0/1/6'));
const sizes = {}; per.forEach(p => sizes[p.length] = (sizes[p.length] ?? 0) + 1); console.log('n', per.length, 'tamaños', sizes);
const txt = narc(await rom.archivo('a/0/0/2'));
// buscar textos de habilidades (374 en b2w2)
const hab = textosGen5(txt[374]); console.log('habilidades', hab.length, hab.slice(250, 262), hab.slice(400, 413));
const esp = textosGen5(txt[90]);
for (const i of [1, 3, 6, 25, 150, 493, 649, 650, 700, 898]) { const p = per[i]; if (!p) continue; console.log(i, esp[i], [...p.slice(0x18, 0x1b)].map(x => hab[x]), [...p].map(x => x.toString(16).padStart(2, '0')).join(' ')); }
for (const nm of ['Morpeko', 'Calyrex', 'Weezing', 'Polteageist', 'Toxtricity', 'Dragapult', 'Zacian', 'Ogerpon', 'Garganacl']) {
  const i = esp.indexOf(nm); if (i < 0) { console.log(nm, 'no'); continue; }
  const p = per[i]; console.log(i, nm, [...p.slice(0x18, 0x1b)].map(x => `${x}:${hab[x]}`), [...p].map(x => x.toString(16).padStart(2, '0')).join(' '));
}
const malos = [];
per.forEach((pp, i) => { if (!pp || pp.length < 0x38) return; const v = [0x35, 0x36, 0x37].map((o, k) => [pp[o], pp[0x18 + k] + (pp[o] << 8)]); if (v.some(([h, x]) => h > 1 || x >= hab.length)) malos.push([i, esp[i], v.map(x => x.join('/'))]); });
console.log('malos', malos.length, malos.slice(0, 15));
