import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver, capaDe } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { obtenibles, viaPrincipal } from '/home/claude/dex-universal/app/src/lib/obtenibles.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
for (const f of ['/home/claude/roms/cr/Pokemon - Edicion Cristal (Spain).gbc', '/home/claude/roms/fr/pkrofu.gba']) {
  const rom = new Uint8Array(fs.readFileSync(f));
  const base = (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
  const OK = new Set(['salvaje', 'regalo', 'otro', 'evolucion', 'cria']);
  const cuenta = p => { const ob = obtenibles(p); return [...ob].filter(([, x]) => OK.has(viaPrincipal(x))).length; };
  const distintas = p => new Set(p.zonas.flatMap(z => z.metodos.flatMap(m => m.ranuras.map(r => r.especie)))).size;
  console.log(f.split('/').pop().slice(0, 14), 'original: conseguibles', cuenta(base), 'especies salvajes', distintas(base));
  for (const modo of ['zona', 'global', 'hueco']) for (const todos of [false, true]) {
    const { R, resumen } = calcularReceta(base, { aleatorio: { salv: true, modoSalv: modo, todos, ent: false, reg: true, enc: true, semilla: 3, v: 2 } }, null, base.reglas);
    console.log('  ', modo.padEnd(6), todos ? 'todos' : '     ', 'conseguibles', cuenta(R), 'especies salvajes', distintas(R), todos ? `puestos ${resumen.aleatorio.cubiertos} sin sitio ${resumen.aleatorio.sinSitio?.length ?? 0}` : '');
  }
}
