// Vuelca lo esperado de los entrenadores de una ROM (leída con el lector de la app) en índices del juego
import fs from 'node:fs';
import { leerRomDS } from '/home/claude/dex-universal/app/src/lib/rom/gen5.js';
import { resolver } from '/home/claude/dex-universal/app/src/lib/datos.js';
const P = '/home/claude/dex-universal/app/public/';
const cargar = id => { const p = JSON.parse(fs.readFileSync(P + 'paquetes/' + id + '.json')); return p.manifiesto.extiende ? resolver(cargar(p.manifiesto.extiende), p) : p; };
const mapas = async g => JSON.parse(fs.readFileSync(P + `mapas/gen${g}.json`)), nombres = JSON.parse(fs.readFileSync(P + 'mapas/nombres.json'));
const rom = new Uint8Array(fs.readFileSync(process.argv[2]));
const { paquete: p } = await leerRomDS(async (o, l) => rom.subarray(o, o + l), mapas, nombres, async id => cargar(id));
const num = new Map(p.especies.map(e => [e.id, e.numero]));
const inv = m => { const r = new Map(); for (const [k, v] of Object.entries(m)) if (v && !r.has(v)) r.set(v, +k); return r; };
const iM = inv(p.indices_juego.movimientos), iO = inv(p.indices_juego.objetos);
// Movimientos por defecto (FillMoves de 2.ª gen): recorre el aprendizaje hasta su nivel; si ya lo sabe lo salta; si no hay hueco, desplaza
const esp = new Map(p.especies.map(e => [e.id, e]));
const auto = (sp, lv) => { const mv = []; for (const [l, m] of esp.get(sp).aprendizaje.nivel) { if (l > lv) break; const k = iM.get(m); if (mv.includes(k)) continue; if (mv.length === 4) mv.shift(); mv.push(k); } while (mv.length < 4) mv.push(0); return mv; };
const out = p.entrenadores.map(t => ({ c: t.crudo.clase, n: t.crudo.n, mons: t.equipo.map(m => ({ sp: num.get(m.especie), lv: m.nivel, it: t.con_objetos ? (m.objeto ? iO.get(m.objeto) : 0) : null, mv: t.con_movimientos ? [0, 1, 2, 3].map(k => (m.movimientos[k] ? iM.get(m.movimientos[k]) : 0)) : null, auto: t.con_movimientos ? null : auto(m.especie, m.nivel) })) }));
fs.writeFileSync(process.argv[3], JSON.stringify(out));
console.log(out.length);
