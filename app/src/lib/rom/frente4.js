// v1.62: Frente Batalla de Platino.
// · pl_btdpm.narc: Pokémon de 16 bytes (especie, 4 movimientos, reparto de esfuerzo en bits PS/At/Def/Vel/AtE/DefE, naturaleza,
//   objeto, forma). Los n.º 1-950 los usan los rivales de la Torre, la Ruleta y el Castillo y los de alquiler de la Fábrica.
// · pl_btdtr.narc: entrenadores (clase, cuántos, lista de n.º de Pokémon). 0-299 rivales, 300-304 acompañantes, 305-314 Ases.
// · pl_bsdpm.narc: los 477 rivales de la Sala Batalla, uno a uno. El overlay 104 (80 en HeartGold y SoulSilver) repite su especie y sus tipos en dos tablas.
// En el juego, los Ases comparten Pokémon con rivales corrientes: al escribir se les da copia propia (n.º 951 en adelante).
import { pwtViable5, escribirPWT5, esPWT5 } from './pwt5.js'; // v2.00
const u16 = (d, o) => d[o] | (d[o + 1] << 8), p16 = v => [v & 255, (v >> 8) & 255];
// v1.69: Diamante y Perla solo tienen la Torre Batalla, con archivos de la misma forma: 950 Pokémon, 300 rivales, 5 acompañantes y Jericor
export const RUTAS_FRENTE4 = { pt: { mons: 'battle/b_pl_tower/pl_btdpm.narc', ent: 'battle/b_pl_tower/pl_btdtr.narc', sala: 'battle/b_pl_stage/pl_bsdpm.narc' }, dp: { mons: 'battle/b_tower/btdpm.narc', ent: 'battle/b_tower/btdtr.narc' },
  // v1.83: HeartGold y SoulSilver llevan los tres archivos de Platino, byte a byte, y el mismo código en otro overlay
  hgss: { mons: 'a/2/0/3', ent: 'a/2/0/2', sala: 'a/2/0/4' },
  // v1.94: Metro Batalla de Negro y Blanco: misma forma, con 988 Pokémon y los Jefes Metro como Ases. (a/1/6/8 y a/1/6/9 son los de Platino, que ya nadie usa)
  bw: { mons: 'a/2/1/4', ent: 'a/2/1/5' },
  // v2.00: Negro 2 y Blanco 2 llevan los mismos dos archivos, byte a byte. Lo demás (PWT…), en pwt5.js
  b2w2: { mons: 'a/2/1/1', ent: 'a/2/1/2' } };
