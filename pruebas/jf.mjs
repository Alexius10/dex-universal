import fs from 'fs';
import { localizarAtributos2, leerJefes2, escribirJefes2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const l = localizarAtributos2(d); console.log(l?.ini.toString(16), leerJefes2(d));
escribirJefes2(d, l, { ia: true, curas: true }, (o, b) => d.set(b, o));
console.log(leerJefes2(d), [1, 9, 16, 51, 63].map(c => [...d.slice(l.clase(c), l.clase(c) + 7)].map(x => x.toString(16)).join(' ')));
