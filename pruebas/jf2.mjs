import fs from 'fs';
import { leerJefes2 } from '../dex-universal/app/src/lib/rom/mejoras2.js';
console.log(leerJefes2(new Uint8Array(fs.readFileSync('/tmp/v62.gbc'))));