export const conMetro = juego => juego === 'bw' || juego === 'b2w2';
/** Cómo se llama en cada juego */
export const nombreFrente = juego => juego === 'b2w2' ? 'Metro Batalla y PWT' : juego === 'bw' ? 'Metro Batalla' : ['rs', 'dp'].includes(juego) ? 'Torre Batalla' : 'Frente Batalla';
export const monsFrente = juego => `Pokémon ${['rs', 'dp'].includes(juego) ? 'de la' : 'del'} ${nombreFrente(juego)}`;
const N = 950, N5 = 988, N_SALA = 477, OVS = { pt: 104, hgss: 80 };
export const NATURALEZAS4 = ['hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious', 'jolly', 'naive', 'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky'];
// Ases con equipo propio: [entrenador, instalación, combate]. Argenta (Sala) y Espinal (Fábrica) usan las listas comunes.
export const ASES4 = [['Jericor', 'Torre Batalla', 305, 306], ['Delila', 'Ruleta Batalla', 311, 312], ['Kokuran', 'Castillo Batalla', 313, 314]];
// v1.94: Jefes Metro [jefe, línea, primer combate, segundo combate, los dos trenes]. En los Combates Múltiples luchan juntos y ninguno repite Pokémon del otro
export const ASES5 = [['Fero', 'Combate Individual', 307, 308, ['Tren Individual', 'Supertrén Individual']], ['Caril', 'Combate Doble', 309, 310, ['Tren Doble', 'Supertrén Doble']], ['Fero', 'Combate Múltiple', 311, 313, ['Tren Multi', 'Supertrén Multi']], ['Caril', 'Combate Múltiple', 312, 314, ['Tren Multi', 'Supertrén Multi']]];
/** Dónde acaba cada tramo de la lista (para no repetir Pokémon dentro de un tramo al sortear) */
export const TRAMOS_FRENTE = { 4: [150, 250, 350, 486, 622, 758, 894, 950], 5: [66, 132, 170, 208, 296, 383, 471, 558, 646, 733, 821, 908, 988] };
export const esMetro = frente => (frente ?? []).some(x => x.id === `bf-${N5}`);
const MIN_METRO = 6; // especies distintas que necesita la lista de un rival: saca hasta 4 sin repetir las de su compañero
// Tramos de la lista de los que salen los Pokémon de la Fábrica (código del juego)
const TRAMOS = [[1, 150], [151, 250], [251, 350], [351, 486], [487, 622], [623, 758], [759, 894], [351, 950], [623, 950], [759, 950]];
// Tramos de la Sala según el rango del tipo elegido (el último de cada tramo no lo visita el juego)
const RANGOS = [[1, 154, 'rangos 1 y 2'], [1, 270, 'rangos 3 a 5'], [155, 375, 'rangos 6 a 8'], [271, 477, 'rangos 9 y 10']];
const MIN_SALA = 3; // el Pokémon del jugador, el del combate anterior y uno más

const lista = d => { const n = u16(d, 2); return Array.from({ length: n }, (_, k) => u16(d, 4 + 2 * k)); };

/** archivos: { mons, ent, sala } (listas de registros); ids: { esp, mov, obj } → { lista, lectura } o null */
export function leerFrente4({ mons, ent, sala }, { esp, mov, obj }, metro = false) {
  const N_ = metro ? N5 : N;
  if (mons.length <= N_ || (metro && ent.length < 315) || ent.length < (sala ? 315 : 307) || (sala && sala.length <= N_SALA)) return null;
  const leer = (d, resto) => ({ ...resto, especie: esp(u16(d, 0)), movimientos: [0, 1, 2, 3].map(k => { const v = u16(d, 2 + 2 * k); return v ? mov(v) ?? null : null; }), objeto: u16(d, 12) ? obj(u16(d, 12)) ?? null : null, naturaleza: NATURALEZAS4[d[11]] ?? 'hardy', evs: d[10] & 63 });
  const out = [];
  for (let n = 1; n <= N_; n++) out.push(leer(mons[n], { id: `bf-${n}`, tipo: 'frente' }));
  (metro ? ASES5 : ASES4).forEach(([quien, sitio, a, b, trenes], f) => [a, b].forEach((t, s) => ent[t] && lista(ent[t]).forEach((n, k, l) => { if (mons[n] && l.indexOf(n) === k) out.push(leer(mons[n], { id: `as-${f}-${s}-${k}`, tipo: 'as', lugar: trenes ? `${quien} (${trenes[s]})` : `${quien} (${sitio}), ${s ? 'segundo' : 'primer'} combate` })); })));
  if (sala) for (let n = 1; n <= N_SALA; n++) out.push(leer(sala[n], { id: `sb-${n}`, tipo: 'sala' }));
  // Listas distintas de los rivales y acompañantes (varios comparten la misma)
  const vistas = new Map();
  for (let t = metro ? 1 : 0; t <= (metro ? 306 : 304); t++) { const l = [...new Set(lista(ent[t]))].sort((x, y) => x - y), k = l.join(); if (!vistas.has(k)) vistas.set(k, { l, n: 0 }); vistas.get(k).n++; }
  return { lista: out, equipos: [...vistas.values()].map(x => [x.n, ...x.l]) };
}

