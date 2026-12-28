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
function comparar(R, b2, etiqueta) {
  let mal = 0;
  for (const s of SEC) {
    const A = R[s] ?? [], B = new Map((b2[s] ?? []).map(x => [x.id, x]));
    let n = 0, ej = null;
    for (const x of A) { const y = B.get(x.id); if (!y) { n++; ej ??= [x.id, 'falta']; continue; } if (JSON.stringify(limpio(s, x)) !== JSON.stringify(limpio(s, y))) { n++; if (!ej) { const k = Object.keys(limpio(s, x)).find(k => JSON.stringify(limpio(s, x)[k]) !== JSON.stringify(limpio(s, y)[k])); ej = [x.id, k, JSON.stringify(limpio(s, x)[k])?.slice(0, 160), JSON.stringify(limpio(s, y)[k])?.slice(0, 160)]; } } }
    if (n) { mal += n; console.log(`  ${etiqueta} ${s}: ${n} distintos`, ej); }
  }
  console.log(`${etiqueta}: ${mal ? 'DIFERENCIAS ' + mal : 'todo igual'}`);
}
async function ronda(rom, semilla, etiqueta) {
  const b = await leer(rom);
  const pf = PERFILES.muy_dificil;
  const receta = { regulacion: { movs: { campos: null }, esp: { campos: null } }, aleatorio: { salv: true, ent: true, reg: true, enc: true, mts: true, tut: true, hab: true, objs: true, movs: true, mo: { modo: 'estadisticas' }, semilla }, evo: true, dificultad: { porcentaje: pf.porcentaje, evolucionar: true, modo: 'tramos', perfil: 'muy_dificil', jefes: pf.jefes } };
  const { R } = calcularReceta(b, receta, fuentes, b.reglas);
  // cambios a mano encima
  const ov = otraVersion(b.manifiesto); const x = ponerExclusivos(R.zonas, ov, 'dos'); R.zonas = R.zonas.map(z => x.zonas.find(y => y.id === z.id) ?? z);
  R.especies = R.especies.map(e => e.id === 'pidgey' ? { ...e, nombre: 'Palomo', objetos_salvaje: { comun: 'oran-berry', raro: 'leftovers' } } : e);
  R.movimientos = R.movimientos.map(m => m.id === 'tackle' ? { ...m, nombre: 'Placaje X', potencia: 55 } : m);
  R.entrenadores = R.entrenadores.map(t => t.id === 'entrenador-414' ? { ...t, combate: 'doble', curas: ['revive', 'full-heal'], ia: 7 } : t);
  R.reglas = { ...R.reglas, categoria_dano: 'por_movimiento', parches_gba: { ivev: true, limite: true, topes: {}, caramelo: true, repelente: true, botiquin: true, recordador: true, tickets: true, mo: true, correr: true, texto: true, mt: true, obediencia: true, dobles: true } };
  R.movimientos = R.movimientos.map(m => m.id === 'fire-punch' ? { ...m, categoria: 'fisico' } : m.id === 'bite' ? { ...m, categoria: 'especial' } : m);
  const r = escribirGen5(rom.slice().buffer, b, R);
  console.log(`${etiqueta}: ${r.cambios.length} cambios; no aplicados: ${r.noAplicados.length}`, r.noAplicados.slice(0, 6));
  const out = new Uint8Array(r.rom); const b2 = await leer(out);
  comparar(R, b2, etiqueta);
  console.log('  reglas releídas:', b2.reglas.categoria_dano, JSON.stringify(b2.reglas.parches_gba), b2.movimientos.find(m => m.id === 'fire-punch')?.categoria, b2.movimientos.find(m => m.id === 'bite')?.categoria);
  return out;
}
const f = process.argv[2];
const rom1 = await ronda(new Uint8Array(fs.readFileSync(f)), 111, 'ronda 1');
const rom2 = await ronda(rom1, 222, 'ronda 2 (hack sobre hack)');
fs.writeFileSync('/tmp/todo2_' + f.split('/').pop(), rom2);
