// Objetos del suelo y tiendas de Rojo Fuego/Verde Hoja y Esmeralda (v1.03, fase 5 del paso a otros juegos).
// Formato (pret/pokefirered, pokeemerald):
// - gMapGroups: punteros a grupos; cada grupo, punteros a cabeceras de mapa (28 bytes): diseño, eventos (+4), scripts,
//   conexiones, música, diseño n.º, sección del mapa (+0x14)…
// - Eventos (20 bytes): n.º de personas, teletransportes, coordenadas y fondo (4 bytes) y cuatro punteros.
// - Persona (24 bytes): script en +16. Objeto visible = script «finditem»: setorcopyvar 0x8000 objeto (1A 00 80 u16),
//   setorcopyvar 0x8001 cantidad (1A 01 80 u16), callstd 1 (09 01).
// - Fondo (12 bytes): tipo en +5; tipo 7 = objeto oculto, con el objeto en los 16 bits bajos de +8.
// - Tienda: comando «pokemart» (0x86 puntero) en el script de un dependiente; la lista son u16 acabados en 0.
import { nombresMapas3 } from './gba.js';

const PTR = 0x08000000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
export const MAX_TIENDA3 = 14;

function grupos3(d) {
  const esP = v => v >= PTR && v < PTR + d.length;
  const cab = p => { if (!esP(p)) return false; const o = p - PTR; return esP(u32(d, o)) && esP(u32(d, o + 4)) && esP(u32(d, o + 8)) && (!u32(d, o + 12) || esP(u32(d, o + 12))) && d[o + 0x14] < 0xd5; };
  for (let o = 0; o + 120 <= d.length; o += 4) {
    let k = 0;
    while (k < 30 && esP(u32(d, o + k * 4)) && cab(u32(d, u32(d, o + k * 4) - PTR))) k++;
    if (k === 30) {
      // Cabeceras de cada grupo hasta que deje de haber cabeceras válidas
      const out = [];
      for (let g = 0; g < 60 && esP(u32(d, o + g * 4)); g++) {
        const pg = u32(d, o + g * 4) - PTR;
        if (!cab(u32(d, pg))) break;
        for (let m = 0; m < 120 && cab(u32(d, pg + m * 4)); m++) out.push({ g, m, h: u32(d, pg + m * 4) - PTR });
      }
      return out;
    }
  }
  return null;
}

/** Recorre los mapas: objetos visibles, ocultos y tiendas, con su posición en la ROM */
export function localizarObjetos3(d) {
  const esP = v => v >= PTR && v < PTR + d.length;
  const mapas = grupos3(d);
  if (!mapas) return null;
  const nombre = nombresMapas3(d) ?? (() => null);
  const suelo = [], vistos = new Set(), tiendas = new Map(), scripts = new Map();
  for (const { g, m, h } of mapas) {
    const ev = u32(d, h + 4);
    if (!esP(ev)) continue;
    const e = ev - PTR, nO = d[e], nB = d[e + 3];
    if (nO > 80 || nB > 80) continue;
    const lugar = nombre(g, m) ?? `Mapa ${g}.${m}`;
    const po = u32(d, e + 4), pb = u32(d, e + 16);
    if (nO && esP(po)) for (let i = 0; i < nO; i++) {
      const sc = u32(d, po - PTR + i * 24 + 16);
      if (!esP(sc)) continue;
      const s = sc - PTR;
      if (d[s] === 0x1a && d[s + 1] === 0x00 && d[s + 2] === 0x80 && d[s + 5] === 0x1a && d[s + 6] === 0x01 && d[s + 7] === 0x80 && d[s + 10] === 0x09 && d[s + 11] === 0x01) {
        if (!vistos.has(s)) { vistos.add(s); suelo.push({ off: s + 3, oculto: false, lugar, mapa: `${g}-${m}` }); }
        continue;
      }
      if (!scripts.has(s)) scripts.set(s, { lugar, mapa: `${g}-${m}` });
    }
    if (nB && esP(pb)) for (let i = 0; i < nB; i++) {
      const q = pb - PTR + i * 12;
      if (d[q + 5] !== 7 || !u16(d, q + 8)) continue;
      if (!vistos.has(q)) { vistos.add(q); suelo.push({ off: q + 8, oculto: true, lugar, mapa: `${g}-${m}` }); }
    }
  }
  // Tiendas: «pokemart» cerca del principio del script de una persona (puede ir tras alguna rama). Cada lista se asigna
  // al script que empieza justo antes de su comando, que es el de esa persona (los scripts de un mapa van seguidos).
  const inicios = [...scripts.keys()].sort((a, b) => a - b);
  const duenno = r => { let lo = 0, hi = inicios.length - 1, x = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (inicios[mid] <= r) { x = mid; lo = mid + 1; } else hi = mid - 1; } return x < 0 ? null : scripts.get(inicios[x]); };
  for (const s of inicios) {
    for (let k = 0; k < 256; k++) {
      if (d[s + k] !== 0x86) continue;
      const pl = u32(d, s + k + 1);
      if (!esP(pl)) continue;
      const l = pl - PTR;
      let n = 0; while (n < 40 && u16(d, l + n * 2) && u16(d, l + n * 2) < 0x400) n++;
      if (n < 1 || n >= 40 || u16(d, l + n * 2) !== 0) continue;
      const o = duenno(s + k);
      const t = tiendas.get(l) ?? { l, n, refs: [], lugar: o.lugar, mapa: o.mapa };
      if (!t.refs.includes(s + k + 1)) t.refs.push(s + k + 1);
      tiendas.set(l, t);
    }
  }
  return { suelo, tiendas: [...tiendas.values()] };
}