/** ¿Puede quedarse sin salida el sorteo de 3 Pokémon sin especie ni objeto repetidos? (ir sin objeto cuenta como un objeto) */
function sinSalida(c) {
  const cE = new Map(), cO = new Map(), uno = new Map();
  for (const x of c) { const o = x.objeto ?? ''; cE.set(x.especie, (cE.get(x.especie) ?? 0) + 1); cO.set(o, (cO.get(o) ?? 0) + 1); uno.set(`${x.especie}|${o}`, [x.especie, o]); }
  const L = [...uno.values()], mE = Math.max(0, ...cE.values()), mO = Math.max(0, ...cO.values());
  if (c.length > 2 * mE + 2 * mO) return false; // pase lo que pase con los dos primeros, queda alguno
  const libre = (x, y) => x[0] !== y[0] && x[1] !== y[1];
  if (!L.length) return true;
  for (const a of L) {
    const r = L.filter(y => libre(a, y)); if (!r.length) return true;
    for (const b of r) if (!r.some(y => libre(b, y))) return true;
  }
  return false;
}
const suma = (l, clave, n) => { const m = new Map(); for (const x of l) m.set(clave(x), (m.get(clave(x)) ?? 0) + 1); return [...m.values()].sort((a, b) => b - a).slice(0, n).reduce((a, b) => a + b, 0); };

