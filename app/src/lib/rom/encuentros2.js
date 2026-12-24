// Otras formas de conseguir Pokémon en Cristal: combates fijos, errantes, Casino, Concurso de Bichos, intercambios con
// personajes y eventos. v0.85: lectura (Pokédex del hack). v0.90: edición y aleatorio (decisión del usuario: fijos,
// errantes, Casino e intercambios; el Concurso solo se lee).
// Datos del juego (pret/pokecrystal, comprobado en la ROM española):
// - loadwildmon = 0x5D especie nivel; a veces loadvar VAR_BATTLETYPE (0x1E 0x03 tipo) antes de startbattle (0x5F).
//   Antes suele ir cry (0x84 especie 0x00), que también se cambia.
// - givepoke = 0x2D especie nivel objeto 0 (premios del Casino); antes, getmonname (0x40 especie 0x00); el menú de
//   premios es texto: «ABRA        100» (nombre + espacios hasta 12 caracteres + precio).
// - InitRoamMons: ld a,RAIKOU / ld [wRoamMon1Species],a / ld a,ENTEI / ld [wRoamMon2Species],a / ld a,40 … (un nivel
//   para los dos).
// - ContestMons: (porcentaje, especie, nivel mín., nivel máx.) hasta 0xFF.
// - NPCTrades: 32 bytes por intercambio: diálogo, pide, da, mote[11], DV[2], objeto, ID[2], entrenador[11], sexo
//   pedido (0 cualquiera, 1 macho, 2 hembra), relleno.
// La primera vez que se cambia alguno, se guarda en la ROM una tabla con las posiciones (marca FENC1, banco 0x7D)
// para poder releerlos aunque ya no lleven la especie original.

import { buscarTodas as buscar } from './buscar.js';
import { enGuion } from './guiones2.js';
import { version2, esOroPlata, cmd2 } from './familia2.js';

