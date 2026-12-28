import fs from 'node:fs';
import { leerObjetos3 } from '/home/claude/dex-universal/app/src/lib/rom/objetos3.js';
const d = new Uint8Array(fs.readFileSync(process.argv[2]));
const t0 = Date.now();
const r = leerObjetos3(d, { objeto: k => 'o' + k, prefijo: 'fr' });
console.log(Date.now() - t0, 'ms', r.objetos_mapa.length, r.objetos_mapa.filter(x => x.oculto).length, r.tiendas.length, r.avisos);
console.log(r.objetos_mapa.slice(0, 6).map(x => `${x.lugar}:${x.objeto}${x.oculto ? '*' : ''}`).join(' | '));
for (const t of r.tiendas) console.log(t.nombre, t.objetos.join(','), t.crudo.refs.length);
