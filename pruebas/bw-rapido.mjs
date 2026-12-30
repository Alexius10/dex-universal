// v1.94: Hack rápido en Negro y Blanco. uso: node bw-rapido.mjs negro|blanco [salida.nds]
import fs from 'node:fs'; import { leer, escribir, rom, cuenta, L } from './base.mjs'; const { ok, fin } = cuenta(), g = process.argv[2] ?? 'negro', r = rom(`ds/nb/${g}.nds`), b = await leer(r), J = JSON.stringify;
const { calcularHackRapido, recetaDeRapido } = await import(L + 'hackRapido.js'), { calcularReceta } = await import(L + 'receta.js'), { crearCodigo, leerCodigo, claveJuego } = await import(L + 'codigoRapido.js'), { verificarRom } = await import(L + 'verificarRom.js'), { MEJORAS_BW } = await import(L + 'mejoras.js');
const TODAS = ['limite', 'caramelo', 'repelente', 'correr', 'mt', 'texto', 'obediencia', 'botiquin', 'mo', 'recordador', 'tickets', 'dobles', 'evonac', 'vida', 'miel', 'feebas', 'ivev', 'sinTriples', 'sinDobles'], mejoras = Object.fromEntries(TODAS.map(m => [m, MEJORAS_BW.includes(m)]));
const k = claveJuego(b.manifiesto); ok(k === g, 'clave ' + k);
const BASE = { regMov: false, regEsp: false, salv: true, ent: true, reg: true, movs: true, evo: true, hab: true, habCada: true, suelo: true, variedad: true, semilla: 4242, mejoras };
for (const [nombre, o] of [['todo, difícil', { ...BASE, perfil: 'dificil' }], ['todo al azar, muy difícil, sin quitar los dobles', { ...BASE, perfil: 'muy_dificil', libre: true, sueloLibre: true, semilla: 99, mejoras: { ...mejoras, sinDobles: false } }], ['solo mejoras, normal', { evo: false, perfil: 'normal', semilla: 7, mejoras: { ...mejoras, sinTriples: false } }]]) {
  const cod = crearCodigo(k, o), d = leerCodigo(cod); ok(cod.startsWith(g === 'negro' ? 'FR1-N-' : 'FR1-B-') && d.juego === k && MEJORAS_BW.every(m => !!d.o.mejoras[m] === !!o.mejoras[m]) && !d.o.mejoras.miel && !d.o.mejoras.feebas && !d.o.mejoras.correr, `${nombre}: código ${cod}`);
  const h = calcularHackRapido(b, b, null, o), pg = h.reglas.parches_gba; ok(MEJORAS_BW.every(m => !!pg[m] === !!o.mejoras[m]) && Object.keys(pg).every(m => MEJORAS_BW.includes(m) || m === 'topes'), `${nombre}: mejoras ${Object.keys(pg)}`); console.log(h.resumen.join(' | '));
  const via = q => calcularReceta(b, recetaDeRapido(q), null, b.reglas).R, R0 = via(o); ok(J(R0) === J(via({ ...d.o, semilla: d.o.semilla })), nombre + ': el código da el mismo hack');
  for (const [n, R] of [['directo', { ...b, ...h.porSeccion, reglas: { ...b.reglas, ...h.reglas } }], ['por receta, como la app', { ...R0, ...Object.fromEntries(['tiendas'].filter(s => h.porSeccion[s]).map(s => [s, h.porSeccion[s]])), reglas: { ...b.reglas, ...h.reglas } }]]) {
    const w = escribir(r, b, R), l = await leer(new Uint8Array(w.rom)), v = verificarRom(b, R, l); ok(!w.noAplicados.length, `${nombre}, ${n}: escrito ${w.noAplicados.slice(0, 3)}`); ok(!v.mal.length && !v.extra.length, `${nombre}, ${n}: releído ${v.bien}/${v.total} ${J(v.mal.concat(v.extra).slice(0, 3))}`);
    if (process.argv[3] && n !== 'directo') fs.writeFileSync(process.argv[3].replace('.nds', `_${o.semilla}.nds`), w.rom);
  }
}
const p0 = structuredClone(b); p0.reglas = { ...b.reglas, parches_gba: { sinDobles: true, salvo: [b.entrenadores.find(t => t.combate === 'doble').id], mochila: [{ objeto: 'potion', n: 3 }], recordador: { tipo: 'dinero', cantidad: 300 } } };
const c = calcularHackRapido(p0, b, null, { perfil: 'normal', semilla: 1, mejoras: { sinDobles: true, recordador: true } }).reglas.parches_gba; ok(c.salvo?.length === 1 && c.mochila?.length === 1 && c.recordador.cantidad === 300, 'conserva lo elegido a mano ' + J(c));
fin();
