// v1.86: iniciales, regalos, huevo y fósiles de Negro y Blanco. Los guiones y los textos son los mismos en las dos versiones.
// - Iniciales: el guion de la caja de regalo (782) los da; la pantalla de elección (overlay 223) lleva su lista para el dibujo y el grito. Siete
//   guiones más los nombran, y otro (652) nombra la evolución del que lleva Cheren. Cada sitio se identifica por archivo y orden, no por la
//   especie: así vale aunque el hack ya los haya cambiado o haya dos iguales.
// - Los textos escriben el nombre con una orden, y lo ponen los guiones; lo que va escrito a mano en la frase (el tipo del inicial, Magikarp,
//   Zorua) se cambia aquí.
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { ordenes5 } from './guiones5.js';
import { abrirTextos5, cerrarTextos5, cambiarTrozo5, ajustar5, plano5 } from './textos5.js';

const _ = null;
export const OV_ELECCION5 = 223, MAX_ESP5 = 649;
export const TEXTOS5 = { especies: 70, tipos: 199 };
// «grito(lista[elegido], …)»; el puntero a la lista está 38 bytes después de «ldr r0, [pc, #0x24]»
const GRITO = [0x08, 0x3d, 0x60, 0x59, 0x00, 0x23, 0x42, 0x00, 0x09, 0x48, 0x80, 0x5a, 0x40, 0x22];
const CAJA = 782, CHEREN = 652, MONOS = 304;
// a qué inicial (0 Snivy, 1 Tepig, 2 Oshawott) corresponde cada «el nombre n es …» de cada guion, en orden
const NOMBRES = { [CAJA]: [0, 1, 2, 2, 1, 0, 2, 1, 0], 634: [2, 0, 1, 0, 1, 2], 76: [2, 0, 1, 2, 0, 1], 112: [2, 0, 1], 12: [0, 1, 2] };
const EVOLUCION = [1, 2, 0]; // y en el 652, con la evolución que lleva entonces
const INI = [['inicial-1', 'Snivy'], ['inicial-2', 'Tepig'], ['inicial-3', 'Oshawott']], INI_TIPO = [18, 17, 16]; // líneas del banco 430
const MONO = [['mono-1', 'Panpour', 'Snivy', 5], ['mono-2', 'Pansage', 'Tepig', 6], ['mono-3', 'Pansear', 'Oshawott', 4]]; // líneas del banco 160
const DEBIL = [[MONOS, 3], [12, 3]]; // «se le dan mal los Pokémon de tipo…»
const FOSILES = [[103, 'Aerodactyl', 'Ámbar Viejo'], [101, 'Omanyte', 'Fósil Hélix'], [102, 'Kabuto', 'Fósil Domo'], [99, 'Lileep', 'Fósil Raíz'], [100, 'Anorith', 'Fósil Garra'], [105, 'Cranidos', 'Fósil Cráneo'], [104, 'Shieldon', 'Fósil Coraza'], [572, 'Tirtouga', 'Fósil Tapa'], [573, 'Archen', 'Fósil Pluma']];

const valida = v => v >= 1 && v <= MAX_ESP5, b16 = l => l.flatMap(v => [v & 255, v >> 8]);

