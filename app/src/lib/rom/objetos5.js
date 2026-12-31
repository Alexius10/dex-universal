// v1.86: objetos del suelo (visibles y ocultos), tiendas y precios de Negro y Blanco.
// - Visibles: archivo de guiones 864, uno por objeto («objeto, cantidad, dar»); el mapa que lo usa tiene un personaje con el guion 7000 + n.
// - Ocultos: archivo 865; el mapa que lo usa tiene un punto con el guion 8000 + n.
// - Tiendas: en el overlay del mapa (21), una tabla con 26 punteros a listas de objetos y otra con cuántos lleva cada una. Las seis primeras son
//   la tienda común según las medallas (cada una, la lista entera); las demás, el segundo vendedor de cada sitio. Si una lista crece, se pasa a
//   la memoria propia de Fragua.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { aOffset9 } from './codigo-nds.js';
import { vecinos5, escribirVenta5, N_VECINOS5 } from './vecinos5.js'; // v1.95
import { entradas5, ordenes5, B2W2 } from './guiones5.js';
import { TIENDAS2, N_TIENDAS2 } from './tiendas5b.js'; // v1.97

export const OV_TIENDAS5 = 21, MAX_TIENDA5 = 24; // el juego guarda sitio para 40; con 24 basta y sobra
const GV = 864, GO = 865, GV2 = 1240, GO2 = 1241, N = 26, _ = null, LUGARES = 89;
// «lista = tabla[n]; ¿el primer objeto es una MT?»: la tabla está en +0xB0; los tamaños, «ldrb r0, [r0, r4]»
const ABRIR = [_, 0x49, 0xa0, 0x00, 0x01, 0x90, 0x08, 0x58, 0x00, 0x88, _, _, _, _, 0x00, 0x28, 0x02, 0xd0, _, 0x48, 0x01, 0x21, 0x29, 0x54, _, 0x48, 0xa9, 0x88, 0x00, 0x5d];
const TRAMOS = ['sin medallas', 'con 1 o 2 medallas', 'con 3 o 4 medallas', 'con 5 o 6 medallas', 'con 7 medallas', 'con 8 medallas'];
// número de lista → nombre, en el orden de la aventura
const TIENDAS = [[7, 'Ciudad Gres (productos propios)'], [8, 'Ciudad Esmalte (productos propios)'], [19, 'Ciudad Esmalte y Centro Comercial Ruta 9 (objetos X)'], [9, 'Ciudad Porcelana (productos propios)'], [10, 'Ciudad Mayólica (MT)'],
  [11, 'Ciudad Fayenza (productos propios)'], [20, 'Ciudad Fayenza (herboristería)'], [21, 'Ciudad Fayenza (inciensos)'], [12, 'Ciudad Loza (MT)'], [13, 'Ciudad Teja (MT)'], [14, 'Ciudad Caolín (productos propios)'], [22, 'Centro Comercial Ruta 9 (medicinas)'], [23, 'Centro Comercial Ruta 9 (MT)'],
  [24, 'Centro Comercial Ruta 9 (Poké Balls y cartas)'], [25, 'Centro Comercial Ruta 9 (vitaminas)'], [15, 'Liga Pokémon (productos propios)'], [6, 'Pueblo Terracota (productos propios)'], [16, 'Pueblo Ladrillo (productos propios)'], [17, 'Pueblo Arenisca (productos propios)'], [18, 'Ciudad Negra y Bosque Blanco (productos propios)']];
// Si el primer objeto es una MT, el juego escribe el nombre del movimiento en todas las líneas y lo que no es una MT sale como «-----»: en una
// tienda con de todo, las MT van al final (y salen como «MT15»)
const esMT = k => (k >= 328 && k <= 425) || (k >= 618 && k <= 620);
const valido = v => v >= 1 && v <= 638;

