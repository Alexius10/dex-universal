// v1.97: iniciales, regalos, Huevo y fósiles de Negro 2 y Blanco 2 (los de Negro y Blanco, en regalos5.js). Cada sitio se identifica por archivo de
// guiones y orden, no por la especie: así vale aunque el hack ya los haya cambiado.
// - Iniciales: los da el guion 854 (mirador de Ciudad Engobe); la pantalla de elección (overlay 316) lleva su lista para el dibujo y el grito. Los
//   nombran también los guiones 808 (concurso de Pueblo Terracota) y 878, y a mano los textos 53 y 633.
// - Orden 0x10E: resultado, especie, forma, nivel, habilidad (3 = oculta), sexo (0 macho, 1 hembra, 2 cualquiera), variocolor, objeto y Ball.
//   Si el nuevo no tiene habilidad oculta, el juego le pone una normal.
// - Orden 0x2EA (el Zorua de N): resultado, especie, nivel, naturaleza…
import { buscarTodas } from './buscar.js';
import { u16, u32 } from './nds.js';
import { ordenes5, B2W2 } from './guiones5.js';
import { abrirTextos5, cerrarTextos5, cambiarTrozo5, codificar5, ajustar5, plano5 } from './textos5.js';

export const OV_ELECCION5B = 316, RUTA_ELECCION5B = 'a/2/0/2';
const MAX = 649, BANCO = { especies: 90, tipos: 398, altura: 451, peso: 471 };
const GRITO = [0x08, 0x3d, 0x60, 0x59, 0x00, 0x23, 0x42, 0x00, 0x09, 0x48, 0x80, 0x5a, 0x40, 0x22];
const CAJA = 854;
// a qué inicial (0 Snivy, 1 Tepig, 2 Oshawott) corresponde cada «el nombre n es …» de cada guion, en orden
const NOMBRES = { [CAJA]: [0, 0, 1, 1, 2, 2, 0, 1, 2, 1, 2, 0, 0, 1, 2, 0, 1, 2], 808: [0, 1, 2], 878: [2, 1, 0] };
const INI = [['inicial-1', 'Snivy'], ['inicial-2', 'Tepig'], ['inicial-3', 'Oshawott']], INI_TIPO = [37, 36, 35]; // líneas del banco 169
const ESCRITOS = [[7, 15, 11], [9, 17, 13], [8, 16, 12]]; // banco 53: dos frases y una opción en mayúsculas
// banco 633, el concurso de Pueblo Terracota: [línea de la altura, ¿es verdad?, línea del peso, ¿es verdad?]
const CONCURSO = [[1, false, 3, false], [5, true, 6, true], [9, false, 11, true]];
const FOSILES = [[103, 'Aerodactyl', 'Ámbar Viejo'], [101, 'Omanyte', 'Fósil Hélix'], [102, 'Kabuto', 'Fósil Domo'], [99, 'Lileep', 'Fósil Raíz'], [100, 'Anorith', 'Fósil Garra'], [105, 'Cranidos', 'Fósil Cráneo'], [104, 'Shieldon', 'Fósil Coraza'], [572, 'Tirtouga', 'Fósil Tapa'], [573, 'Archen', 'Fósil Pluma']], FOS = 1253;
// ultima: frases donde solo se cambia la última vez que lo nombra (las otras hablan de los Deerling del laboratorio)
// guion, orden, dónde va el nivel (desde sus datos), cuáles de esas órdenes, y los textos con su nombre escrito
const OTROS = [
  { id: 'magikarp', nombre: 'Magikarp del vendedor (Puente Progreso, 500 $)', g: 526, c: 0x10c, nivel: 6, n: 1, banco: 430, frases: [7, 8, 9, 10] },
  { id: 'deerling', nombre: 'Deerling del laboratorio de la Ruta 6', g: 664, c: 0x10e, nivel: 6, n: 4, banco: 544, frases: [9, 10, 12], ultima: [7], habilidad: 13 },
  { id: 'zorua', nombre: 'Zorua de N (Ciudad Fayenza)', g: 208, c: 0x2ea, nivel: 4, n: 1, banco: 123, frases: [11, 12, 16, 17, 38], voz: [31], grito: [0xab, 5, 6] },
  { id: 'eevee', nombre: 'Eevee de Ciudad Porcelana', g: 988, c: 0x10e, nivel: 6, n: 1, banco: 67, frases: [17, 18, 19, 20, 23] },
  { id: 'gible', nombre: 'Gible variocolor de Pueblo Ocre (del nieto de Mirto)', version: 'n', g: 880, c: 0x10e, nivel: 6, n: 2, cual: 0, banco: 653, frases: [39], nombra: 0 },
  { id: 'dratini', nombre: 'Dratini variocolor de Pueblo Ocre (del nieto de Mirto)', version: 'b', g: 880, c: 0x10e, nivel: 6, n: 2, cual: 1, banco: 653, frases: [40], nombra: 1 },
];
const HUEVO = 54;
const valida = v => v >= 1 && v <= MAX;