/** ov: { d, ram } de la pantalla de elección; scr: guiones. Lo que no esté como se espera queda en null */
export function localizarRegalos5({ ov, scr }) {
  const O = k => ordenes5(scr[k]) ?? [];
  const r = { ini: null, monos: null, magikarp: null, zorua: null, huevo: null, fosiles: null };
  const nombres = k => O(k).filter(x => x.c === 0x57 && valida(u16(scr[k], x.a + 1))).map(x => x.a + 1);
  const dan = (k, c, f) => O(k).filter(x => x.c === c && f(u16(scr[k], x.a + 2)));
  { // Iniciales
    const h = buscarTodas(ov.d, GRITO), p = h.length === 1 ? u32(ov.d, (h[0] + 8 + 4 & ~3) + 0x24) - ov.ram : -1, l = O(CAJA), da = dan(CAJA, 0x10c, v => v === 0x8021);
    const elige = l.filter((x, k) => x.c === 0x28 && u16(scr[CAJA], x.a) === 0x8021 && l[k + 1]?.c === 0x57).map(x => x.a + 2);
    if (p >= 0 && p + 6 <= ov.d.length && da.length === 1 && elige.length === 3) {
      const S = [0, 1, 2].map(k => u16(ov.d, p + 2 * k)), sitios = {}; let bien = S.every(valida) && elige.every((o, k) => u16(scr[CAJA], o) === S[k]);
      for (const [k, orden] of Object.entries(NOMBRES)) { sitios[k] = nombres(k); bien &&= sitios[k].length === orden.length && sitios[k].every((o, i) => u16(scr[k], o) === S[orden[i]]); }
      const ev = nombres(CHEREN); bien &&= ev.length === 3;
      if (bien) r.ini = { S, lista: p, elige, sitios, ev, nivel: da[0].a + 6 };
    }
  }
  { // Los tres monos: en cada pareja de nombres, el inicial y el mono que le toca
    const d = scr[MONOS], n = nombres(MONOS), g = dan(MONOS, 0x10c, valida);
    if (n.length === 12 && g.length === 3 && g.every((x, k) => u16(d, x.a + 2) === u16(d, n[2 * k + 1]) && u16(d, x.a + 2) === u16(d, n[2 * k + 7])) && (!r.ini || [0, 1, 2].every(k => u16(d, n[2 * k]) === r.ini.S[k] && u16(d, n[2 * k + 6]) === r.ini.S[k])))
      r.monos = { da: g.map(x => x.a + 2), nombre: [0, 1, 2].map(k => [n[2 * k + 1], n[2 * k + 7]]), inicial: [0, 1, 2].map(k => [n[2 * k], n[2 * k + 6]]) };
  }
  const uno = (k, c) => { const g = dan(k, c, valida); return g.length === 1 ? g[0].a + 2 : null; };
  r.magikarp = uno(526, 0x10c); r.zorua = uno(94, 0x10e);
  { const o = uno(776, 0x10f), n = nombres(776); if (o != null && n.length === 1 && u16(scr[776], n[0]) === u16(scr[776], o)) r.huevo = [o, n[0]]; }
  { // Fósiles: «si el objeto es X, la especie es Y»
    const d = scr[877], l = O(877), m = new Map(), da = dan(877, 0x10c, v => v === 0x8023);
    l.forEach((x, k) => { if (x.c === 0x09 && u16(d, x.a) === 0x8022 && l[k + 1]?.c === 0x08 && l[k + 4]?.c === 0x28 && u16(d, l[k + 4].a) === 0x8023) m.set(u16(d, l[k + 1].a), l[k + 4].a + 2); });
    if (da.length === 1 && FOSILES.every(([it]) => m.has(it) && valida(u16(d, m.get(it))))) r.fosiles = { sitio: FOSILES.map(([it]) => m.get(it)), nivel: da[0].a + 6 };
  }
  return r;
}

export function leerRegalos5(ctx, { especie }) {
  const L = localizarRegalos5(ctx), { scr } = ctx, out = [], sin = { objeto: null, sin_objeto: true };
  if (L.ini) INI.forEach(([id, n], k) => out.push({ id: `bw-${id}`, nombre: `Inicial: ${n}`, especie: especie(L.ini.S[k]), nivel: u16(scr[CAJA], L.ini.nivel), ...sin, inicial: true, nivel_comun: 'iniciales' }));
  if (L.monos) MONO.forEach(([id, n, i], k) => out.push({ id: `bw-${id}`, nombre: `${n} de la Solar de los Sueños (si elegiste a ${i})`, especie: especie(u16(scr[MONOS], L.monos.da[k])), nivel: u16(scr[MONOS], L.monos.da[k] + 4), ...sin }));
  if (L.magikarp != null) out.push({ id: 'bw-magikarp', nombre: 'Magikarp del vendedor (Puente Progreso, 500 $)', especie: especie(u16(scr[526], L.magikarp)), nivel: u16(scr[526], L.magikarp + 4), ...sin });
  if (L.huevo) out.push({ id: 'bw-huevo-larvesta', nombre: 'Huevo de Larvesta (Ruta 18)', especie: especie(u16(scr[776], L.huevo[0])), nivel: 1, huevo: true, sin_nivel: true });
  if (L.fosiles) FOSILES.forEach(([, p, f], k) => out.push({ id: `bw-fosil-${p.toLowerCase()}`, nombre: `${p} del ${f} (Museo de Ciudad Esmalte)`, especie: especie(u16(scr[877], L.fosiles.sitio[k])), nivel: u16(scr[877], L.fosiles.nivel), ...sin, nivel_comun: 'fosiles' }));
  if (L.zorua != null) out.push({ id: 'bw-zorua', nombre: 'Zorua de Ciudad Porcelana (con el Celebi de un evento)', especie: especie(u16(scr[94], L.zorua)), nivel: u16(scr[94], L.zorua + 4), ...sin });
  return out;
}