const FIJOS = [
  { id: 'cr-fijo-sudowoodo', lugar: 'Ruta 36', firma: [0x5d, 185, 20, 0x5f] },
  { id: 'cr-fijo-lapras', lugar: 'Cueva Unión (los viernes)', firma: [0x5d, 131, 20, 0x5f] },
  { id: 'cr-fijo-gyarados', lugar: 'Lago de la Furia (Gyarados rojo)', firma: [0x5d, 130, 30, 0x1e, 0x03, 0x07, 0x5f] },
  { id: 'cr-fijo-trampa-voltorb', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 100, 23, 0x5f], desp: 3 },
  { id: 'cr-fijo-trampa-geodude', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 74, 21, 0x5f], desp: 3 },
  { id: 'cr-fijo-trampa-koffing', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5d, 109, 21, 0x5f], desp: 3 },
  { id: 'cr-fijo-electrode', lugar: 'Base del Team Rocket en Pueblo Caoba (generador, los 3)', firma: [0x84, 101, 0x00, 0x5d, 101, 23, 0x5f], desp: 3, veces: 3 },
  { id: 'cr-fijo-suicune', lugar: 'Torre Hojalata (Ciudad Iris)', firma: [0x5d, 245, 40, 0x1e, 0x03, 0x0c, 0x5f], legendario: true },
  { id: 'cr-fijo-hooh', lugar: 'Torre Hojalata, en lo alto (con el Ala Arcoíris)', firma: [0x5d, 250, 60, 0x5f], legendario: true },
  { id: 'cr-fijo-lugia', lugar: 'Islas Remolino (con el Ala Plateada)', firma: [0x5d, 249, 60, 0x5f], legendario: true },
  { id: 'cr-fijo-snorlax', lugar: 'junto a la Cueva Diglett (Kanto, con la radio)', firma: [0x5d, 143, 50, 0x5f] },
  // Celebi: el santuario del Encinar necesita la GS Ball (mejora «Celebi (GS Ball)», v0.89)
  { id: 'cr-evento-celebi', lugar: 'Santuario del Encinar (necesita la GS Ball: evento no disponible)', firma: [0x5d, 251, 30, 0x5f], tipo: 'evento', legendario: true },
];
const CASINO = [
  { id: 'cr-casino-abra', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 63, 5, 0, 0] },
  { id: 'cr-casino-cubone', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 104, 15, 0, 0] },
  { id: 'cr-casino-wobbuffet', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 202, 15, 0, 0] },
  { id: 'cr-casino-pikachu', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 25, 25, 0, 0] },
  { id: 'cr-casino-porygon', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 137, 15, 0, 0] },
  { id: 'cr-casino-larvitar', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 246, 40, 0, 0] },
];
// v1.49: Oro y Plata (pret/pokegold, comprobado en las dos ROM españolas). Los comandos desde el 0x53 van uno antes que en
// Cristal. Ho-Oh y Lugia tienen dos ramas en el script (nivel 40 y 70) y cada versión usa la suya; el Casino de Ciudad Trigal
// tiene un menú por versión en las dos ROM: solo se toca lo que usa la versión cargada.
const FIJOS_OP = v => [
  { id: 'cr-fijo-sudowoodo', lugar: 'Ruta 36', firma: [0x5c, 185, 20, 0x5e] },
  { id: 'cr-fijo-lapras', lugar: 'Cueva Unión (los viernes)', firma: [0x5c, 131, 20, 0x5e] },
  { id: 'cr-fijo-gyarados', lugar: 'Lago de la Furia (Gyarados rojo)', firma: [0x5c, 130, 30, 0x1e, 0x03, 0x07, 0x5e] },
  { id: 'cr-fijo-trampa-voltorb', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5c, 100, 23, 0x5e], desp: 3 },
  { id: 'cr-fijo-trampa-geodude', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5c, 74, 21, 0x5e], desp: 3 },
  { id: 'cr-fijo-trampa-koffing', lugar: 'Base del Team Rocket en Pueblo Caoba (falso objeto)', firma: [0x1e, 0x03, 0x09, 0x5c, 109, 21, 0x5e], desp: 3 },
  { id: 'cr-fijo-electrode', lugar: 'Base del Team Rocket en Pueblo Caoba (generador, los 3)', firma: [0x5c, 101, 23, 0x5e], veces: 3 },
  { id: 'cr-fijo-hooh', lugar: 'Torre Hojalata, en lo alto (con el Ala Arcoíris)', firma: [0x5c, 250, v === 'oro' ? 40 : 70, 0x5e], legendario: true },
  { id: 'cr-fijo-lugia', lugar: 'Islas Remolino (con el Ala Plateada)', firma: [0x5c, 249, v === 'oro' ? 70 : 40, 0x5e], legendario: true },
  { id: 'cr-fijo-snorlax', lugar: 'junto a la Cueva Diglett (Kanto, con la radio)', firma: [0x5c, 143, 50, 0x5e] },
];
// cual: qué aparición es la de cada versión, si el premio está en los dos menús
const CASINO_OP = v => [
  { id: 'cr-casino-abra', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 63, 10, 0, 0], cual: v === 'oro' ? 0 : 1, veces: 2 },
  v === 'oro' ? { id: 'cr-casino-ekans', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 23, 10, 0, 0] } : { id: 'cr-casino-sandshrew', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 27, 10, 0, 0] },
  { id: 'cr-casino-dratini', lugar: 'Casino de Ciudad Trigal', firma: [0x2d, 147, 10, 0, 0], cual: v === 'oro' ? 0 : 1, veces: 2 },
  { id: 'cr-casino-mrmime', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 122, 15, 0, 0] },
  { id: 'cr-casino-eevee', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 133, 15, 0, 0] },
  { id: 'cr-casino-porygon', lugar: 'Casino de Ciudad Azulona', firma: [0x2d, 137, 20, 0, 0] },
];
// Orden fijo (solo se añade al final): es el número que se guarda en la tabla de la ROM
const CATALOGO = [...FIJOS.map(f => f.id), ...CASINO.map(f => f.id), 'cr-errante-1', 'cr-errante-2', ...[1, 2, 3, 4, 5, 6, 7].map(k => `cr-intercambio-${k}`),
  'cr-casino-ekans', 'cr-casino-sandshrew', 'cr-casino-dratini', 'cr-casino-mrmime', 'cr-casino-eevee', 'cr-errante-3'];
const ERRANTE = { tipo: 'errante', lugar: 'errante por Johto (tras la Torre Quemada)', legendario: true };
const INFO = new Map([...FIJOS.map(f => [f.id, { tipo: f.tipo ?? 'fijo', lugar: f.lugar, legendario: !!f.legendario }]), ...[...CASINO, ...CASINO_OP('oro'), ...CASINO_OP('plata')].map(f => [f.id, { tipo: 'casino', lugar: f.lugar }]), ['cr-errante-1', ERRANTE], ['cr-errante-2', ERRANTE], ['cr-errante-3', ERRANTE]]);
const MARCA = [0x46, 0x45, 0x4e, 0x43, 0x31]; // FENC1
const BANCO_TABLA = 0x7d;
const NADA = 0xffffff;