/** Dónde está el número del objeto en cada guion (null si no es el de un objeto) */
function sitios(d, orden, var1, var2, J) {
  const l = d && ordenes5(d, J); if (!l) return [];
  const I = new Map(l.map((x, k) => [x.o, k]));
  return entradas5(d).map(o => { const k = I.get(o), a = l[k + 1], b = l[k + 2]; return l[k]?.c === 0x2e && a?.c === orden && b?.c === orden && u16(d, a.a) === var1 && u16(d, b.a) === var2 && valido(u16(d, a.a + 2)) ? a.a + 2 : null; });
}
/** b2: null o { listas, cuentas }, los dos archivos de las tiendas de Negro 2 y Blanco 2 (v1.97). scr: guiones; ev: eventos; cab: datos de cada mapa (48 bytes); ov: { d, ram } del overlay 21; a9 y base9: arm9 */
export function localizarObjetos5({ scr, ev, cab, ov, a9, base9, vec = null, b2 = null }) {
  const J = b2 ? B2W2 : null, vis = sitios(scr[b2 ? GV2 : GV], 0x28, 0x800c, 0x800d, J), oc = sitios(scr[b2 ? GO2 : GO], 0x2a, 0x8000, 0x8001, J), suelo = [], vistos = new Set();
  for (let m = 0; m + 48 <= cab.length; m += 48) {
    const e = ev[u16(cab, m + 22)], lugar = u16(cab, m + 26) & 0x3ff; if (!e || e.length < 8) continue;
    const poner = (g, base, l, oculto) => { const n = g - base; if (n >= 0 && n < l.length && l[n] != null && !vistos.has(g)) { vistos.add(g); suelo.push({ n, oculto, off: l[n], lugar }); } };
    let q = 8; if (q + e[4] * 20 + e[5] * 36 > e.length) continue;
    for (let k = 0; k < e[4]; k++, q += 20) poner(u16(e, q), 8000, oc, true);
    for (let k = 0; k < e[5]; k++, q += 36) poner(u16(e, q + 10), 7000, vis, false);
  }
  for (const x of vecinos5(vec) ?? []) if (vis[x.suelo] != null && !vistos.has(7000 + x.suelo)) suelo.push({ n: x.suelo, oculto: false, off: vis[x.suelo], lugar: 0, vecino: x.entrenador }); // v1.95: los que aparecen en el Bosque Blanco
  if (b2) { // a/2/8/2: un archivo por tienda; a/2/8/3: cuántos objetos lleva cada una
    const n = b2.cuentas[0], t = Array.from({ length: N_TIENDAS2 }, (_x, k) => ({ d: b2.listas[k], o: 0, n: n?.[k] ?? 0 }));
    return { suelo, tiendas: t.every(x => x.d && x.n >= 1 && x.n <= 40 && x.d.length >= x.n * 2 && Array.from({ length: x.n }, (_x, i) => u16(x.d, i * 2)).every(valido)) ? t : null };
  }
  let tiendas = null; const h = buscarTodas(ov.d, ABRIR);
  if (h.length === 1) {
    const pc = (o, n) => u32(ov.d, ((o + 4) & ~3) + n * 4) - ov.ram, t = pc(h[0], ov.d[h[0]]), c = pc(h[0] + 24, ov.d[h[0] + 24]);
    if (t >= 0 && c >= 0 && t + N * 4 <= ov.d.length && c + N <= ov.d.length) {
      tiendas = Array.from({ length: N }, (_x, k) => { const p = u32(ov.d, t + k * 4), n = ov.d[c + k], en = p >= ov.ram && p < ov.ram + ov.d.length, o = en ? p - ov.ram : aOffset9(a9, p, base9); return { ptr: t + k * 4, cuenta: c + k, n, en, o, d: en ? ov.d : a9 }; });
      if (!tiendas.every(x => x.o != null && x.n >= 1 && x.n <= 40 && Array.from({ length: x.n }, (_x, i) => u16(x.d, x.o + i * 2)).every(valido))) tiendas = null;
    }
  }
  return { suelo, tiendas };
}
export function leerObjetos5(ctx, { objeto, lugares, blanco = false, quien = null }) {
  const L = localizarObjetos5(ctx), { scr, b2 } = ctx, avisos = [], tiendas = [], pre = b2 ? 'b2' : 'bw', V = b2 ? GV2 : GV, O = b2 ? GO2 : GO;
  const objetos_mapa = L.suelo.filter(x => x.vecino == null).sort((a, b) => a.lugar - b.lugar || a.oculto - b.oculto || a.n - b.n).map(x => ({ id: `${pre}-${x.oculto ? 'oculto' : 'obj'}-${x.n}`, lugar: lugares[x.lugar] || 'Sin nombre', oculto: x.oculto, objeto: objeto(u16(scr[x.oculto ? O : V], x.off)), crudo: { n: x.n } })).filter(x => x.objeto);
  const vv = quien ? vecinos5(ctx.vec) : null, S = new Map(L.suelo.map(x => [x.n + (x.oculto ? 1e4 : 0), x]));
  if (vv) for (const x of vv) { // v1.95: lo que depende de quién viva en Ciudad Negra o en el Bosque Blanco
    if (blanco) { const s = S.get(x.suelo), o = s?.vecino != null && objeto(u16(scr[GV], s.off)); if (o) objetos_mapa.push({ id: `bw-obj-${x.suelo}`, lugar: `Bosque Blanco, si vive ${quien(x.entrenador)}`, oculto: false, objeto: o, crudo: { n: x.suelo } }); }
    else { const o = objeto(x.venta); if (o) objetos_mapa.push({ id: `bw-venta-${x.n}`, lugar: `Ciudad Negra: a la venta si vive ${quien(x.entrenador)}`, oculto: false, objeto: o, precio: x.precio, fijo: true, crudo: { n: x.n } }); }
  }
  if (L.tiendas) for (const [k, nombre] of [...TRAMOS.map((t, i) => [i, `Todas las ciudades, ${t}`]), ...(b2 ? TIENDAS2 : TIENDAS)]) { const t = L.tiendas[k]; tiendas.push({ id: `${pre}-tienda-${k}`, nombre, objetos: Array.from({ length: t.n }, (_x, i) => objeto(u16(t.d, t.o + i * 2))).filter(Boolean), max: MAX_TIENDA5 }); }
  else avisos.push('No se han encontrado las tiendas.');
  return { objetos_mapa, tiendas, avisos };
}

