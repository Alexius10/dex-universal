// v1.39: Rubí/Zafiro: «Pokémon de la otra versión» en los dos modos, escribir y releer
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
// v1.40: Torre Batalla de Rubí/Zafiro: leer, viabilidad, aleatorio (los dos modos), escribir y releer
import { torreViable } from '/home/claude/dex-universal/app/src/lib/rom/torre3.js';
import { azarFrente, generador } from '/home/claude/dex-universal/app/src/lib/aleatorio.js';
import { ajustarAFisicoEspecial } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
let fallos = 0; const ok = (c, m) => { if (!c) { fallos++; console.log('FALLO', m); } };
for (const ruta of ['/home/claude/roms/rs/rubi.gba', '/home/claude/roms/rs/zafiro.gba']) {
  const rom = new Uint8Array(fs.readFileSync(ruta)), b = await leer(rom), fl = b.manifiesto.lectura.torreEquipos;
  const T = (b.frente ?? []).filter(x => x.tipo === 'torre');
  console.log(ruta.split('/').pop(), 'torre', T.length, 'flags', fl?.length, 'objetos', b.manifiesto.lectura.objetosFrente?.length, 'malos original', torreViable(T, fl).length);
  ok(T.length === 600 && fl?.length === 100 && b.manifiesto.lectura.objetosFrente.length === 62, 'lectura');
  ok(T.every(x => x.especie && x.movimientos[0] && x.naturaleza), 'campos');
  ok(!torreViable(T, fl).length, 'original viable');
  console.log(' ej.', T[0].especie, T[0].movimientos.join(','), T[0].objeto, T[300].especie, T[599].especie, T[599].objeto);
  // caso malo a propósito: todos Pikachu → no viable y el escritor se niega
  const malo = T.map(x => ({ ...x, especie: 'pikachu' }));
  ok(torreViable(malo, fl).length === 200, 'todos iguales: 200 malos (' + torreViable(malo, fl).length + ')');
  const ed0 = structuredClone(b); ed0.frente = malo;
  const r0 = escribirGen5(rom.slice().buffer, b, ed0); ok(r0.noAplicados.some(s => /colgado/.test(s)), 'escritor se niega'); 
  for (const libre of [false, true]) for (const sem of [1, 2, 3]) {
    const az = azarFrente(b, T, generador(sem), { libre, torreEquipos: fl });
    const m = torreViable(az, fl);
    ok(!m.length, `azar libre=${libre} sem=${sem}: ${m.length} malos`);
    const ed = structuredClone(b); ed.frente = az;
    const r = escribirGen5(rom.slice().buffer, b, ed); ok(!r.noAplicados.length, 'no aplicados ' + r.noAplicados);
    const b2 = await leer(new Uint8Array(r.rom));
    const dif = az.filter((x, i) => JSON.stringify(x) !== JSON.stringify(b2.frente[i]));
    ok(!dif.length, `releída distinta ${dif.length} ${dif[0] && JSON.stringify(dif[0]) + ' ' + JSON.stringify(b2.frente.find(y => y.id === dif[0].id))}`);
    if (sem === 1) console.log(` azar libre=${libre}: cambian ${az.filter((x, i) => x.especie !== T[i].especie).length}; cambios`, r.cambios.filter(s => /Torre/.test(s)).join('; '));
  }
  const aj = ajustarAFisicoEspecial(b, [], T); console.log(' ajuste Físico/Especial:', aj.nf);
}
console.log(fallos ? 'FALLOS ' + fallos : 'TODO BIEN');