const banco = o => o >> 14;

const nIntercambios = d => (esOroPlata(d) ? 6 : 7);
function tablaIntercambios(d) {
  const valida = e => e[0] <= 3 && e[1] >= 1 && e[1] <= 251 && e[2] >= 1 && e[2] <= 251 && e[1] !== e[2] && e[30] <= 2
    && e.subarray(3, 14).includes(0x50) && e.subarray(19, 30).includes(0x50) && e[3] !== 0x50 && e[19] !== 0x50;
  const hits = [], n = nIntercambios(d);
  for (let i = 0; i + n * 32 <= d.length; i++) {
    if (d[i] > 3 || !d[i + 1] || d[i + 1] > 251 || !d[i + 2] || d[i + 2] > 251 || d[i + 30] > 2 || d[i + 32] > 3 || d[i + 62] > 2) continue; // v1.51: descarte rápido
    let ok = true;
    for (let k = 0; k < n && ok; k++) ok = valida(d.subarray(i + 32 * k, i + 32 * k + 32));
    if (ok) { hits.push(i); i += n * 32 - 1; }
  }
  return hits.length === 1 ? hits[0] : null;
}

// Referencias a la especie en las 40 posiciones anteriores, en el mismo banco: cry (84 sp 00), getmonname (40 sp 00), pokepic
// (56 sp) y, en el Casino, setval + special (15 sp 0F): la ficha de la Pokédex que se enseña y se marca al dar el premio (v1.49)
function refsAntes(d, o, sp) {
  const r = [], CRY = cmd2(d, 0x84), PIC = cmd2(d, 0x56);
  for (let i = Math.max(o - 40, banco(o) << 14); i < o; i++) {
    if (((d[i] === CRY || d[i] === 0x40) && d[i + 1] === sp && d[i + 2] === 0x00) || (d[i] === 0x15 && d[i + 1] === sp && d[i + 2] === 0x0f)) r.push(i + 1);
    else if (d[i] === PIC && d[i + 1] === sp) r.push(i + 1);
  }
  return r;
}
// Menú de premios del Casino: nombre (10 como mucho) + espacios hasta 11 + precio de 4 cifras alineado a la derecha (con 3
// cifras queda un espacio más), en el mismo banco. v1.49: antes solo se reconocían los precios de 3 cifras.
function menuCasino(d, o, nombre, salta = 0) {
  if (!nombre?.length) return null;
  const b = banco(o) << 14;
  for (let i = b + 1; i < b + 0x4000 - 16; i++) {
    let ok = true;
    for (let k = 0; k < nombre.length && ok; k++) ok = d[i + k] === nombre[k];
    if (!ok) continue;
    let q = i + nombre.length;
    while (q < i + 12 && d[q] === 0x7f) q++;
    if (q >= i + 11 && d[q] >= 0xf6 && d[q] <= 0xff && d[i - 1] !== 0x7f && !(d[i - 1] >= 0x80 && d[i - 1] <= 0x99) && salta-- <= 0) return { o: i, len: 11 };
  }
  return null;
}

function tablaGuardada(d) {
  const h = buscar(d, MARCA);
  if (h.length !== 1) return null;
  let q = h[0] + MARCA.length;
  const u24 = () => { const v = d[q] | (d[q + 1] << 8) | (d[q + 2] << 16); q += 3; return v; };
  const n = d[q++], out = [];
  for (let k = 0; k < n; k++) {
    const id = CATALOGO[d[q++]];
    const ns = d[q++], sp = []; for (let j = 0; j < ns; j++) sp.push(u24());
    const nn = d[q++], nv = []; for (let j = 0; j < nn; j++) nv.push(u24());
    const pide = u24(), genero = u24(), mo = u24(), ml = d[q++];
    if (!id || [...sp, ...nv].some(x => x >= d.length)) return null;
    out.push({ id, sp, nv, pide: pide === NADA ? null : pide, genero: genero === NADA ? null : genero, menu: mo === NADA ? null : { o: mo, len: ml } });
  }
  return out;
}

/** Posiciones de cada encuentro editable: { id, sp: [offsets], nv: [offsets], pide, genero, menu }.
 *  nombreDe(numero) → bytes del nombre en la ROM (para el menú del Casino). */