/** ov: { d, ram } de la pantalla de elección; scr: guiones. Lo que no esté como se espera queda en null */
export function localizarRegalos5B({ ov, scr }) {
  const memo = new Map(), O = k => { if (!memo.has(k)) memo.set(k, ordenes5(scr[k], B2W2, k) ?? []); return memo.get(k); };
  const nombres = k => O(k).filter(x => x.c === 0x57 && valida(u16(scr[k], x.a + 1))).map(x => x.a + 1), dan = (k, c, f) => O(k).filter(x => x.c === c && f(u16(scr[k], x.a + 2)));
  const r = { ini: null, fosiles: null, huevo: null, otros: {} };
  {
    const h = buscarTodas(ov.d, GRITO), p = h.length === 1 ? u32(ov.d, (h[0] + 8 + 4 & ~3) + 0x24) - ov.ram : -1, l = O(CAJA), da = dan(CAJA, 0x10c, v => v === 0x8025);
    const elige = l.filter((x, k) => x.c === 0x28 && u16(scr[CAJA], x.a) === 0x8025 && l[k + 1]?.c === 0x57).map(x => x.a + 2);
    if (p >= 0 && p + 6 <= ov.d.length && da.length === 1 && elige.length === 3) {
      const S = [0, 1, 2].map(k => u16(ov.d, p + 2 * k)), sitios = {}; let bien = S.every(valida) && elige.every((o, k) => u16(scr[CAJA], o) === S[k]);
      for (const [k, orden] of Object.entries(NOMBRES)) { sitios[k] = nombres(k); bien &&= sitios[k].length === orden.length && sitios[k].every((o, i) => u16(scr[k], o) === S[orden[i]]); }
      if (bien) r.ini = { S, lista: p, elige, sitios, nivel: da[0].a + 6 };
    }
  }
  for (const x of OTROS) {
    const l = dan(x.g, x.c, valida); if (l.length !== x.n) continue;
    const da = (x.cual == null ? l : [l[x.cual]]).map(o => o.a), nom = x.nombra == null ? [] : [nombres(x.g)[x.nombra]], esp = u16(scr[x.g], da[0] + 2);
    // grito: [orden, cuál, cuántos]. v2.01: por su sitio; antes, si el nuevo era uno de los otros que gritan en esa escena (Purrloin, Darmanitan…), al volver a abrir la ROM no aparecía el regalo
    const G = x.grito ? O(x.g).filter(o => o.c === x.grito[0]).map(o => o.a) : [], gri = x.grito && G.length === x.grito[2] && u16(scr[x.g], G[x.grito[1]]) === esp ? [G[x.grito[1]]] : [];
    if (da.every(a => u16(scr[x.g], a + 2) === esp) && nom.every(o => o != null && u16(scr[x.g], o) === esp) && (!x.grito || gri.length === 1)) r.otros[x.id] = { ...x, da, tambien: [...nom, ...gri] };
  }
  { const l = dan(HUEVO, 0x10f, valida); if (l.length === 1) r.huevo = l[0].a + 2; }
  { // «si el objeto es X, la especie es Y»
    const d = scr[FOS], l = O(FOS), m = new Map(), da = dan(FOS, 0x10c, v => v === 0x8023);
    l.forEach((x, k) => { if (x.c === 0x09 && u16(d, x.a) === 0x8022 && l[k + 1]?.c === 0x08 && l[k + 4]?.c === 0x28 && u16(d, l[k + 4].a) === 0x8023) m.set(u16(d, l[k + 1].a), l[k + 4].a + 2); });
    if (da.length === 1 && FOSILES.every(([it]) => m.has(it) && valida(u16(d, m.get(it))))) r.fosiles = { sitio: FOSILES.map(([it]) => m.get(it)), nivel: da[0].a + 6 };
  }
  return r;
}