/** Qué dejaría colgado al juego: [{ que, texto, ids }]. tiposDe(especie) → [tipo, tipo] */
export function frenteViable4(frente, equipos, tiposDe) {
  const malos = [], F = new Map(frente.filter(x => x.tipo === 'frente').map(x => [Number(x.id.slice(3)), x]));
  if (F.size === N5) { // v1.94: el Metro deja repetir objeto si no hay más remedio (pone otro); la especie, nunca
    for (const q of equipos ?? []) { if (!Array.isArray(q)) continue; const [n, ...l] = q, c = l.map(k => F.get(k)).filter(Boolean); if (new Set(c.map(x => x.especie)).size < MIN_METRO) malos.push({ que: 'equipo', n, ids: c.map(x => x.id), texto: `${n} ${n === 1 ? 'rival tendría' : 'rivales tendrían'} menos de ${MIN_METRO} Pokémon distintos en su lista` }); }
    for (const s of [0, 1]) for (const [g, quien] of [[[0], `Fero (${ASES5[0][4][s]})`], [[1], `Caril (${ASES5[1][4][s]})`], [[2, 3], `Fero y Caril (${ASES5[2][4][s]})`]]) {
      const c = frente.filter(x => g.some(f => x.id.startsWith(`as-${f}-${s}-`)));
      if (new Set(c.map(x => x.especie)).size < c.length) malos.push({ que: 'as', ids: c.map(x => x.id), texto: `${quien} ${g.length > 1 ? 'llevarían' : 'llevaría'} dos Pokémon iguales` });
    }
    malos.push(...pwtViable5(frente, equipos)); // v2.00
    return malos;
  }
  if (F.size && equipos) {
    for (const [n, ...l] of equipos) {
      const c = l.map(k => F.get(k)).filter(Boolean);
      if (sinSalida(c) || new Set(c.map(x => x.especie)).size < 4) malos.push({ que: 'equipo', n, ids: c.map(x => x.id), texto: `${n} ${n === 1 ? 'rival no podría' : 'rivales no podrían'} formar equipo (Pokémon distintos con objetos distintos)` });
    }
    // Fábrica: hasta 15 Pokémon ya elegidos bloquean su especie y su objeto. En el original, el tramo 759-950 llega a 201
    if (frente.some(x => x.tipo === 'sala')) for (const [a, b] of TRAMOS) { // Diamante y Perla no tienen Fábrica ni Sala
      const c = []; for (let k = a; k <= b; k++) if (F.has(k)) c.push(F.get(k));
      if (suma(c, x => x.especie, 15) + suma(c, x => x.objeto ?? '', 15) > (a === 759 && b === 950 ? 201 : c.length - 1)) malos.push({ que: 'fabrica', ids: c.map(x => x.id), texto: `en la Fábrica Batalla, los Pokémon n.º ${a} a ${b} repiten demasiado los mismos Pokémon u objetos` });
    }
  }
  // Ases: sacan 3 de su lista
  for (const [f, [quien]] of ASES4.entries()) for (const s of [0, 1]) {
    const c = frente.filter(x => x.id.startsWith(`as-${f}-${s}-`));
    if (c.length && sinSalida(c)) malos.push({ que: 'as', ids: c.map(x => x.id), texto: `${quien} no podría formar su equipo del ${s ? 'segundo' : 'primer'} combate (3 Pokémon distintos con objetos distintos)` });
  }
  malos.push(...salaViable4(frente, tiposDe));
  return malos;
}
/** Sala Batalla: de cada tipo tiene que haber al menos 3 en cada tramo de rangos */
export function salaViable4(frente, tiposDe) {
  const S = frente.filter(x => x.tipo === 'sala'), malos = [];
  if (!S.length || !tiposDe) return malos;
  const T = [...new Set(TIPOS4)];
  for (const [a, b, r] of RANGOS) {
    const n = new Map(T.map(t => [t, new Map()]));
    for (const x of S) { const k = Number(x.id.slice(3)); if (k >= a && k < b) for (const t of new Set(tiposDe(x) ?? [])) if (n.has(t)) n.get(t).set(x.especie, (n.get(t).get(x.especie) ?? 0) + 1); }
    // v1.83: el juego no saca ninguno igual que el tuyo; quitando el que más se repite, tienen que quedar otros dos
    for (const [t, l] of n) { const c = [...l.values()].reduce((x, y) => x + y, 0), mx = Math.max(0, ...l.values()); if (c - mx < MIN_SALA - 1) malos.push({ que: 'sala', tipo: t, tramo: [a, b], ids: S.filter(x => { const k = Number(x.id.slice(3)); return k >= a && k < b; }).map(x => x.id), texto: c < MIN_SALA ? `en la Sala Batalla quedarían ${c} Pokémon de tipo ${NOM_T[t] ?? t} en los ${r}, y hacen falta ${MIN_SALA}` : `en la Sala Batalla quedarían ${c} Pokémon de tipo ${NOM_T[t] ?? t} en los ${r}, y ${mx} son el mismo: hacen falta al menos dos más` }); }
  }
  return malos;
}
export const TIPOS4 = ['normal', 'fighting', 'flying', 'poison', 'ground', 'rock', 'bug', 'ghost', 'steel', 'fire', 'water', 'grass', 'electric', 'psychic', 'ice', 'dragon', 'dark'];
const NOM_T = { normal: 'Normal', fighting: 'Lucha', flying: 'Volador', poison: 'Veneno', ground: 'Tierra', rock: 'Roca', bug: 'Bicho', ghost: 'Fantasma', steel: 'Acero', fire: 'Fuego', water: 'Agua', grass: 'Planta', electric: 'Eléctrico', psychic: 'Psíquico', ice: 'Hielo', dragon: 'Dragón', dark: 'Siniestro' };
export const colgaria = malos => `${malos[0].texto[0].toUpperCase()}${malos[0].texto.slice(1)}${malos.length > 1 ? ` (y ${malos.length - 1} aviso${malos.length === 2 ? '' : 's'} más)` : ''}. El juego se quedaría colgado buscando.`;