export function localizarEncuentros2(d, nombreDe = null) {
  const t = tablaGuardada(d);
  if (t) return t;
  const out = [], v = version2(d), OP = v !== 'cristal';
  for (const f of OP ? FIJOS_OP(v) : FIJOS) {
    const h = enGuion(d, f.id, f.firma, f.veces);
    if (!h.length || h.length !== (f.veces ?? 1)) continue;
    const sp = [], nv = [];
    for (const x of h) { const o = x + (f.desp ?? 0); sp.push(o + 1, ...refsAntes(d, o, d[o + 1])); nv.push(o + 2); }
    out.push({ id: f.id, sp: [...new Set(sp)], nv, pide: null, genero: null, menu: null });
  }
  for (const f of OP ? CASINO_OP(v) : CASINO) {
    const h = enGuion(d, f.id, f.firma, f.veces);
    if (h.length !== (f.veces ?? 1)) continue;
    const o = h[f.cual ?? 0];
    out.push({ id: f.id, sp: [o + 1, ...refsAntes(d, o, d[o + 1])], nv: [o + 2], pide: null, genero: null, menu: menuCasino(d, o, nombreDe?.(d[o + 1]), f.cual ?? 0) });
  }
  // Oro y Plata: los tres errantes, y el mismo nivel para todos
  if (OP) for (let i = 0; i + 17 <= d.length; i++) {
    if (d[i] === 0x3e && d[i + 1] <= 251 && d[i + 2] === 0xea && d[i + 3] === 0x1a && d[i + 4] === 0xdd && d[i + 5] === 0x3e && d[i + 7] === 0xea && d[i + 8] === 0x21 && d[i + 9] === 0xdd
      && d[i + 10] === 0x3e && d[i + 12] === 0xea && d[i + 13] === 0x28 && d[i + 14] === 0xdd && d[i + 15] === 0x3e) {
      for (const [k, x] of [1, 6, 11].entries()) out.push({ id: `cr-errante-${k + 1}`, sp: [i + x], nv: [i + 16], pide: null, genero: null, menu: null });
      break;
    }
  }
  else for (let i = 0; i + 13 <= d.length; i++) {
    if (d[i] === 0x3e && d[i + 2] === 0xea && d[i + 3] === 0xcf && d[i + 4] === 0xdf && d[i + 5] === 0x3e && d[i + 7] === 0xea && d[i + 8] === 0xd6 && d[i + 9] === 0xdf && d[i + 10] === 0x3e && d[i + 12] === 0xea) {
      out.push({ id: 'cr-errante-1', sp: [i + 1], nv: [i + 11], pide: null, genero: null, menu: null });
      out.push({ id: 'cr-errante-2', sp: [i + 6], nv: [i + 11], pide: null, genero: null, menu: null });
      break;
    }
  }
  const ti = tablaIntercambios(d);
  if (ti != null) for (let k = 0; k < nIntercambios(d); k++) { const e = ti + 32 * k; out.push({ id: `cr-intercambio-${k + 1}`, sp: [e + 2], nv: [], pide: e + 1, genero: e + 30, menu: null }); }
  return out;
}

/** ix.especie(numero) → id. Devuelve [{ id, tipo, especie, nivel?, pide?, lugar, legendario? }] */
export function leerEncuentros2(d, ix, texto, nombreDe = null) {
  const out = [];
  const esp = n => ix.especie(n);
  const ti = tablaIntercambios(d);
  for (const x of localizarEncuentros2(d, nombreDe)) {
    const e = esp(d[x.sp[0]]);
    if (!e) continue;
    if (x.pide != null) {
      const pide = esp(d[x.pide]), k = Number(x.id.split('-').pop()) - 1;
      const ot = ti != null && texto ? texto(d.subarray(ti + 32 * k + 19, ti + 32 * k + 30)) : null;
      if (pide) out.push({ id: x.id, tipo: 'intercambio', especie: e, pide, lugar: `intercambio con ${ot || 'un personaje'}` });
      continue;
    }
    const inf = INFO.get(x.id) ?? { tipo: 'fijo', lugar: '' };
    out.push({ id: x.id, tipo: inf.tipo, especie: e, nivel: d[x.nv[0]], lugar: inf.lugar, ...(inf.legendario ? { legendario: true } : {}) });
  }
  // Concurso de Bichos (solo lectura)
  const c = buscar(d, [0x14, 0x0a, 0x07, 0x12, 0x14, 0x0d, 0x07, 0x12]);
  if (c.length === 1) {
    let q = c[0], k = 0;
    while (d[q] !== 0xff && k < 16) { const e = esp(d[q + 1]); if (e) out.push({ id: `cr-concurso-${k}`, tipo: 'concurso', especie: e, nivel: d[q + 3], lugar: `Concurso de Bichos del Parque Nacional (${d[q]} %)` }); q += 4; k++; }
  }
  return out;
}