export const N_REGALOS5B = 3 + OTROS.length - 1 + 1 + FOSILES.length;
export function leerRegalos5B(ctx, { especie, blanco }) {
  const L = localizarRegalos5B(ctx), { scr } = ctx, out = [], sin = { objeto: null, sin_objeto: true };
  if (L.ini) INI.forEach(([id, n], k) => out.push({ id: `b2-${id}`, nombre: `Inicial: ${n}`, especie: especie(L.ini.S[k]), nivel: u16(scr[CAJA], L.ini.nivel), ...sin, inicial: true, nivel_comun: 'iniciales' }));
  for (const x of OTROS) { const s = L.otros[x.id]; if (s && !(x.version && (x.version === 'b') !== blanco)) out.push({ id: `b2-${x.id}`, nombre: x.nombre, especie: especie(u16(scr[x.g], s.da[0] + 2)), nivel: u16(scr[x.g], s.da[0] + x.nivel), ...sin }); }
  if (L.huevo != null) out.push({ id: 'b2-huevo-happiny', nombre: 'Huevo de Happiny (acceso de Ciudad Esmalte)', especie: especie(u16(scr[HUEVO], L.huevo)), nivel: 1, huevo: true, sin_nivel: true });
  if (L.fosiles) FOSILES.forEach(([, p, f], k) => out.push({ id: `b2-fosil-${p.toLowerCase()}`, nombre: `${p} del ${f} (Museo de Ciudad Esmalte)`, especie: especie(u16(scr[FOS], L.fosiles.sitio[k])), nivel: u16(scr[FOS], L.fosiles.nivel), ...sin, nivel_comun: 'fosiles' }));
  return out;
}

