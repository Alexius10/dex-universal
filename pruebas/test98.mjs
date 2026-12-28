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
const SEC = ['especies', 'movimientos', 'entrenadores', 'zonas', 'regalos', 'objetos_mapa', 'tiendas', 'encuentros', 'maquinas', 'tutores', 'frente'];
const limpio = (s, x) => { const y = structuredClone(x); delete y.crudo; if (s === "entrenadores") { y.equipo?.forEach(m => { delete m.crudo; delete m.iv; }); } if (s === 'especies') { delete y.descripcion; } if (s === 'movimientos') { delete y.descripcion; delete y.descripcion_de; delete y.descripcion_cambio; } return y; };
function comparar(R, b2, etiqueta) {
  let mal = 0;
  for (const s of SEC) {
    const A = R[s] ?? [], B = new Map((b2[s] ?? []).map(x => [x.id, x]));
    let n = 0, ej = null;
    for (const x of A) { const y = B.get(x.id); if (!y) { n++; ej ??= [x.id, 'falta']; continue; } if (JSON.stringify(limpio(s, x)) !== JSON.stringify(limpio(s, y))) { n++; if (!ej) { const k = Object.keys(limpio(s, x)).find(k => JSON.stringify(limpio(s, x)[k]) !== JSON.stringify(limpio(s, y)[k])); const X = limpio(s, x)[k], Y = limpio(s, y)[k]; const k2 = X && typeof X === "object" && !Array.isArray(X) ? Object.keys(X).find(j => JSON.stringify(X[j]) !== JSON.stringify(Y?.[j])) : null; ej = [x.id, k, k2, JSON.stringify(k2 ? X[k2] : X)?.slice(0, 300), JSON.stringify(k2 ? Y?.[k2] : Y)?.slice(0, 300)]; } } }
    if (n) { mal += n; console.log(`  ${etiqueta} ${s}: ${n} distintos`, ej); }
  }
  console.log(`${etiqueta}: ${mal ? 'DIFERENCIAS ' + mal : 'todo igual'}`);
}
async function ronda(rom, semilla, etiqueta) {
  const b = await leer(rom);
  // v1.40: todo a la vez: Físico/Especial (con ajuste), las mejoras del juego, exclusivos, Frente/Torre
  const juego = b.manifiesto.juego_base;
  const of = new Map(cargar('diamante-perla').movimientos.map(m => [m.id, m.categoria]));
  b.movimientos = b.movimientos.map(m => (of.get(m.id) === 'fisico' || of.get(m.id) === 'especial' ? { ...m, categoria: of.get(m.id) } : m));
  const reglas = { ...b.reglas, categoria_dano: 'por_movimiento', parches_gba: { tickets: true, texto: true, mt: true, obediencia: true, caramelo: true, repelente: true, botiquin: true, correr: true, mo: true, dobles: true, recordador: { tipo: 'gratis' }, limite: true, topes: {}, ...(juego === 'e' ? { tutores: true } : {}) } };
  const pf = PERFILES.muy_dificil;
  const receta = { regulacion: { movs: { campos: null }, esp: { campos: null } }, aleatorio: { salv: true, ent: true, reg: true, enc: true, mts: true, tut: true, hab: true, objs: true, movs: true, mo: { modo: 'estadisticas' }, semilla, fre: 'libre' }, evo: true, dificultad: { porcentaje: pf.porcentaje, evolucionar: true, modo: 'tramos', perfil: 'muy_dificil', jefes: pf.jefes } };
  const { R } = calcularReceta(b, receta, fuentes, reglas);
  R.reglas = reglas;
  const ov = otraVersion(b.manifiesto); if (ov) { const x = ponerExclusivos(R.zonas, ov, 'dos'); const m = new Map(x.zonas.map(z => [z.id, z])); R.zonas = R.zonas.map(z => m.get(z.id) ?? z); }
  // cambios a mano encima
  
  R.especies = R.especies.map(e => e.id === 'pidgey' ? { ...e, nombre: 'Palomo', objetos_salvaje: { comun: 'oran-berry', raro: 'leftovers' } } : e);
  R.movimientos = R.movimientos.map(m => m.id === 'tackle' ? { ...m, nombre: 'Placaje X', potencia: 55 } : m);
  R.entrenadores = R.entrenadores.map(t => t.id === 'entrenador-265' ? { ...t, combate: 'doble', curas: ['revive', 'full-heal'], ia: 7 } : t);
  const r = escribirGen5(rom.slice().buffer, b, R);
  console.log(`${etiqueta}: ${r.cambios.length} cambios; no aplicados: ${r.noAplicados.length}`, r.noAplicados.slice(0, 6));
  const out = new Uint8Array(r.rom); const b2 = await leer(out);
  comparar(R, b2, etiqueta);
  const pg = x => { const y = { ...(x ?? {}) }; delete y.topes; delete y.final; return JSON.stringify(Object.keys(y).sort().map(k => [k, y[k]])); };
  console.log(`${etiqueta}: mejoras releídas ${pg(b2.reglas.parches_gba) === pg(reglas.parches_gba) ? 'iguales' : 'DISTINTAS ' + pg(b2.reglas.parches_gba) + ' / ' + pg(reglas.parches_gba)}; división ${b2.reglas.categoria_dano}`); if (process.env.DBG) { console.log("R", (R.tutores ?? []).map(t => t.id + ":" + t.movimiento).join(" ")); console.log("L", (b2.tutores ?? []).map(t => t.id + ":" + t.movimiento).join(" ")); console.log("B", (b.tutores ?? []).map(t => t.id + ":" + t.movimiento).join(" ")); }
  return out;
}
const f = process.argv[2];
const rom1 = await ronda(new Uint8Array(fs.readFileSync(f)), 111, 'ronda 1');
const rom2 = await ronda(rom1, 222, 'ronda 2 (hack sobre hack)');
fs.writeFileSync('/tmp/todo_' + f.split('/').pop(), rom2);
