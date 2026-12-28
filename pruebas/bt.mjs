import fs from 'fs';
import { localizarBotiquin2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync(process.argv[2])); const l = localizarBotiquin2(d);
const e = d[l.entrada] | d[l.entrada + 1] << 8; console.log(l.parcheado, e.toString(16), [...d.slice(l.attr, l.attr + 7)].map(x => x.toString(16)).join(' '));
