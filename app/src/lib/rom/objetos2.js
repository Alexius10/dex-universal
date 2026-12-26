// Objetos de los mapas y tiendas de Cristal, leídos y escritos en la ROM del usuario.
// Formato (pret/pokecrystal, comprobado en la ROM española):
// - Cabecera de mapa (9 bytes) -> atributos del mapa: borde, alto, ancho, bloques (banco + puntero), scripts
//   (banco + puntero), eventos (puntero, en el banco de los scripts).
// - Eventos: 2 bytes de relleno; teletransportes (n + 5n), coordenadas (n + 8n), fondo (n + 5n), personas (n + 13n).
//   Fondo tipo 7 = objeto oculto: el puntero lleva a (bandera u16, objeto u8).
//   Persona de tipo 1 (byte 7, 4 bits bajos) = objeto visible: el puntero lleva a (objeto u8, cantidad u8).
// - Tiendas: tabla de punteros (34 en Cristal) a listas (n.º de objetos, objetos, 0xFF) seguidas. Justo después
//   va la tienda por defecto, que usa el código: no se toca. Una lista tiene como mucho 14 objetos (el juego la
//   copia a un hueco de 16 bytes con el número y el 0xFF).
// - Atributos de objeto: registros de 7 bytes (precio u16, efecto, parámetro, propiedad, bolsillo, menús).

const BANCO = 0x4000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const off = (banco, p) => banco * BANCO + p - 0x4000;
export const MAX_TIENDA = 14;
const NOMBRES_TIENDA = ['Ciudad Cerezo', 'Ciudad Cerezo (con Pokédex)', 'Ciudad Malva', 'Pueblo Azalea', 'Ciudad Orquídea',
  'C. Comercial Trigal, 2.ª planta (1)', 'C. Comercial Trigal, 2.ª planta (2)', 'C. Comercial Trigal, 3.ª planta', 'C. Comercial Trigal, 4.ª planta',
  'C. Comercial Trigal, 5.ª planta (1)', 'C. Comercial Trigal, 5.ª planta (2)', 'C. Comercial Trigal, 5.ª planta (3)', 'C. Comercial Trigal, 5.ª planta (4)',
  'Ciudad Olivo', 'Ciudad Iris', 'Pueblo Caoba (con el Team Rocket)', 'Pueblo Caoba', 'Ciudad Endrino', 'Ciudad Verde', 'Ciudad Plateada',
  'Ciudad Celeste', 'Pueblo Lavanda', 'Ciudad Carmín', 'C. Comercial Azulona, 2.ª planta (1)', 'C. Comercial Azulona, 2.ª planta (2)',
  'C. Comercial Azulona, 3.ª planta', 'C. Comercial Azulona, 4.ª planta', 'C. Comercial Azulona, 5.ª planta (1)', 'C. Comercial Azulona, 5.ª planta (2)',
  'Ciudad Fucsia', 'Ciudad Azafrán', 'Mt. Moon', 'Meseta Añil', 'Subterráneo de Trigal'];
const BOLSILLO = { 1: 'objetos', 2: 'clave', 3: 'balls', 4: 'mt' };

/** Atributos de los objetos: Map índice -> { precio, bolsillo } */
export function atributosObjetos2(d) {
  for (let p = 0; p + 7 * 255 < d.length; p++) {
    if (u16(d, p) !== 0 || u16(d, p + 7) !== 1200 || u16(d, p + 21) !== 600 || u16(d, p + 28) !== 200) continue;
    if (![1, 2, 3, 4].includes(d[p + 5])) continue;
    const m = new Map();
    for (let k = 1; k <= 255; k++) { const q = p + (k - 1) * 7; m.set(k, { precio: u16(d, q), bolsillo: BOLSILLO[d[q + 5]] ?? null }); }
    return m;
  }
  return null;
}