/** Tablas del overlay con la especie y los tipos de cada Pokémon de la Sala; sitio de la cuenta que falla */
function tablasSala(d, sala) {
  const esp = []; for (let n = 1; n <= N_SALA; n++) esp.push(u16(sala[n], 0));
  let o = -1;
  for (let i = 0; i + N_SALA * 6 <= d.length; i += 2) { let k = 0; while (k < N_SALA && u16(d, i + 2 * k) === esp[k]) k++; if (k === N_SALA) { if (o >= 0) return null; o = i; } }
  if (o < 0) return null;
  const t = o + N_SALA * 2; for (let k = 0; k < N_SALA * 2; k++) if (u16(d, t + 2 * k) > 17) return null;
  return { esp: o, tip: t };
}
/** El juego puede empezar a buscar por un sitio al que no vuelve; si ya no quedan rivales nuevos de ese tipo, no acabaría. Se
 *  quita ese sitio del sorteo (sumar 1 → sumar 0). */
function arreglarSorteo(d, poner) {
  const P = [0x04, 0x98, 0x41, 0x88, 0x00, 0x88, 0x08, 0x1a, -1, 0x1c, 0x00, 0x04, 0x05, 0x0c]; let o = -1;
  for (let i = 0; i + P.length <= d.length; i += 2) if (P.every((v, k) => v < 0 || d[i + k] === v)) { if (o >= 0) return false; o = i; }
  if (o < 0 || (d[o + 8] !== 0x40 && d[o + 8] !== 0x00)) return false;
  if (d[o + 8] === 0x40) poner(o + 8, [0x00]);
  return true;
}

