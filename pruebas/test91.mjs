// v1.36: ajuste de ataques según Físico/Especial (sin azar), entrenadores y Frente Batalla
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, capaDe, resumenReceta } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log('FALLO', m); } else console.log('ok', m); };
const ROM = process.argv[2] ?? '/home/claude/roms/em/ind-pes.gba';
const rom = new Uint8Array(fs.readFileSync(ROM));
const b = await leer(rom);
const of = new Map(cargar('diamante-perla').movimientos.map(m => [m.id, m.categoria]));
const movs = b.movimientos.filter(m => (of.get(m.id) === 'fisico' || of.get(m.id) === 'especial')).map(m => ({ id: m.id, categoria: of.get(m.id) }));
const hijo = { manifiesto: { id: 'h', extiende: b.manifiesto.id }, reglas: { categoria_dano: 'por_movimiento' }, movimientos: movs };
const capa = await capaDe(b, hijo, []);
const res = resumenReceta(b, hijo); console.log('resumen', res);
const nm = new Map(b.movimientos.map(m => [m.id, m.nombre]));
const dif = (A, B) => A.map((t, i) => [t, B[i]]).filter(([x, y]) => JSON.stringify(x) !== JSON.stringify(y));
const ce = dif(b.entrenadores, capa.entrenadores);
for (const [x, y] of [...ce.slice(0, 3), ...ce.filter(([x]) => /Plubio|Máximo|Blasco/.test(x.nombre))]) console.log(x.nombre, x.equipo.map((m, k) => `${m.especie}: ${m.movimientos.map(id => nm.get(id)).join('/')} → ${y.equipo[k].movimientos.map(id => nm.get(id)).join('/')}`).filter((s, k) => JSON.stringify(x.equipo[k].movimientos) !== JSON.stringify(y.equipo[k].movimientos)).join(' | '));
ok(ce.length > 0 && ce.length === res.ajuste?.entrenadores, `entrenadores ajustados: ${ce.length}`);
// todos los cambios son solo de movimientos
ok(ce.every(([x, y]) => x.equipo.every((m, k) => m.especie === y.equipo[k].especie && m.nivel === y.equipo[k].nivel)), 'solo cambian movimientos');
if (b.frente) {
  const cf = dif(b.frente, capa.frente);
  const sn = cf.filter(([x]) => x.especie === 'snorlax');
  console.log('Snorlax:', sn.slice(0, 3).map(([x, y]) => `${x.movimientos.map(id => nm.get(id)).join('/')} → ${y.movimientos.map(id => nm.get(id)).join('/')}`));
  ok(cf.length === res.ajuste?.frente && cf.length > 0, `Frente ajustados: ${cf.length}`);
  ok(!capa.frente.some(x => x.especie === 'snorlax' && x.movimientos.includes('shadow-ball')), 'ningún Snorlax con Bola Sombra');
}
// Determinista: otra vez igual
const capa2 = await capaDe(b, structuredClone(hijo), []);
ok(JSON.stringify(capa2.entrenadores) === JSON.stringify(capa.entrenadores), 'sin azar (mismo resultado)');
// Desactivado: sin cambios
const capa3 = await capaDe(b, { ...hijo, reglas: { ...hijo.reglas, ajustar_categoria: false } }, []);
ok(dif(b.entrenadores, capa3.entrenadores).length === 0, 'con la casilla quitada no cambia nada');
// Sin división: sin capa
ok(await capaDe(b, { manifiesto: hijo.manifiesto }, []) === b, 'sin división no hay capa');
// Generar y releer
const ed = resolver(capa, hijo);
const r = escribirGen5(rom.slice().buffer, b, ed);
const b2 = await leer(new Uint8Array(r.rom));
ok(JSON.stringify(b2.entrenadores.map(t => t.equipo)) === JSON.stringify(ed.entrenadores.map(t => t.equipo)), 'releído igual (entrenadores)');
if (b.frente) ok(JSON.stringify(b2.frente.map(x => x.movimientos)) === JSON.stringify(ed.frente.map(x => x.movimientos)), 'releído igual (Frente)');
console.log(r.noAplicados.length ? 'no aplicados: ' + r.noAplicados.join(' | ') : '');
console.log(fallos ? `FALLOS: ${fallos}` : 'TODO BIEN');
