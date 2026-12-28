import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { crearBPSPaginas, crc32 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const deBuf = buf => async (off, len) => buf.subarray(off, off + len);
const orig = new Uint8Array(fs.readFileSync(process.argv[2]));
const { paquete: base } = await leerRomDS(deBuf(orig), mapas, nombres, async id => cargar(id));
const ed = structuredClone(base);
const ents = ed.entrenadores.filter(t => t.equipo);
// 1) cambiar especie/nivel del primero de un entrenador sin movimientos
const a = ents.find(t => !t.con_movimientos && !t.con_objetos && t.equipo.length >= 2);
a.equipo[0].especie = 'pikachu'; a.equipo[0].nivel = 50;
// 2) añadir un Pokémon (crece) a otro sin movimientos
const b = ents.find(t => t !== a && !t.con_movimientos && t.equipo.length === 1);
b.equipo.push({ especie: 'eevee', nivel: 10, objeto: null, movimientos: null, iv: 0 });
// 3) activar movimientos y objetos en uno simple
const c = ents.find(t => t !== a && t !== b && !t.con_movimientos && !t.con_objetos);
c.con_movimientos = true; c.con_objetos = true;
c.equipo.forEach(m => { m.movimientos = ['tackle', 'growl']; m.objeto = 'oran-berry'; });
// 4) cambiar movimientos y objeto de uno que ya tenga
const d = ents.find(t => t.con_movimientos && t.con_objetos);
d.equipo[0].movimientos = ['thunderbolt', 'ice-beam', 'surf', 'protect']; d.equipo[0].objeto = 'leftovers';
// 5) quitar un Pokémon
const e = ents.find(t => ![a, b, c, d].includes(t) && t.equipo.length >= 3);
e.equipo.pop();
const r = escribirGen5(orig.slice().buffer, base, ed);
console.log('cambios', r.cambios, '\nno aplicados', r.noAplicados);
const { paquete: re } = await leerRomDS(deBuf(r.rom), mapas, nombres, async id => cargar(id));
const limpia = t => ({ ...t, n_pokemon: t.equipo?.length ?? t.n_pokemon, equipo: t.equipo?.map(m => ({ especie: m.especie, nivel: m.nivel, objeto: m.objeto, movimientos: m.movimientos })) });
const reT = new Map(re.entrenadores.map(t => [t.id, t]));
const difs = ed.entrenadores.filter(t => JSON.stringify(limpia(t)) !== JSON.stringify(limpia(reT.get(t.id))));
console.log('entrenadores distintos al releer:', difs.map(t => t.id));
for (const t of difs.slice(0, 2)) console.log(JSON.stringify(limpia(t)).slice(0, 400), '\n', JSON.stringify(limpia(reT.get(t.id))).slice(0, 400));
const resto = x => JSON.stringify({ ...x, entrenadores: null, manifiesto: null });
console.log('resto igual:', resto(re) === resto(base));
const pp = crearBPSPaginas(r.rom, r.paginas, crc32(orig)); fs.writeFileSync('/tmp/eq.bps', pp); fs.writeFileSync('/tmp/eq.rom', r.rom); console.log('bps', pp.length);
