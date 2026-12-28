import fs from 'node:fs';
import { leerRomGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapa = JSON.parse(fs.readFileSync(P + 'mapas/gen5.json')), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const deBuf = buf => async (off, len) => buf.subarray(off, off + len);
const orig = new Uint8Array(fs.readFileSync(process.argv[2]));
const { paquete: base } = await leerRomGen5(deBuf(orig), mapa, nombres, async id => cargar(id));
const c = {}; for (const t of base.entrenadores) c[t.combate] = (c[t.combate] ?? 0) + 1;
console.log('entrenadores', base.entrenadores.length, c, base.entrenadores.slice(0, 4).map(t => t.nombre).join(', '), '| liga:', base.entrenadores.filter(t => [228, 229, 230, 231].includes(t.indice)).map(t => `${t.nombre}:${t.combate}`).join(' '));
// hijo con todos individuales, por la vía de la app (fijarEntidad + resolver)
const { fijarEntidad } = await import('/home/claude/dex-universal/app/src/lib/datos.js');
let h = { manifiesto: { id: 'h', nombre: 'h', extiende: 'b' } };
for (const t of base.entrenadores.filter(t => t.combate !== 'individual')) h = fijarEntidad(h, base, 'entrenadores', { ...t, combate: 'individual' });
const ed = resolver(base, h);
console.log('hereda indices_juego', !!ed.indices_juego, 'juego_base', ed.manifiesto.juego_base);
const r = escribirGen5(orig.slice().buffer, base, ed);
console.log('cambios', r.cambios.length, r.cambios.slice(0, 3), 'no aplicados', r.noAplicados);
const { paquete: re } = await leerRomGen5(deBuf(r.rom), mapa, nombres, async id => cargar(id));
const c2 = {}; for (const t of re.entrenadores) c2[t.combate] = (c2[t.combate] ?? 0) + 1;
let nd = 0; for (let i = 0; i < orig.length; i++) if (orig[i] !== r.rom[i]) nd++;
console.log('tras escribir', c2, 'bytes distintos', nd);
// resto del paquete idéntico
const sinEnt = p => JSON.stringify({ ...p, entrenadores: null, manifiesto: null });
console.log('resto de datos idéntico:', sinEnt(re) === sinEnt(base));
if (process.argv[3]) fs.writeFileSync(process.argv[3], r.rom);
