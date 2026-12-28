import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
import { calcularReceta } from '/home/claude/dex-universal/app/src/lib/receta.js';
import { cargarFuentes } from '/home/claude/dex-universal/app/src/lib/actualizar.js';
import { PERFILES } from '/home/claude/dex-universal/app/src/lib/dificultad.js';
import { escribirGen5 } from '/home/claude/dex-universal/app/src/lib/rom/gen5-escritura.js';
import { otraVersion, ponerExclusivos } from '/home/claude/dex-universal/app/src/lib/exclusivos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const leer = async rom => (await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id))).paquete;
const fuentes = await cargarFuentes(async id => cargar(id));
const SEC = ['especies', 'movimientos', 'entrenadores', 'zonas', 'regalos', 'objetos_mapa', 'tiendas', 'encuentros', 'maquinas', 'tutores'];
const limpio = (s, x) => { const y = structuredClone(x); delete y.crudo; if (s === "entrenadores") { y.equipo?.forEach(m => { delete m.crudo; delete m.iv; }); } if (s === 'especies') { delete y.descripcion; } if (s === 'movimientos') { delete y.descripcion; delete y.descripcion_de; delete y.descripcion_cambio; } return y; };
let rom = new Uint8Array(fs.readFileSync('/home/claude/roms/fr/pkrofu.gba'));
for (const c of [{ tipo: 'dinero', cantidad: 500 }, { tipo: 'objeto', objeto: 'pearl' }, { tipo: 'gratis' }]) {
  const b = await leer(rom); const R = structuredClone(b);
  R.reglas = { ...R.reglas, parches_gba: { ...(R.reglas.parches_gba ?? {}), recordador: c } };
  const r = escribirGen5(rom.slice().buffer, b, R);
  rom = new Uint8Array(r.rom);
  const b2 = await leer(rom);
  console.log(JSON.stringify(c), '→', r.cambios.filter(x => /Recordador/.test(x)), r.noAplicados, 'releído', JSON.stringify(b2.reglas.parches_gba?.recordador));
  if (c.tipo === 'dinero') fs.writeFileSync('/tmp/rec_dinero.gba', rom);
}
