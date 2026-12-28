import fs from 'node:fs';
import { abrirNDS, narc } from '/home/claude/dex-universal/app/src/lib/rom/nds.js';
const fd = fs.openSync(process.argv[2], 'r');
const leer = async (off, len) => { const b = Buffer.alloc(len); fs.readSync(fd, b, 0, len, off); return new Uint8Array(b.buffer, b.byteOffset, len); };
const rom = await abrirNDS(leer); const td = narc(await rom.archivo('a/0/9/2'));
const c = {}; td.forEach(d => { if (d.length > 3) c[d[2]] = (c[d[2]] ?? 0) + 1; });
console.log(c, 'Anís/Lotto/Aza/Catleya:', [228, 229, 230, 231].map(i => td[i][2]));
