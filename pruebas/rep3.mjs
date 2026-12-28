import fs from 'fs';
import { localizarRepelente2, leerRepelente2 } from '../dex-universal/app/src/lib/rom/repelente2.js';
const d = new Uint8Array(fs.readFileSync(process.argv[2]));
const l = localizarRepelente2(d); const e = d[l.entrada] | d[l.entrada + 1] << 8;
console.log(leerRepelente2(d), 'rutina', e.toString(16), 'attr', [...d.slice(l.attr, l.attr + 7)].map(x => x.toString(16)).join(' '));