/** nombreBytes(numero) → bytes del nombre en la ROM (sin 0x50); hembras(numero) → null (sin sexo) o proporción de hembras */
export function escribirEncuentros2(d, poner, base, editado, { lista: lista0 = null, ixEsp, reservar, nombreBytes, hembras }) {
  const cambios = [], noAplicados = [];
  const lista = lista0 ?? localizarEncuentros2(d, nombreBytes);
  const pos = new Map(lista.map(x => [x.id, x]));
  const bE = new Map((base ?? []).map(x => [x.id, x]));
  const cambiados = (editado ?? []).filter(x => { const b = bE.get(x.id); return b && x.tipo !== 'concurso' && JSON.stringify(b) !== JSON.stringify(x); });
  if (cambiados.length && reservar && !tablaGuardada(d) && lista.length) {
    const b24 = v => [v & 255, (v >> 8) & 255, (v >> 16) & 255];
    const t = [...MARCA, lista.length];
    for (const x of lista) t.push(CATALOGO.indexOf(x.id), x.sp.length, ...x.sp.flatMap(b24), x.nv.length, ...x.nv.flatMap(b24), ...b24(x.pide ?? NADA), ...b24(x.genero ?? NADA), ...b24(x.menu?.o ?? NADA), x.menu?.len ?? 0);
    try { poner(reservar(BANCO_TABLA, t.length), t); } catch { /* sin espacio: solo se pierde poder releerlos */ }
  }
  const nombre = x => (x.lugar ? x.lugar[0].toUpperCase() + x.lugar.slice(1) : x.id);
  const nivelErrante = new Map();
  for (const x of cambiados) {
    const g = pos.get(x.id);
    if (!g) { noAplicados.push(`${nombre(x)}: no se encuentra en la ROM.`); continue; }
    try {
      const sp = ixEsp(x.especie);
      if (!(sp >= 1 && sp <= 251)) throw new Error(`«${x.especie}» no existe en este juego`);
      if (x.especie === 'unown') throw new Error('Unown cuelga el juego si se enseña sin haberlo generado antes');
      let pi = null;
      if (g.pide != null) {
        pi = ixEsp(x.pide);
        if (!(pi >= 1 && pi <= 251)) throw new Error(`«${x.pide}» no existe en este juego`);
        if (pi === sp) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
      } else if (g.nv.length && !(Number.isInteger(x.nivel) && x.nivel >= 2 && x.nivel <= 100)) throw new Error('el nivel debe estar entre 2 y 100');
      for (const q of g.sp) poner(q, [sp]);
      if (pi != null) {
        poner(g.pide, [pi]);
        // Si piden un sexo que ese Pokémon no puede tener, se acepta cualquiera
        const h = hembras?.(pi), quiere = g.genero != null ? d[g.genero] : 0;
        if (quiere && (h == null || (quiere === 2 && h === 0) || (quiere === 1 && h === 1))) { poner(g.genero, [0]); cambios.push(`${nombre(x)}: ya no pide un sexo concreto (ese Pokémon no lo puede tener)`); }
      } else if (g.nv.length) {
        if (x.tipo === 'errante') { const p = nivelErrante.get(g.nv[0]); if (p != null && p !== x.nivel) noAplicados.push('Los Pokémon errantes comparten nivel en el juego: se usa el último.'); nivelErrante.set(g.nv[0], x.nivel); }
        for (const q of g.nv) poner(q, [x.nivel]);
      }
      if (g.menu) {
        const nb = nombreBytes?.(sp);
        if (nb && nb.length <= Math.min(10, g.menu.len)) poner(g.menu.o, [...nb, ...Array(g.menu.len - nb.length).fill(0x7f)]);
        else noAplicados.push(`${nombre(x)}: el menú de premios sigue mostrando el nombre anterior.`);
      }
      else if (x.tipo === 'casino' && x.especie !== bE.get(x.id).especie) noAplicados.push(`${nombre(x)}: el menú de premios sigue mostrando el nombre anterior (no se ha encontrado en la ROM).`);
      cambios.push(`${nombre(x)}: cambiado`);
    } catch (e) { noAplicados.push(`${nombre(x)}: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}