// «CIUDAD VERDE» → «Ciudad Verde»; «S.S. ANNE» → «S.S. Anne»
const MINUS = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
const bonito = t => t.toLowerCase().split(' ').map((w, i) => (i && MINUS.has(w) ? w : w.replace(/^(\p{L})/u, c => c.toUpperCase()).replace(/\.(\p{L})/gu, (m, c) => '.' + c.toUpperCase()))).join(' ');
export function leerObjetos3(d, { objeto, prefijo }) {
  const L = localizarObjetos3(d);
  if (!L) return { objetos_mapa: [], tiendas: [], avisos: ['No se encontraron los mapas: no se leen los objetos del suelo ni las tiendas.'] };
  for (const x of [...L.suelo, ...L.tiendas]) x.lugarR = x.lugar;
  const objetos_mapa = L.suelo.map(x => ({ id: `${prefijo}-obj-${x.off.toString(16)}`, lugar: bonito(x.lugar), oculto: x.oculto, objeto: objeto(u16(d, x.off)), crudo: { off: x.off, mapa: x.mapa } })).filter(x => x.objeto);
  // Tiendas en el orden de la aventura (la primera es la que usa «Poké Balls desde el principio»)
  const ORDEN = ['CIUDAD VERDE', 'CIUDAD PLATEADA', 'CIUDAD CELESTE', 'CIUDAD CARMÍN', 'PUEBLO LAVANDA', 'CIUDAD AZULONA', 'CIUDAD FUCSIA', 'CIUDAD AZAFRÁN', 'ISLA CANELA', 'MESETA AÑIL',
    'PUEBLO ESCASO', 'CIUDAD PETALIA', 'CIUDAD FERRICA', 'PUEBLO PARDAL', 'CIUDAD MALVALONA', 'PUEBLO LAVACALDA', 'CIUDAD ARBORADA', 'CIUDAD CALAGUA', 'CIUDAD COLOSALIA', 'ARRECÍPOLIS', 'CIUDAD PORTUAL'];
  const pos = t => { const i = ORDEN.indexOf(t.lugar); return i < 0 ? 999 : i; };
  L.tiendas.sort((a, b) => pos(a) - pos(b) || a.l - b.l);
  const cuenta = new Map();
  for (const t of L.tiendas) cuenta.set(t.lugar, (cuenta.get(t.lugar) ?? 0) + 1);
  const vistas = new Map();
  const tiendas = L.tiendas.map(t => {
    const k = (vistas.get(t.lugar) ?? 0) + 1; vistas.set(t.lugar, k);
    return { id: `${prefijo}-tienda-${t.l.toString(16)}`, nombre: cuenta.get(t.lugar) > 1 ? `${bonito(t.lugar)} (${k})` : bonito(t.lugar), objetos: Array.from({ length: t.n }, (_, i) => objeto(u16(d, t.l + i * 2))), crudo: { off: t.l, refs: t.refs } };
  });
  return { objetos_mapa, tiendas, avisos: [] };
}