/** Recorre los mapas y devuelve los objetos (visibles y ocultos) con su posición en la ROM */
function objetosMapas(d, mapas, nombreMapa) {
  const nBancos = d.length / BANCO;
  const out = [], vistos = new Set();
  const { w, B } = mapas;
  for (let g = 1; g <= 26; g++) {
    const n = g < 26 ? (w[g] - w[g - 1]) / 9 : 60;
    for (let m = 1; m <= n; m++) {
      const h = B + w[g - 1] - 0x4000 + (m - 1) * 9;
      const at = u16(d, h + 3);
      if (d[h] >= nBancos || at < 0x4000 || at >= 0x8000) break;
      const a = off(d[h], at), sb = d[a + 6], ep = u16(d, a + 9);
      if (sb >= nBancos || ep < 0x4000 || ep >= 0x8000) break;
      let e = off(sb, ep) + 2;
      const nw = d[e]; if (nw > 64) break; e += 1 + 5 * nw;
      const nc = d[e]; if (nc > 64) break; e += 1 + 8 * nc;
      const nb = d[e]; if (nb > 64) break;
      for (let i = 0; i < nb; i++) {
        const q = e + 1 + 5 * i;
        if (d[q + 2] !== 7) continue;
        const s = off(sb, u16(d, q + 3)) + 2;
        if (!vistos.has(s) && d[s] >= 1) { vistos.add(s); out.push({ off: s, oculto: true, g, m, lugar: nombreMapa(g, m) }); }
      }
      e += 1 + 5 * nb;
      const no = d[e]; if (no > 64) break;
      for (let i = 0; i < no; i++) {
        const q = e + 1 + 13 * i;
        if ((d[q + 7] & 15) !== 1) continue;
        const s = off(sb, u16(d, q + 9));
        if (!vistos.has(s) && d[s] >= 1) { vistos.add(s); out.push({ off: s, oculto: false, cantidad: d[s + 1], g, m, lugar: nombreMapa(g, m) }); }
      }
    }
  }
  return out;
}

/** Tabla de tiendas: punteros a listas válidas y seguidas. Devuelve { t, B, listas: [{ o, n }], fin } o null */
export function localizarTiendas2(d) {
  const valida = o => { const n = d[o]; if (!(n >= 1 && n <= MAX_TIENDA)) return -1; for (let k = 1; k <= n; k++) if (!d[o + k] || d[o + k] === 0xff) return -1; return d[o + n + 1] === 0xff ? n : -1; };
  for (let t = 0; t + 40 < d.length; t++) {
    const B = Math.floor(t / BANCO) * BANCO;
    const p0 = u16(d, t);
    if (p0 < 0x4000 || p0 >= 0x8000 || B + p0 - 0x4000 <= t) continue;
    // Punteros seguidos a listas válidas del mismo banco. En la ROM original las listas van seguidas tras la
    // tabla; en una ROM ya modificada por la app pueden estar en el espacio libre del banco.
    const listas = [];
    for (let i = 0; i < 60; i++) {
      const p = u16(d, t + 2 * i);
      if (p < 0x4000 || p >= 0x8000) break;
      const o = B + p - 0x4000, n = valida(o);
      if (n < 0) break;
      listas.push({ o, n });
    }
    // v1.75: detrás de la tabla puede haber dos bytes (cuántos objetos vende la primera tienda y cuál es el primero) que
    // parezcan otro puntero válido: salía una tienda de más y se perdían los nombres. La tabla acaba donde empieza la
    // primera lista y, si las 34 del juego van seguidas (así las deja también la app), en la 34.
    const tope = Math.min(...listas.map(l => l.o).filter(o => o > t)), nT = NOMBRES_TIENDA.length;
    while (listas.length && t + 2 * listas.length > tope) listas.pop();
    if (listas.length > nT && listas.slice(1, nT).every((l, i) => l.o === listas[i].o + listas[i].n + 2)) listas.length = nT;
    if (listas.length < 20) continue;
    const seguidas = listas.every((l, i) => (i ? l.o === listas[i - 1].o + listas[i - 1].n + 2 : l.o === t + 2 * listas.length));
    const ult = listas[listas.length - 1];
    return { t, B, listas, fin: seguidas ? ult.o + ult.n + 2 : null };
  }
  return null;
}

/**
 * Lee objetos del suelo y tiendas. `objeto(k)` da el id del objeto k; `lugares` = { localizar, nombreMapa }.
 */
