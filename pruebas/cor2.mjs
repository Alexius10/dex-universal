import fs from 'fs';
import { localizarCorrer2, escribirCorrer2, leerCorrer2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const loc = localizarCorrer2(d); console.log(JSON.stringify(loc), leerCorrer2(d));
const libre = new Map();
const reservar = (b, n) => { if (!libre.has(b)) { let e = (b + 1) * 0x4000; const r = d[e - 1]; while (d[e - 1] === r) e--; libre.set(b, e + 16); } const p = libre.get(b); libre.set(b, p + n); return p; };
escribirCorrer2(d, loc, (o, b) => d.set(b, o), reservar);
fs.writeFileSync('/tmp/cor.gbc', d); console.log('stub en', (libre.get(0x20) - 14).toString(16), JSON.stringify(localizarCorrer2(d)), leerCorrer2(d));
