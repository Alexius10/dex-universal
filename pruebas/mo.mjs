import fs from 'fs';
import { localizarMO2, escribirMO2, leerMO2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const l = localizarMO2(d); console.log(JSON.stringify(l));
const libre = new Map();
const reservar = (b, n) => { if (!libre.has(b)) { let e = (b + 1) * 0x4000; const r = d[e - 1]; while (d[e - 1] === r) e--; libre.set(b, e + 16); } const p = libre.get(b); libre.set(b, p + n); return p; };
escribirMO2(d, l, (o, b) => d.set(b, o), reservar);
console.log(JSON.stringify(localizarMO2(d)), leerMO2(d), 'rutina en', ((libre.get(3)) % 0x4000 + 0x4000).toString(16));
fs.writeFileSync('/tmp/mo.gbc', d);