/** ar: { mons, ent, sala } (listas que se modifican), C: código (o función que lo da), ix: { esp, mov, obj, tipo } */
export function escribirFrente4(ar, C, base, editado, ix) {
  const cambios = [], no = [], toca = { mons: false, ent: false, sala: false }, metro = conMetro(base.manifiesto.juego_base), ASES = metro ? ASES5 : ASES4, N_ = metro ? N5 : N, F_ = metro ? 'Metro Batalla' : ar.sala ? 'Frente Batalla' : 'Torre Batalla';
  const B = new Map((base.frente ?? []).map(x => [x.id, x])), J = JSON.stringify;
  const edT = (editado.frente ?? []).filter(x => B.has(x.id) && J(x) !== J(B.get(x.id))), ed = edT.filter(x => !esPWT5(x)), edP = edT.filter(esPWT5);
  const eB = new Map(base.especies.map(e => [e.id, e])), eN = new Map(editado.especies.map(e => [e.id, e]));
  const tN = x => eN.get(x.especie)?.tipos ?? [], tiposCambian = (base.frente ?? []).some(x => x.tipo === 'sala') && editado.especies.some(e => eB.has(e.id) && J(e.tipos) !== J(eB.get(e.id).tipos));
  if (!edT.length && !tiposCambian) return { cambios, noAplicados: no, toca };
  if (edT.length) {
    const mira = (f, t) => frenteViable4(f, base.manifiesto.lectura?.equiposFrente, ed.some(x => x.tipo === 'sala') ? t : null);
    const ya = new Set(mira(base.frente, x => eB.get(x.especie)?.tipos ?? []).map(m => m.texto)); // v1.83: lo que ya traía la ROM no impide arreglarla
    const malos = mira(editado.frente, tN).filter(m => !ya.has(m.texto));
    if (malos.length) return { cambios, noAplicados: [`${F_}: no se escribe. ${colgaria(malos)}`], toca };
  }
  if (edP.length) { const r = escribirPWT5(ar, edP, ix, F_); cambios.push(...r.cambios); no.push(...r.noAplicados); for (const k of r.toca) toca[k] = true; } // v2.00
  const antesSala = (ar.sala ?? []).slice(); // para encontrar las tablas del código tal como están en la ROM
  const bytes = (x, d0) => {
    const sp = ix.esp(x.especie), ms = x.movimientos.filter(Boolean).slice(0, 4).map(m => ix.mov(m)), it = x.objeto ? ix.obj(x.objeto) : 0, nat = NATURALEZAS4.indexOf(x.naturaleza);
    if (sp == null || !ms.length || ms.some(m => m == null) || it == null || nat < 0 || (ar.sala && !(x.evs & 63))) return null; // dos Pokémon de la Torre de Diamante y Perla van sin esfuerzo en el original
    while (ms.length < 4) ms.push(0);
    return Uint8Array.from([...p16(sp), ...ms.flatMap(p16), x.evs & 63, nat, ...p16(it), ...(u16(d0, 0) === sp ? [d0[14], d0[15]] : [0, 0])]);
  };
  // Ases: copia propia la primera vez que se toca algo de la lista común
  const suyo = new Map();
  if (ed.some(x => x.tipo !== 'sala')) ASES.forEach(([, , a, b], f) => [a, b].forEach((t, s) => {
    if (!ar.ent[t]) return;
    const l = lista(ar.ent[t]);
    if (l.some(n => n <= N_)) { const d = ar.ent[t].slice(), copia = new Map(); l.forEach((n, k) => { if (!copia.has(n)) { ar.mons.push(ar.mons[n].slice()); copia.set(n, ar.mons.length - 1); } d.set(p16(copia.get(n)), 4 + 2 * k); }); ar.ent[t] = d; toca.ent = toca.mons = true; }
    lista(ar.ent[t]).forEach((n, k) => suyo.set(`as-${f}-${s}-${k}`, n));
  }));
  const cuenta = { frente: 0, as: 0, sala: 0 };
  for (const x of ed) {
    const l = x.tipo === 'sala' ? ar.sala : ar.mons, n = x.tipo === 'as' ? suyo.get(x.id) : Number(x.id.slice(3)), b = l[n] && bytes(x, l[n]);
    if (!b) { no.push(`${F_} (${x.lugar ?? x.id}): Pokémon, movimiento u objeto desconocido.`); continue; }
    l[n] = b; toca[x.tipo === 'sala' ? 'sala' : 'mons'] = true; cuenta[x.tipo]++;
  }
  if (cuenta.sala || tiposCambian) {
    const salaN = (editado.frente ?? []).filter(x => x.tipo === 'sala'), c = C(), OV = OVS[base.manifiesto.juego_base], ov = c.overlay(OV), t = tablasSala(ov.d, antesSala);
    const pon = (o, v) => c.poner(OV, ov.ram + o, v);
    if (!t || !arreglarSorteo(ov.d, pon)) {
      if (cuenta.sala) { antesSala.forEach((d, k) => { ar.sala[k] = d; }); toca.sala = false; cuenta.sala = 0; no.push('Sala Batalla: no se reconoce esa parte del juego; se queda como estaba.'); }
    } else {
      const malos = salaViable4(salaN, tN);
      if (malos.length) no.push(`Sala Batalla: sigue clasificando a los rivales por sus tipos de antes. Con los nuevos, ${malos[0].texto.replace(/^en la Sala Batalla /, '')}, y el juego se colgaría.`);
      for (const x of salaN) {
        const k = Number(x.id.slice(3)) - 1, b = B.get(x.id), otra = b && b.especie !== x.especie, tt = tN(x).map(ix.tipo);
        if (otra) pon(t.esp + 2 * k, p16(ix.esp(x.especie)));
        if (!malos.length && tt.length && tt.every(v => v != null && v <= 17) && (otra || J(eN.get(x.especie)?.tipos) !== J(eB.get(x.especie)?.tipos))) pon(t.tip + 4 * k, [...p16(tt[0]), ...p16(tt[1] ?? tt[0])]);
      }
    }
  }
  if (cuenta.frente) cambios.push(`${F_}: ${cuenta.frente} Pokémon de ${ar.sala ? 'rivales y de alquiler' : 'los rivales'}`);
  if (cuenta.as) cambios.push(`${F_}: ${cuenta.as} Pokémon de ${metro ? 'los Jefes Metro' : ar.sala ? 'los Ases' : 'Jericor'}`);
  if (cuenta.sala) cambios.push(`Frente Batalla: ${cuenta.sala} Pokémon de la Sala Batalla`);
  return { cambios, noAplicados: no, toca };
}
