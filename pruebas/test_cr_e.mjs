import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { crearBPSPaginas, crc32 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const deBuf = buf => async (off, len) => buf.subarray(off, off + len);
const orig = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const { paquete: base, avisos } = await leerRomDS(deBuf(orig), mapas, nombres, async id => cargar(id));
const E = base.entrenadores;
console.log('entrenadores', E.length, avisos.filter(a => /entrenad/i.test(a)));
for (const t of [E[0], E[1], E[8], E[9], E.find(t => /Silver|Plata|Rival/i.test(t.nombre)), E[E.length - 1]]) console.log(t.id, t.nombre, t.con_objetos, t.con_movimientos, JSON.stringify(t.equipo).slice(0, 220));
console.log('clases distintas', new Set(E.map(t => t.nombre.split(' ').slice(0, -1).join(' '))).size, [...new Set(E.map(t => t.nombre.split(' ')[0]))].slice(0, 70).join(', '));
const r0 = escribirGen5(orig.slice().buffer, base, structuredClone(base));
console.log('sin cambios idéntica:', r0.rom.every((x, i) => x === orig[i]), r0.cambios, r0.noAplicados);
const ed = structuredClone(base), F = ed.entrenadores;
// 1) Pegaso: 6 Pokémon con objeto y movimientos
const peg = F[0]; peg.con_objetos = true; peg.con_movimientos = true;
peg.equipo = [...Array(6)].map((_, i) => ({ especie: ['pidgeot', 'noctowl', 'skarmory', 'dodrio', 'fearow', 'xatu'][i], nivel: 20 + i, objeto: i % 2 ? base.objetos[5].id : null, movimientos: ['tackle', 'gust', 'quick-attack'] }));
// 2) Uno a la mitad: quitar Pokémon y movimientos
const mid = F[200]; mid.equipo = [mid.equipo[0]]; mid.equipo[0].nivel = 50; mid.con_movimientos = false; mid.equipo[0].movimientos = null;
// 3) El último: cambiar especie
const ult = F[F.length - 1]; ult.equipo[0].especie = 'mewtwo';
const r = escribirGen5(orig.slice().buffer, base, ed);
console.log('cambios', r.cambios, 'no aplicados', r.noAplicados);
const { paquete: re } = await leerRomDS(deBuf(r.rom), mapas, nombres, async id => cargar(id));
const lim = t => JSON.stringify([t.nombre, t.con_objetos, t.con_movimientos, t.equipo.map(m => [m.especie, m.nivel, t.con_objetos ? m.objeto : null, t.con_movimientos ? m.movimientos : null])]);
const reE = new Map(re.entrenadores.map(t => [t.id, t]));
console.log('distintos tras releer:', ed.entrenadores.filter(t => lim(t) !== lim(reE.get(t.id))).map(t => [t.nombre, lim(t), lim(reE.get(t.id))]));
const resto = x => JSON.stringify({ ...x, entrenadores: null, manifiesto: null });
console.log('resto igual:', resto(re) === resto(base), 'n', re.entrenadores.length);
fs.writeFileSync('/tmp/cre.bps', crearBPSPaginas(r.rom, r.paginas, crc32(orig))); fs.writeFileSync('/tmp/cre.gbc', r.rom);
// No cabe: todos a 6 Pokémon con objeto y movimientos
const big = structuredClone(base); for (const t of big.entrenadores) { t.con_objetos = true; t.con_movimientos = true; t.equipo = [...Array(6)].map(() => ({ especie: 'pikachu', nivel: 50, objeto: null, movimientos: ['thunderbolt', 'tackle', 'growl', 'tail-whip'] })); }
const rb = escribirGen5(orig.slice().buffer, base, big); console.log('grande:', rb.cambios.length, rb.noAplicados.slice(-1), 'rom igual', rb.rom.every((x, i) => x === orig[i] || i === 0x14e || i === 0x14f));
