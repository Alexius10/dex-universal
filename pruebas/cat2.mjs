import fs from 'fs';
import { localizarCategorias2, leerCategorias2, escribirCategorias2 } from '../dex-universal/app/src/lib/rom/categorias2.js';
const d = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const loc = localizarCategorias2(d);
console.log(JSON.stringify({ parcheado: loc.parcheado, dano: loc.dano.map(x => x.toString(16)), sitios: loc.sitios.map(s => s.o.toString(16) + ':' + s.tipo.toString(16)), dirs: loc.dirs.map(x => x.toString(16)) }));
// prueba: especiales = 85 (Rayo? índice), 7 Puño Fuego -> físico; 242 Triturar especial a propósito
const esp = new Set(JSON.parse(process.argv[2] ?? '[]'));
escribirCategorias2(d, loc, k => esp.has(k), (o, b) => d.set(b, o));
fs.writeFileSync('/tmp/cat.gbc', d);
const l2 = localizarCategorias2(d); console.log('tras parche', l2.parcheado, [...leerCategorias2(d)].join(','));
// segunda escritura sobre la parcheada
escribirCategorias2(d, l2, k => esp.has(k) && k !== 242, (o, b) => d.set(b, o));
console.log('re-escritura', [...leerCategorias2(d)].join(','));
