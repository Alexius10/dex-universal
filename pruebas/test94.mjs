// v1.39: Rubí/Zafiro: «Pokémon de la otra versión» en los dos modos, escribir y releer
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { otraVersion, ponerExclusivos } from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log('FALLO', m); } };
const esp = b => new Set(b.zonas.flatMap(z => z.metodos.flatMap(m => (m.ranuras ?? []).map(r => r.especie))));
const R = ['seedot', 'nuzleaf', 'zangoose', 'solrock', 'mawile', 'dusclops'], Z = ['lotad', 'lombre', 'seviper', 'lunatone', 'sableye', 'banette'];
for (const ruta of ['/home/claude/roms/rs/rubi.gba', '/home/claude/roms/rs/zafiro.gba']) {
  const rom = new Uint8Array(fs.readFileSync(ruta)), b = await leer(rom);
  const ov = otraVersion({ ...b.manifiesto }), zaf = /zafiro/.test(ruta), mias = zaf ? Z : R, otras = zaf ? R : Z;
  console.log(ov.esta, '→', ov.otra, 'conOtra', ov.conOtra);
  ok(ov.esta === (zaf ? 'Zafiro' : 'Rubí'), 'lado');
  for (const modo of ['dos', 'otra']) {
    const x = ponerExclusivos(b.zonas, ov, modo);
    ok(!x.sinSitio.length, modo + ' sin sitio ' + x.sinSitio);
    const ed = structuredClone(b), m = new Map(x.zonas.map(z => [z.id, z]));
    ed.zonas = ed.zonas.map(z => m.get(z.id) ?? z);
    const r = escribirGen5(rom.slice().buffer, b, ed); ok(!r.noAplicados.length, 'no aplicados ' + r.noAplicados);
    const b2 = await leer(new Uint8Array(r.rom)), s = esp(b2);
    console.log(' ', modo, x.cambiadas, 'zonas; otras:', otras.map(e => e + ':' + s.has(e)).join(' '), '| propias:', mias.map(e => e + ':' + s.has(e)).join(' '));
    ok(otras.every(e => s.has(e)), modo + ' faltan de la otra');
    ok(modo === 'dos' ? mias.every(e => s.has(e)) : mias.every(e => !s.has(e)), modo + ' propias');
    ok(ponerExclusivos(b2.zonas, ov, 'dos').cambiadas === 0, modo + ' segunda vez no cambia');
  }
}
console.log(fallos ? 'FALLOS ' + fallos : 'TODO BIEN');