/** reservar(n) → posición libre en la ROM (alineada a 4) */
export function escribirObjetos3(d, poner, base, editado, { ixObj, reservar }) {
  const cambios = [], noAplicados = [];
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ix = id => { const k = ixObj(id); if (!(k >= 1 && k < 0x400)) throw new Error(`el objeto «${id}» no existe en este juego`); return k; };
  const bObj = new Map((base.objetos_mapa ?? []).map(x => [x.id, x]));
  let nSuelo = 0;
  for (const x of editado.objetos_mapa ?? []) {
    const b = bObj.get(x.id);
    if (!b) { noAplicados.push(`${x.lugar}: no se pueden añadir objetos nuevos al mapa.`); continue; }
    if (b.objeto === x.objeto) continue;
    try { const k = ix(x.objeto); poner(b.crudo.off, [k & 255, k >> 8]); nSuelo++; } catch (e) { noAplicados.push(`${x.lugar}: ${e.message}.`); }
  }
  if (nSuelo) cambios.push(`Objetos del suelo: ${nSuelo} cambiados`);
  const bTi = new Map((base.tiendas ?? []).map(x => [x.id, x]));
  for (const t of editado.tiendas ?? []) {
    const b = bTi.get(t.id);
    if (!b || igual(b.objetos, t.objetos)) continue;
    try {
      if (!t.objetos.length || t.objetos.length > MAX_TIENDA3) throw new Error(`una tienda tiene de 1 a ${MAX_TIENDA3} objetos`);
      const bytes = [...t.objetos.flatMap(id => { const k = ix(id); return [k & 255, k >> 8]; }), 0, 0];
      if (t.objetos.length <= b.objetos.length) poner(b.crudo.off, bytes);
      else {
        const q = reservar(bytes.length);
        poner(q, bytes);
        const p = q + PTR;
        for (const r of b.crudo.refs) poner(r, [p & 255, (p >> 8) & 255, (p >> 16) & 255, p >>> 24]);
      }
      cambios.push(`${t.nombre}: tienda`);
    } catch (e) { noAplicados.push(`${t.nombre}: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}

/** Atributos de los objetos (tabla de 44 bytes por objeto: id en +14, precio en +16, bolsillo en +26). Map índice → { precio, bolsillo } */
const BOLS3 = { 1: 'objetos', 2: 'clave', 3: 'balls', 4: 'mt', 5: 'bayas' }; // Rojo Fuego
const BOLS3E = { 1: 'objetos', 2: 'balls', 3: 'mt', 4: 'bayas', 5: 'clave' }; // Esmeralda (Master Ball en el 2)
export function atributosObjetos3(d) {
  for (let p = 0; p + 44 * 380 < d.length; p += 4) {
    if (u16(d, p + 14) !== 0 || u16(d, p + 44 + 14) !== 1 || u16(d, p + 88 + 14) !== 2 || u16(d, p + 132 + 14) !== 3) continue;
    if (![1, 2, 3, 4, 5].includes(d[p + 44 + 26])) continue;
    let ok = true;
    for (let k = 4; k < 40 && ok; k++) ok = u16(d, p + k * 44 + 14) === k;
    if (!ok) continue;
    const m = new Map(), B = d[p + 44 + 26] === 2 ? BOLS3E : BOLS3;
    for (let k = 1; k < 400; k++) { const q = p + k * 44; if (q + 44 > d.length) break; if (u16(d, q + 14) === k) m.set(k, { precio: u16(d, q + 16), bolsillo: B[d[q + 26]] ?? null }); }
    return m;
  }
  return null;
}
