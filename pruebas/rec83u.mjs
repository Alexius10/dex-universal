import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, fijarEntidad } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta, choquesConReceta, quitarChoques } from '/home/claude/dex-universal/app/src/lib/receta.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync('/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc'));
const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const dif = { porcentaje: 15, evolucionar: true, modo: 'tramos', perfil: 'dificil', semilla: 3, jefes: { movimientos: 'logicos', mt: true, ia: true, curas: true, tramos: [{ pokemon: 4, potMin: 0, potMax: 80, objetos: 'bayas' }, { pokemon: 5, potMin: 50, potMax: 0, objetos: 'competitivos' }, { pokemon: 6, potMin: 60, potMax: 0, objetos: 'competitivos' }] } };
const R1 = calcularReceta(base, { dificultad: dif }, null, base.reglas).R;
// Retoque a mano de Pegaso sobre la receta: se guarda la diferencia con R1
const peg = R1.entrenadores.find(t => t.nombre?.includes('PEGASO') || t.nombre?.includes('Pegaso'));
let h = { manifiesto: { id: 'x' }, receta: { dificultad: dif } };
const edit = structuredClone(peg); edit.equipo[0].nivel = 50;
h = fijarEntidad(h, R1, 'entrenadores', edit);
console.log('a mano:', JSON.stringify(h.entrenadores).slice(0, 140));
// Cambiar la dificultad: Pegaso sigue con el retoque (manda), el resto se recalcula
const R2 = calcularReceta(base, { dificultad: { ...dif, porcentaje: 40 } }, null, base.reglas).R;
const P2 = resolver(R2, { ...h, receta: { dificultad: { ...dif, porcentaje: 40 } } });
console.log('Pegaso tras +40:', P2.entrenadores.find(t => t.id === peg.id).equipo.map(m => m.nivel).join(','), '| Antón:', P2.entrenadores.find(t => t.indice === 1 && t.clase !== 'Líder')?.equipo.map(m => m.nivel).join(','));
const ch = choquesConReceta(h, R1, R2);
console.log('choques:', ch.n, ch.lista, 'sobran:', JSON.stringify(ch.sobran).slice(0, 80));
const h2 = quitarChoques(h, ch);
console.log('tras quitar:', h2.entrenadores ?? 'ninguno');
// Un cambio a mano igual que lo que dará la receta sobra y se quita sin preguntar
const hv = fijarEntidad({ manifiesto: { id: 'x' } }, base, 'entrenadores', R1.entrenadores.find(t => t.indice === 1 && t.clase !== 'Líder'));
const c3 = choquesConReceta(hv, base, R1); console.log('igual que receta → choques', c3.n, 'sobran', Object.keys(c3.sobran.entrenadores ?? {}).length);
