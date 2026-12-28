import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { tamEntrenador2, localizarEnt2, localizarCodigo2 } from '/home/claude/dex-universal/app/src/lib/rom/entrenadores2.js';
import { mejoresMovimientos } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { crearBPSPaginas, crc32 } from '/home/claude/dex-universal/app/src/lib/rom/nds-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const orig = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const leer = async buf => (await leerRomDS(async (o, l) => buf.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const b = await leer(orig);
const L = localizarEnt2(orig), C = localizarCodigo2(orig, L);
console.log('espacio', b.manifiesto.lectura.espacio_entrenadores, 'código', Object.fromEntries(Object.entries(C).filter(([k]) => k !== 'dir').map(([k, v]) => [k, v.toString(16)])));
const ed = structuredClone(b), esp = new Map(b.especies.map(e => [e.id, e])), movs = new Map(b.movimientos.map(m => [m.id, m]));
const it = b.objetos.find(o => o.id === 'oran-berry')?.id ?? b.objetos[3].id;
for (const t of ed.entrenadores) { t.con_movimientos = true; t.con_objetos = true; t.equipo.forEach((m, i) => { m.movimientos = mejoresMovimientos(esp.get(m.especie), m.nivel, movs); m.objeto = i === 0 ? it : null; }); }
// y uno con 6 Pokémon
Object.assign(ed.entrenadores[0], { equipo: [...Array(6)].map((_, i) => ({ especie: ['pidgeot','noctowl','skarmory','dodrio','fearow','xatu'][i], nivel: 30 + i, objeto: null, movimientos: ['tackle', 'gust'] })) });
console.log('tamaño', ed.entrenadores.reduce((s, t) => s + tamEntrenador2(t), 0));
const r = escribirGen5(orig.slice().buffer, b, ed); console.log(r.cambios.slice(-2), r.noAplicados);
fs.writeFileSync('/tmp/tras.gbc', r.rom);
const re = await leer(r.rom); console.log('releídos', re.entrenadores.length, re.entrenadores.slice(0,2).map(t=>t.id), re.manifiesto.notas.slice(0,300));
const lt = t => JSON.stringify([t.con_movimientos, t.con_objetos, t.equipo.map(m => [m.especie, m.nivel, m.objeto, m.movimientos])]);
const reE = new Map(re.entrenadores.map(t => [t.id, t])); console.log('releídos', re.entrenadores.length, 'distintos', ed.entrenadores.filter(t => lt(t) !== lt(reE.get(t.id))).length, 'nombres iguales', re.entrenadores.every((t, i) => t.nombre === b.entrenadores[i].nombre));
const resto = x => JSON.stringify({ ...x, entrenadores: null, manifiesto: null }); console.log('resto igual', resto(re) === resto(b));
fs.writeFileSync('/tmp/tras.gbc', r.rom); fs.writeFileSync('/tmp/tras.bps', crearBPSPaginas(r.rom, r.paginas, crc32(orig)));
const t1 = ed.entrenadores[5]; console.log(lt(t1)); console.log(lt(reE.get(t1.id)));