/** C: codigoNDS; scr: guiones (se modifican); textos: { banco, poner, ancho, sistema(n) → líneas }. tipo(id) → número del primer tipo;
 *  eficacia(tipo, id) → lo que hace un ataque de ese tipo a ese Pokémon; evolucionada(id) → el que llevaría Cheren en la Ruta 4;
 *  dibujar(k, especie): el dibujo grande de la pantalla de elección */
export function escribirRegalos5({ C, scr, textos, dibujar }, base, editado, { ixEsp, tipo, eficacia, contra, evolucionada }) {
  const cambios = [], noAplicados = []; let guiones = false;
  const bR = new Map((base ?? []).map(x => [x.id, x])), cambia = (editado ?? []).filter(x => { const b = bR.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (!cambia.length) return { cambios, noAplicados, guiones };
  const L = localizarRegalos5({ ov: C.overlay(OV_ELECCION5), scr });
  const w = (k, o, v) => { scr[k][o] = v & 255; scr[k][o + 1] = v >> 8; guiones = true; };
  const num = x => { const s = ixEsp(x.especie); if (!valida(s)) throw new Error(`«${x.especie}» no existe en este juego`); return s; };
  const NOM = textos.sistema(TEXTOS5.especies).map(c => plano5(c).s), TIPOS = textos.sistema(TEXTOS5.tipos).map(c => plano5(c).s).slice(0, 17);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), reTipo = new RegExp(`(?<![\\p{L}])(${TIPOS.map(esc).join('|')})(?![\\p{L}])`, 'u');
  const abiertos = new Map(), banco = n => { if (!abiertos.has(n)) abiertos.set(n, abrirTextos5(textos.banco(n))); return abiertos.get(n); };
  const linea = (n, i, f, reparte = true) => { const t = banco(n); if (!t[i]) return; const r = f(t[i]); if (r) t[i] = reparte ? ajustar5(r, textos.ancho) : r; };
  const comun = {};
  for (const x of cambia) if (x.nivel_comun && x.nivel !== bR.get(x.id).nivel) comun[x.nivel_comun] ??= x.nivel;
  const nivelar = (x, poner) => { const n = x.nivel_comun ? comun[x.nivel_comun] : x.nivel !== bR.get(x.id).nivel ? x.nivel : null; if (n == null) return; if (!(Number.isInteger(n) && n >= 1 && n <= 100)) throw new Error('el nivel debe estar entre 1 y 100'); poner(n); if (x.nivel !== n) noAplicados.push(`${x.nombre}: comparte nivel con los demás de su grupo; se queda en ${n}.`); };
  const falta = 'no se encuentra en la ROM', idDe = pre => editado.find(x => x.id === `bw-${pre}`)?.especie;

  // ---- Iniciales
  const ini = cambia.filter(x => x.inicial);
  if (ini.length) try {
    const I = L.ini; if (!I) throw new Error('no se encuentran en la ROM');
    const S = [...I.S], T = [null, null, null];
    for (const x of ini) { const k = INI.findIndex(([id]) => `bw-${id}` === x.id); if (x.especie !== bR.get(x.id).especie) { S[k] = num(x); T[k] = x.especie; } }
    if (T.some(Boolean)) {
      C.poner(OV_ELECCION5, C.overlay(OV_ELECCION5).ram + I.lista, b16(S));
      I.elige.forEach((o, k) => w(CAJA, o, S[k]));
      T.forEach((id, k) => { if (id) dibujar(k, S[k]); });
      for (const [k, orden] of Object.entries(NOMBRES)) I.sitios[k].forEach((o, i) => w(k, o, S[orden[i]]));
      EVOLUCION.forEach((k, i) => { if (T[k]) w(CHEREN, I.ev[i], ixEsp(evolucionada(T[k])) ?? S[k]); });
      if (L.monos) L.monos.inicial.forEach((l, k) => l.forEach(o => w(MONOS, o, S[k])));
      T.forEach((id, k) => { if (id && TIPOS[tipo(id)]) linea(430, INI_TIPO[k], c => cambiarTrozo5(c, reTipo, TIPOS[tipo(id)]), false); }); // va centrada a lo ancho de la pantalla (256 puntos): cabe siempre en una línea
      // «a este Pokémon se le dan mal los de tipo…»
      for (const [g, n] of DEBIL) {
        const l = (ordenes5(scr[g]) ?? []).filter(x => x.c === 0x56 && u16(scr[g], x.a + 1) < 17).map(x => x.a + 1); if (l.length !== n) continue;
        T.forEach((id, k) => { if (!id) return; const e = TIPOS.map((q, t) => eficacia(t, id)), v = u16(scr[g], l[k]), m = Math.max(...e); if (e[v] < 2 && m > 1) w(g, l[k], e.indexOf(m)); });
      }
    }
    for (const x of ini) nivelar(x, n => w(CAJA, I.nivel, n));
    for (const x of ini) cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`Iniciales: ${e.message}.`); }

  // ---- Lo demás
  for (const x of cambia) if (!x.inicial) try {
    const b = bR.get(x.id), s = num(x), otra = x.especie !== b.especie, k = MONO.findIndex(([id]) => `bw-${id}` === x.id), f = FOSILES.findIndex(([, p]) => `bw-fosil-${p.toLowerCase()}` === x.id);
    if (k >= 0) {
      if (!L.monos) throw new Error(falta);
      if (otra) {
        for (const o of [L.monos.da[k], ...L.monos.nombre[k]]) w(MONOS, o, s);
        const t = tipo(x.especie), suyo = idDe(INI[k][0]);
        if (TIPOS[t]) linea(160, MONO[k][3], c => { // «usa movimientos de tipo A, así que te será útil contra los Pokémon de tipo B»
          const m = plano5(c).s.split(reTipo); if (m.length !== 5) return cambiarTrozo5(c, reTipo, TIPOS[t]);
          const bueno = v => contra(t, v) > 1, teme = TIPOS.map((q, v) => v).filter(v => bueno(v)), v0 = TIPOS.indexOf(m[3]), v = bueno(v0) ? v0 : teme.find(q => suyo && eficacia(q, suyo) > 1) ?? teme[0] ?? v0;
          return cambiarTrozo5(cambiarTrozo5(c, new RegExp(`${esc(m[3])}(?![^]*${esc(m[3])})`), TIPOS[v]) ?? c, new RegExp(esc(m[1])), TIPOS[t]);
        });
      }
      nivelar(x, n => w(MONOS, L.monos.da[k] + 4, n));
    } else if (f >= 0) {
      if (!L.fosiles) throw new Error(falta);
      if (otra) w(877, L.fosiles.sitio[f], s);
      nivelar(x, n => w(877, L.fosiles.nivel, n));
    } else if (x.id === 'bw-huevo-larvesta') {
      if (!L.huevo) throw new Error(falta);
      for (const o of L.huevo) w(776, o, s);
    } else {
      const [g, o, bn, frases] = x.id === 'bw-magikarp' ? [526, L.magikarp, 279, [25, 26, 27, 28]] : x.id === 'bw-zorua' ? [94, L.zorua, 52, [13, 14, 30]] : [];
      if (o == null) throw new Error(falta);
      const viejo = u16(scr[g], o);
      if (otra) { w(g, o, s); for (const i of frases) linea(bn, i, c => cambiarTrozo5(c, new RegExp(`(?<![\\p{L}])${esc(NOM[viejo])}(?![\\p{L}])`, 'u'), NOM[s])); }
      nivelar(x, n => w(g, o + 4, n));
    }
    cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  for (const [n, t] of abiertos) { const r = cerrarTextos5(t), v = textos.banco(n); if (r.length !== v.length || r.some((q, i) => q !== v[i])) textos.poner(n, r); }
  return { cambios, noAplicados, guiones };
}
