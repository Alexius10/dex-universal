import fs from 'node:fs';
import { localizarMochila2 } from '/home/claude/dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const l = localizarMochila2(d); console.log(l);
for (let o = l.sitio - 24; o <= l.sitio + 24; o += 6) console.log(o.toString(16), [...d.subarray(o, o + 6)].map(x => x.toString(16).padStart(2, '0')).join(' '));
