// v2.09: partidas de HeartGold y SoulSilver. El juego solo reescribe las cajas apuntadas como cambiadas: aquí se imita su guardado (src/save.c de
// pret/pokeheartgold) sobre una partida editada y se comprueba que no se pierde nada. uso: node hgss209.mjs partida.sav [semilla]
import fs from 'fs'; const L = '/home/claude/dex-universal/app/src/lib/', P = '/home/claude/dex-universal/app/public/';
const B = await import(L + 'sav/partida.js'), K = await import(L + 'sav/pk5.js'), P4 = await import(L + 'sav/pk4.js'), H = await import(L + 'sav/huevos.js'), { crc16 } = await import(L + 'sav/bw.js'), { rd16, rd32, wr16, wr32 } = K, { cargar } = await import('./base.mjs');
let mal = 0; const ok = (c, t) => { console.log(c ? 'OK ' : 'FALLO', t); mal += !c; }, falla = (f, re) => { try { f(); return false; } catch (e) { return re.test(e.message); } };
const s0 = new Uint8Array(fs.readFileSync(process.argv[2])).slice(0, 0x80000), r0 = B.leerPartida(s0), F = B.FORMATOS.hgss, M = 0x40000, p = cargar(F.oficial), mapa = JSON.parse(fs.readFileSync(P + 'mapas/gen4.json')), PK = B.pkDe(s0), por = new Map(p.especies.filter(e => !e.forma_de).map(e => [e.numero, e])), comp = d => PK.completar(d, por.get(PK.leerCampos(d).especie));
ok(r0.juego === 'hgss' && r0.gen === 4 && !r0.avisos.length, 'se reconoce'); ok(r0.mochila.find(b => b.id === 'balls').items.some(x => x.indice === 492) && r0.mochila.reduce((a, b) => a + b.items.length, 0) === 11 && r0.equipo.at(-1).huevo, 'mochila y equipo que dio el juego');
const bien = (s, h) => [[h, F.normal, 0], [h + F.enCajas, F.cajas, 1]].every(([o, t, i]) => rd32(s, o + t - 12) === t && rd16(s, o + t - 4) === i && rd16(s, o + t - 2) === crc16(s, o, t - 16));
const mitad = s => (bien(s, 0) && (!bien(s, M) || rd32(s, F.normal - 16) >= rd32(s, M + F.normal - 16)) ? 0 : M);
/** Lo que hace el juego al continuar y guardar sin tocar nada */
function guardar(s) {
  const de = mitad(s), a = de ^ M, r = s.slice(), ram = s.slice(de, de + M), C = F.enCajas, marcas = rd32(ram, C + F.cambiadas);
  wr32(ram, C + F.cambiadas, 0); const n = rd32(ram, F.normal - 16) + 1;
  for (const [o, t] of [[0, F.normal], [C, F.cajas]]) { wr32(ram, o + t - 16, n); wr16(ram, o + t - 2, crc16(ram, o, t - 16)); }
  r.set(ram.subarray(0, F.normal), a); for (let b = 0; b < 18; b++) if (marcas & (1 << b)) r.set(ram.subarray(C + b * 4096, C + (b + 1) * 4096), a + C + b * 4096);
  r.set(ram.subarray(C + 18 * 4096, C + F.cajas), a + C + 18 * 4096); return r;
}
const todo = s => JSON.stringify((r => [r.equipo, r.cajas.map(c => [c.nombre, c.pokemon]), r.mochila, r.entrenador])(B.leerPartida(s)), (k, v) => (k === 'off' ? undefined : v));
ok(mitad(guardar(s0)) !== mitad(s0) && todo(guardar(s0)) === todo(s0), 'el guardado imitado alterna las mitades');
// Edición completa: Huevos en todas las cajas libres, mover, nombrar, duplicar, editar
const ent = B.datosEntrenador(s0); ok([7, 8].includes(ent.version) && ent.idioma === 7, `versión ${ent.version}`);
const v = B.cajasVacias(s0), h = H.sortearHuevos({ p, base: p, mapa, cajas: v.length, hab: 'propia', evolucionados: true }); let s = B.escribirCajas(s0, h.map((c, i) => ({ caja: v[i], pk: c.map(x => PK.huevo(x, ent)) })));
s = B.soltarPk(s, { tipo: 'caja', caja: 5, i: 7 }); s = B.moverPk(s, { tipo: 'equipo', i: 1 }, { tipo: 'caja', caja: 5, i: 7 }, comp).buf; s = B.moverPk(s, { tipo: 'caja', caja: 17, i: 29 }, { tipo: 'equipo', i: 1 }, comp).buf; s = B.nombrarCaja(s, 9, 'Ñandú'); s = B.escribirDinero(s, 999999);
{ const g = guardar(s), g2 = guardar(g); ok(!B.leerPartida(g).avisos.length && mitad(g) !== mitad(s) && todo(g) === todo(s), 'tras guardar en el juego está todo'); ok(todo(g2) === todo(s), 'y tras guardar otra vez'); ok(bien(g, 0) && bien(g, M), 'las dos mitades quedan bien'); }
// una sola caja tocada sobre una partida ya guardada dos veces, por cada camino
const base = guardar(guardar(s)), prueba = (t, b) => { const g = guardar(b); ok(bien(g, mitad(b) ^ M) && todo(g) === todo(b) && todo(b) !== todo(base), `${t}: no se pierde`); };
prueba('editar', B.escribirPokemon(base, { tipo: 'caja', caja: 3, i: 4 }, PK.aplicarCambios(B.plano(base, { tipo: 'caja', caja: 3, i: 4 }), { amistad: 3 })));
prueba('mover entre cajas', B.moverPk(base, { tipo: 'caja', caja: 0, i: 0 }, { tipo: 'caja', caja: 12, i: 3 }, comp).buf); prueba('soltar', B.soltarPk(base, { tipo: 'caja', caja: 17, i: 0 })); prueba('nombrar', B.nombrarCaja(base, 17, 'Última'));
{ const b = B.soltarPk(base, { tipo: 'caja', caja: 17, i: 0 }), o = mitad(b) + F.enCajas; wr32(b, o + F.cambiadas, 0); wr16(b, o + F.cajas - 2, crc16(b, o, F.cajas - 16)); ok(!bien(guardar(b), mitad(b) ^ M), 'control: sin apuntar la caja, el guardado del juego saldría dañado'); }
// La copia antigua no se toca, y si la nueva se estropea se abre la otra
{ const o = mitad(s0) ^ M; ok(s.subarray(o, o + M).every((x, i) => x === s0[o + i]), 'la copia antigua no cambia'); const q = guardar(s), n = mitad(q); q[n + 0x100] ^= 255; const r = B.leerPartida(q); ok(r.entrenador.dinero === 999999 && !r.avisos.length, 'bloque normal dañado: la otra copia'); const t = guardar(s), c = mitad(t); t[c + F.enCajas + 50] ^= 255; ok(B.leerPartida(t).avisos.length === 1, 'cajas dañadas: la otra copia, y avisa'); const u = t.slice(); u[(c ^ M) + 0x100] ^= 255; ok(falla(() => B.leerPartida(u), /No se puede editar/), 'mitades cruzadas: no se abre'); }
// Balls de Johto
{ const l = { tipo: 'equipo', i: 0 }, d = B.plano(s0, l), q = (d, b) => PK.leerCampos(PK.aplicarCambios(d, { ball: b })).ball; ok([1, 4, 16, 17, 24].every(b => q(d, b) === b), 'Balls: ida y vuelta'); const j = PK.aplicarCambios(d, { ball: 20 }); ok(j[0x86] === 20 && j[0x83] === 4, 'las suyas van como en el juego'); const pt = new Uint8Array(d); pt[0x5f] = 12; pt[0x86] = 20; ok(PK.leerCampos(pt).ball === 4 && falla(() => PK.aplicarCambios(pt, { ball: 20 }), /HeartGold/), 'un Pokémon de Platino no las lleva'); ok(r0.balls.length === 24 && r0.balls.every(([, o]) => mapa.bolsillos[o] === 'balls'), 'lista de Balls'); }
{ const z = s0.slice(), q = mitad(z); z[q + 0x7e] = 0xff; z[q + 0x83] = 0x07; wr16(z, q + F.normal - 2, crc16(z, q, F.normal - 16)); ok(B.leerPartida(z).entrenador.medallas === 11, 'medallas de Johto y Kanto'); }
// El zumo de bonguri sigue a su Pokémon
{ const z = s0.slice(), q = mitad(z), o = q + F.equipo + F.zumos; for (let i = 0; i < 25; i++) z[o + i] = i + 1; wr16(z, q + F.normal - 2, crc16(z, q, F.normal - 16)); const b = B.moverPk(z, { tipo: 'equipo', i: 0 }, { tipo: 'equipo', i: 3 }, comp).buf; ok([...b.subarray(o, o + 30)].join() === [16, 17, 18, 19, 20, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 1, 2, 3, 4, 5, 21, 22, 23, 24, 25, 0, 0, 0, 0, 0].join(), 'zumos al intercambiar'); const c = B.soltarPk(z, { tipo: 'equipo', i: 0 }); ok(c[o] === 6 && c[o + 19] === 25 && !c[o + 20], 'zumos al quitar el primero'); }
// El Huevo, frente al que crea el juego
{ const ref = B.plano(s0, { tipo: 'equipo', i: 4 }), x = H.sortearHuevos({ p, base: p, mapa, cajas: 1, hab: 'propia' })[0][0], m = PK.huevo(x, ent), mismos = [0x0c, 0x0d, 0x0e, 0x0f, 0x16, 0x17, 0x45, 0x46, 0x47, 0x5f, 0x7b, 0x7c, 0x7d, 0x7f, 0x80, 0x81, 0x82, 0x83, 0x84, 0x85, 0x86, 0x87, ...Array.from({ length: 16 }, (_, i) => 0x68 + i), ...Array.from({ length: 12 }, (_, i) => 0x48 + i)].filter(o => m[o] !== ref[o]); ok(!mismos.length, 'el Huevo lleva lo mismo que uno del juego ' + mismos.map(o => o.toString(16))); }
console.log('FALLOS', mal); process.exit(mal ? 1 : 0);
