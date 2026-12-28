import fs from 'node:fs';
import { romEditable, construirNARC, crc16 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
import { narc } from '/home/claude/dex-universal/app/src/lib/rom/nds.js';
const b = fs.readFileSync(process.argv[2]);
const r = romEditable(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
console.log('header crc ok', crc16(r.rom.subarray(0, 0x15e)) === (r.rom[0x15e] | r.rom[0x15f] << 8));
let ok = 0, mal = [];
for (const p of ['a/0/1/6', 'a/0/1/8', 'a/0/1/9', 'a/0/2/1', 'a/0/0/2', 'a/1/2/4']) {
  const d = r.leer(p); const re = construirNARC(d, narc(d));
  if (re.length === d.length && re.every((x, i) => x === d[i])) ok++; else { let i = 0; while (i < d.length && re[i] === d[i]) i++; mal.push([p, d.length, re.length, i, d.slice(i, i + 8)]); }
}
console.log('NARC reconstruidos idénticos', ok, mal);