/** C: codigoNDS; scr: guiones (se modifican) */
export function escribirObjetos5({ C, scr, ev, cab, vec = null, b2 = null }, base, editado, { ixObj }) {
  const cambios = [], noAplicados = [], pre = b2 ? 'b2' : 'bw'; let guiones = false, vecinos = 0, tocaTiendas = false;
  const ov = b2 ? null : C.overlay(OV_TIENDAS5), L = localizarObjetos5(b2 ? { scr, ev, cab, b2 } : { scr, ev, cab, ov, a9: C.arm9(), base9: C.base9, vec });
  const ix = id => { const k = ixObj(id); if (!valido(k)) throw new Error(`el objeto «${id}» no existe en este juego`); return k; }, igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const bO = new Map((base.objetos_mapa ?? []).map(x => [x.id, x])), sitio = new Map(L.suelo.map(x => [`${pre}-${x.oculto ? 'oculto' : 'obj'}-${x.n}`, x]));
  let n = 0;
  for (const x of editado.objetos_mapa ?? []) {
    const b = bO.get(x.id);
    if (!b) { noAplicados.push(`${x.lugar}: no se pueden añadir objetos nuevos al mapa.`); continue; }
    if (x.id.startsWith('bw-venta-')) { if (b.objeto !== x.objeto || b.precio !== x.precio) try { escribirVenta5(vec, +x.id.slice(9), ix(x.objeto), x.precio); vecinos++; } catch (e) { noAplicados.push(`${x.lugar}: ${e.message}.`); } continue; }
    if (b.objeto === x.objeto) continue;
    try { const s = sitio.get(x.id), k = ix(x.objeto); if (!s) throw new Error('no se encuentra en la ROM'); const d = scr[b2 ? (s.oculto ? GO2 : GV2) : s.oculto ? GO : GV]; d[s.off] = k & 255; d[s.off + 1] = k >> 8; guiones = true; n++; } catch (e) { noAplicados.push(`${x.lugar}: ${e.message}.`); }
  }
  if (n) cambios.push(`Objetos del suelo: ${n} cambiados`);
  if (vecinos) cambios.push(`Ciudad Negra: ${vecinos} ${vecinos === 1 ? 'objeto a la venta' : 'objetos a la venta'}`);
  const bT = new Map((base.tiendas ?? []).map(x => [x.id, x]));
  for (const t of editado.tiendas ?? []) if (bT.has(t.id) && !igual(bT.get(t.id).objetos, t.objetos)) try {
    const p = L.tiendas?.[+t.id.replace(/^b[w2]-tienda-/, '')]; if (!p) throw new Error('no se encuentra en la ROM');
    if (!t.objetos.length || t.objetos.length > MAX_TIENDA5) throw new Error(`una tienda tiene de 1 a ${MAX_TIENDA5} objetos`);
    const nums = t.objetos.map(ix), bytes = [...nums.filter(k => !esMT(k)), ...nums.filter(esMT)].flatMap(v => [v & 255, v >> 8]);
    if (b2) { const k = +t.id.replace('b2-tienda-', ''); b2.listas[k] = Uint8Array.from(bytes); b2.cuentas[0] = b2.cuentas[0].slice(); b2.cuentas[0][k] = nums.length; tocaTiendas = true; cambios.push(`${t.nombre}: tienda`); continue; }
    const dir = u32(ov.d, p.ptr);
    if (t.objetos.length <= p.n) { if (p.en) C.poner(OV_TIENDAS5, dir, bytes); else C.poner(null, C.base9 + aOffset9(C.arm9(), dir, C.base9), bytes); }
    else { const d = C.reservar(bytes); C.poner(OV_TIENDAS5, ov.ram + p.ptr, [d & 255, (d >> 8) & 255, (d >> 16) & 255, d >>> 24]); }
    C.poner(OV_TIENDAS5, ov.ram + p.cuenta, [t.objetos.length]);
    cambios.push(`${t.nombre}: tienda`);
  } catch (e) { noAplicados.push(`${t.nombre}: ${e.message}.`); }
  return { cambios, noAplicados, guiones, vecinos, tocaTiendas };
}

/** Precio y bolsillo de cada objeto (a/0/2/4). Las Poké Balls van en el bolsillo de objetos; se separan por la marca de combate */
const BOLS5 = ['objetos', 'objetos', 'mt', 'bayas', 'clave'];
export function atributosObjetos5(datos) {
  return new Map(datos.flatMap((d, k) => { if (!k || d.length < 10) return []; const v = u16(d, 8); return [[k, { precio: u16(d, 0) * 10, bolsillo: v & 0x800 ? 'balls' : BOLS5[(v >> 7) & 15] ?? null }]]; }));
}
export const LUGARES5 = LUGARES, LUGARES5B = 109;
