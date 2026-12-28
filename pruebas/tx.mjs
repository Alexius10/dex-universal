import fs from 'fs';
import { localizarTexto2, escribirTexto2, leerTexto2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const l = localizarTexto2(d); console.log(JSON.stringify(l));
escribirTexto2(d, l, (o, b) => d.set(b, o)); console.log(JSON.stringify(localizarTexto2(d)), leerTexto2(d)); fs.writeFileSync('/tmp/tx.gbc', d);
