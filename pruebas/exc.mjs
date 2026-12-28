import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { otraVersion, ponerExclusivos } from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
for (const f of ['/home/claude/roms/fr/pkrofu.gba', '/home/claude/roms/vh.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f)); const b = await leer(rom);
  const ov = otraVersion(b.manifiesto);
  const esp = zs => new Set(zs.flatMap(z => z.metodos.flatMap(m => (m.ranuras ?? []).map(r => r.especie))));
  for (const modo of ['dos', 'otra']) {
    const x = ponerExclusivos(b.zonas, ov, modo);
    const zonas = b.zonas.map(z => x.zonas.find(y => y.id === z.id) ?? z);
    const s = esp(zonas); const faltan = [...ov.mapa.values()].filter(y => !s.has(y)); const quedan = [...ov.mapa.keys()].filter(y => s.has(y));
    const x2 = ponerExclusivos(zonas, ov, modo);
    console.log(ov.esta, modo, 'zonas', x.cambiadas, 'sinSitio', x.sinSitio, 'faltan', faltan, 'propios que quedan', quedan.length, '| 2.ª vez cambia', x2.cambiadas);
    if (modo === 'dos') {
      const R = { ...b, zonas };
      const r = escribirGen5(rom.slice().buffer, b, R); const b2 = await leer(new Uint8Array(r.rom));
      console.log('  escrito', r.cambios.length, r.noAplicados.slice(0, 2), 'releído igual', JSON.stringify(b2.zonas.map(z => z.metodos.map(m => (m.ranuras ?? []).map(q => q.especie)))) === JSON.stringify(zonas.map(z => z.metodos.map(m => (m.ranuras ?? []).map(q => q.especie)))));
      const z1 = zonas.find(z => /Ruta 24/.test(z.nombre)); console.log('  ', z1?.nombre, z1?.metodos[0].ranuras.map(q => q.especie + q.nivel_min).join(' '));
    }
  }
}
{ const b = await leer(new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba')));
for (const z of b.zonas) for (const m of z.metodos) if ((m.ranuras ?? []).some(r => r.especie === 'qwilfish')) console.log(z.nombre, m.clave, m.ranuras.map(r => r.especie + r.prob).join(' ')); }