export function leerObjetos2(d, { objeto, mapas, nombreMapa }) {
  const avisos = [];
  let objetos_mapa = [], tiendas = [];
  if (mapas) {
    objetos_mapa = objetosMapas(d, mapas, nombreMapa).map(x => ({
      id: `cr-obj-${x.off.toString(16)}`, lugar: x.lugar, oculto: x.oculto, objeto: objeto(d[x.off]), crudo: { off: x.off, mapa: `${x.g}-${x.m}` },
    })).filter(x => x.objeto);
  } else avisos.push('No se encontraron los mapas: no se leen los objetos del suelo.');
  const T = localizarTiendas2(d);
  if (T) tiendas = T.listas.map((l, i) => ({ id: `cr-tienda-${i + 1}`, nombre: T.listas.length === NOMBRES_TIENDA.length ? NOMBRES_TIENDA[i] : `Tienda ${i + 1}`, objetos: [...d.slice(l.o + 1, l.o + 1 + l.n)].map(objeto) }));
  else avisos.push('No se encontraron las tiendas.');
  return { objetos_mapa, tiendas, avisos };
}

/**
 * Escribe objetos del suelo y tiendas. `ixObj(id)` da el índice del objeto; `reservar(banco, n)` da espacio libre.
 */
export function escribirObjetos2(d, poner, base, editado, { ixObj, reservar }) {
  const cambios = [], noAplicados = [];
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ix = id => { const k = ixObj(id); if (!(k >= 1 && k <= 254)) throw new Error(`el objeto «${id}» no existe en este juego`); return k; };
  // Suelo
  const bObj = new Map((base.objetos_mapa ?? []).map(x => [x.id, x]));
  let nSuelo = 0;
  for (const x of editado.objetos_mapa ?? []) {
    const b = bObj.get(x.id);
    if (!b) { noAplicados.push(`${x.lugar}: no se pueden añadir objetos nuevos al mapa.`); continue; }
    if (b.objeto === x.objeto) continue;
    try { poner(b.crudo.off, [ix(x.objeto)]); nSuelo++; } catch (e) { noAplicados.push(`${x.lugar}: ${e.message}.`); }
  }
  if (nSuelo) cambios.push(`Objetos del suelo: ${nSuelo} cambiados`);
  // Tiendas
  const bTi = new Map((base.tiendas ?? []).map(x => [x.id, x]));
  const eTi = new Map((editado.tiendas ?? []).map(x => [x.id, x]));
  if ([...eTi.values()].some(t => !igual(t.objetos, bTi.get(t.id)?.objetos))) {
    const T = localizarTiendas2(d);
    if (!T) { noAplicados.push('Tiendas: no se encontraron en la ROM.'); return { cambios, noAplicados }; }
    try {
      const listas = T.listas.map((l, i) => {
        const id = `cr-tienda-${i + 1}`, t = eTi.get(id) ?? bTi.get(id);
        if (!t) return [...d.slice(l.o, l.o + l.n + 2)];
        if (!t.objetos.length || t.objetos.length > MAX_TIENDA) throw new Error(`${t.nombre}: una tienda tiene de 1 a ${MAX_TIENDA} objetos`);
        return [t.objetos.length, ...t.objetos.map(ix), 0xff];
      });
      const total = listas.reduce((s, l) => s + l.length, 0);
      const ini = T.listas[0].o, hueco = T.fin != null ? T.fin - ini : -1;
      // Si caben en su sitio, ahí; si no, al espacio libre del mismo banco
      const dest = total <= hueco ? ini : reservar(T.B / BANCO, total);
      const bytes = listas.flat();
      if (dest === ini && total < hueco) bytes.push(...Array(hueco - total).fill(0xff));
      poner(dest, bytes);
      const tabla = [];
      let o = dest;
      for (const l of listas) { const p = o - T.B + 0x4000; tabla.push(p & 255, p >> 8); o += l.length; }
      poner(T.t, tabla);
      for (const t of eTi.values()) if (!igual(t.objetos, bTi.get(t.id)?.objetos)) cambios.push(`${t.nombre}: tienda`);
    } catch (e) { noAplicados.push(`Tiendas: ${e.message}.`); }
  }
  return { cambios, noAplicados };
}
