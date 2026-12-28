import fs from 'node:fs';
import { abrirNDS, narc, textosGen5, u16 } from '/home/claude/dex-universal/app/src/lib/rom/nds.js';
const f = fs.openSync(process.argv[2], 'r');
const leer = async (o, l) => { const b = Buffer.alloc(l); const n = fs.readSync(f, b, 0, l, o); return new Uint8Array(b.buffer, b.byteOffset, n); };
const rom = await abrirNDS(leer);
const txt = narc(await rom.archivo(process.argv[3] ?? 'a/0/0/2'));
for (let i = 0; i < txt.length; i++) {
  let t; try { t = textosGen5(txt[i]); } catch { continue; }
  const k = t.findIndex(x => /^(Ruta|Route) (1|19|20)$/.test(x));
  if (k >= 0) console.log(i, k, t.length, t.slice(0, 30).join(' | '));
}
