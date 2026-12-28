import fs from 'fs';
import { localizarMT2, escribirMT2, leerMT2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const l = localizarMT2(d); console.log(JSON.stringify(l), leerMT2(d));
escribirMT2(d, l, (o, b) => d.set(b, o)); console.log(JSON.stringify(localizarMT2(d)), leerMT2(d), [...d.slice(0x2c8b3, 0x2c8c0)].map(x => x.toString(16)).join(' '));