/** C: codigoNDS; scr: guiones (se modifican); textos: { banco, poner, ancho, sistema(n) → líneas }. tipo(id) → número del primer tipo; dibujar(k, especie); habilidad(id) → [nombre, explicación] de la oculta (o de las normales, si no tiene) */
/** «Su habilidad es Dicha. Dicen que…»: nombre y explicación de la que llevará el nuevo */
function lineaHabilidad(c, [nombre, dice], ancho) {
  const r = cambiarTrozo5(c, /(?<=habilidad es )[^.\u0001]+/u, nombre); if (!r) return null;
  const { s, pos } = plano5(r), k = s.indexOf('\u0001'); if (k < 0) return null; // la orden de página nueva
  const n = [...r.slice(0, pos[k + (s[k + 1] === '\n' ? 2 : 1)]), ...codificar5(dice), 0xffff]; n.marca = c.marca; return ajustar5(n, ancho);
}
export function escribirRegalos5B({ C, scr, textos, dibujar, enMapa = () => {} }, base, editado, { ixEsp, tipo, habilidad }) {
  const cambios = [], noAplicados = []; let guiones = false;
  const bR = new Map((base ?? []).map(x => [x.id, x])), cambia = (editado ?? []).filter(x => { const b = bR.get(x.id); return b && JSON.stringify(b) !== JSON.stringify(x); });
  if (!cambia.length) return { cambios, noAplicados, guiones };
  const L = localizarRegalos5B({ ov: C.overlay(OV_ELECCION5B), scr });
  const w = (k, o, v) => { scr[k][o] = v & 255; scr[k][o + 1] = v >> 8; guiones = true; };
  const num = x => { const s = ixEsp(x.especie); if (!valida(s)) throw new Error(`«${x.especie}» no existe en este juego`); return s; };
  const sis = n => textos.sistema(n).map(c => plano5(c).s), NOM = sis(BANCO.especies), TIPOS = sis(BANCO.tipos).slice(0, 17);
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), pal = s => new RegExp(`(?<![\\p{L}])${esc(s)}(?![\\p{L}])`, 'u'), reTipo = new RegExp(`(?<![\\p{L}])(${TIPOS.map(esc).join('|')})(?![\\p{L}])`, 'u');
  const abiertos = new Map(), banco = n => { if (!abiertos.has(n)) abiertos.set(n, abrirTextos5(textos.banco(n))); return abiertos.get(n); };
  const linea = (n, i, f, reparte = true) => { const t = banco(n); if (!t[i]) return; const r = f(t[i]); if (r) t[i] = reparte ? ajustar5(r, textos.ancho) : r; };
  const comun = {};
  for (const x of cambia) if (x.nivel_comun && x.nivel !== bR.get(x.id).nivel) comun[x.nivel_comun] ??= x.nivel;
  const nivelar = (x, poner) => { const n = x.nivel_comun ? comun[x.nivel_comun] : x.nivel !== bR.get(x.id).nivel ? x.nivel : null; if (n == null) return; if (!(Number.isInteger(n) && n >= 1 && n <= 100)) throw new Error('el nivel debe estar entre 1 y 100'); poner(n); if (x.nivel !== n) noAplicados.push(`${x.nombre}: comparte nivel con los demás de su grupo; se queda en ${n}.`); };

  const ini = cambia.filter(x => x.inicial);
  if (ini.length) try {
    const I = L.ini; if (!I) throw new Error('no se encuentran en la ROM');
    const S = [...I.S], T = [null, null, null];
    for (const x of ini) { const k = INI.findIndex(([id]) => `b2-${id}` === x.id); if (x.especie !== bR.get(x.id).especie) { S[k] = num(x); T[k] = x.especie; } }
    if (T.some(Boolean)) {
      C.poner(OV_ELECCION5B, C.overlay(OV_ELECCION5B).ram + I.lista, S.flatMap(v => [v & 255, v >> 8]));
      I.elige.forEach((o, k) => w(CAJA, o, S[k]));
      T.forEach((id, k) => { if (id) dibujar(k, S[k]); });
      for (const [k, orden] of Object.entries(NOMBRES)) I.sitios[k].forEach((o, i) => w(+k, o, S[orden[i]]));
      const alt = sis(BANCO.altura), kg = sis(BANCO.peso), coma = s => parseFloat(String(s).replace(',', '.'));
      T.forEach((id, k) => {
        if (!id) return;
        const antes = NOM[I.S[k]], ahora = NOM[S[k]], [a, b, may] = ESCRITOS[k], [la, va, lp, vp] = CONCURSO[k], cm = Math.round(coma(alt[S[k]]) * 100), hg = Math.round(coma(kg[S[k]]) * 10);
        if (TIPOS[tipo(id)]) linea(169, INI_TIPO[k], c => cambiarTrozo5(c, reTipo, TIPOS[tipo(id)]), false); // va centrada: cabe siempre en una línea
        for (const i of [a, b]) linea(53, i, c => cambiarTrozo5(c, pal(antes), ahora));
        linea(53, may, c => cambiarTrozo5(c, pal(antes.toUpperCase()), ahora.toUpperCase()), false);
        for (const i of [la, lp]) linea(633, i, c => cambiarTrozo5(c, pal(antes), ahora));
        // las preguntas siguen siendo verdad o mentira, como en el original, pero con la altura y el peso del nuevo
        if (cm > 0) linea(633, la, c => cambiarTrozo5(c, /[\d.,]+(?= centímetros)/u, String(cm + (va ? 0 : 10))));
        if (hg > 0) linea(633, lp, c => cambiarTrozo5(c, /[\d.,]+(?= kilos)/u, ((hg + (vp ? 0 : 1)) / 10).toFixed(1).replace(/\.0$/, '').replace('.', ',')));
      });
    }
    for (const x of ini) nivelar(x, n => w(CAJA, I.nivel, n));
    for (const x of ini) cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`Iniciales: ${e.message}.`); }

  for (const x of cambia) if (!x.inicial) try {
    const b = bR.get(x.id), s = num(x), otra = x.especie !== b.especie, f = FOSILES.findIndex(([, p]) => `b2-fosil-${p.toLowerCase()}` === x.id), o = L.otros[x.id.slice(3)];
    if (f >= 0) {
      if (!L.fosiles) throw new Error('no se encuentra en la ROM');
      if (otra) w(FOS, L.fosiles.sitio[f], s);
      nivelar(x, n => w(FOS, L.fosiles.nivel, n));
    } else if (x.id === 'b2-huevo-happiny') {
      if (L.huevo == null) throw new Error('no se encuentra en la ROM');
      w(HUEVO, L.huevo, s);
    } else {
      if (!o) throw new Error('no se encuentra en la ROM');
      const viejo = u16(scr[o.g], o.da[0] + 2);
      if (otra) {
        o.da.forEach((a, k) => { w(o.g, a + 2, s); if (o.c === 0x10e) { w(o.g, a + 4, o.id === 'deerling' && s === 585 ? k : 0); w(o.g, a + 10, o.id === 'eevee' && s === 133 ? 0 : 2); } }); // las cuatro formas son de Deerling; sexo, cualquiera
        if (o.id === 'zorua') enMapa(s); // v1.98: su dibujo, al lado de quien lo entrega
        for (const q of o.tambien) w(o.g, q, s);
        if (o.habilidad != null) linea(o.banco, o.habilidad, c => lineaHabilidad(c, habilidad(x.especie), textos.ancho), false);
        for (const i of o.ultima ?? []) linea(o.banco, i, c => cambiarTrozo5(c, new RegExp(`${pal(NOM[viejo]).source}(?![^]*${pal(NOM[viejo]).source})`, 'u'), NOM[s]));
        for (const i of o.voz ?? []) linea(o.banco, i, c => Object.assign([...codificar5(`¡${NOM[s]} te mira\nfijamente!`), 0xffff], { marca: c.marca })); // v1.98
        for (const i of o.frases) linea(o.banco, i, c => { let r = null, q = c; for (let v = 0; v < 6 && (q = cambiarTrozo5(q, pal(NOM[viejo]), '\ue000')); v++) r = q; for (let v = 0; r && v < 6; v++) r = cambiarTrozo5(r, /\ue000/u, NOM[s]) ?? r; return r; });
      }
      for (const a of o.da) if (x.nivel !== b.nivel) nivelar(x, n => w(o.g, a + o.nivel, n));
    }
    cambios.push(`${x.nombre}: cambiado`);
  } catch (e) { noAplicados.push(`${x.nombre}: ${e.message}.`); }
  for (const [n, t] of abiertos) { const r = cerrarTextos5(t), v = textos.banco(n); if (r.length !== v.length || r.some((q, i) => q !== v[i])) textos.poner(n, r); }
  return { cambios, noAplicados, guiones };
}
