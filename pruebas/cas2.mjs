import fs from 'node:fs';
import { localizarCasino3 } from '/home/claude/dex-universal/app/src/lib/rom/encuentros3.js';
const d = new Uint8Array(fs.readFileSync(process.argv[2])), ne = Number(process.argv[3]);
const nombreDe = i => { const r = []; for (let k = 0; k < 11 && d[ne + i * 11 + k] !== 0xff; k++) r.push(d[ne + i * 11 + k]); return r; };
const c = localizarCasino3(d, nombreDe);
const dec = a => [...a].map(c => c === 0 ? ' ' : c >= 0xbb && c <= 0xd4 ? String.fromCharCode(65 + c - 0xbb) : c >= 0xa1 && c <= 0xaa ? String(c - 0xa1) : c === 0xad ? '.' : c === 0xfc ? '{}' : '').join('');
console.log(c.menu?.map(m => { let e = m.texto; while (d[e] !== 0xff) e++; return dec(d.subarray(m.texto, e)); }));
