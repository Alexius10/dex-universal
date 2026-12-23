// Entrenadores de Cristal (2.ª generación), leídos y escritos en la ROM del usuario.
// Formato (pret/pokecrystal, comprobado en la ROM española):
// - TrainerGroups: una tabla de punteros de 2 bytes, uno por clase de entrenador, todos al mismo banco.
// - Cada clase: sus entrenadores seguidos. Cada entrenador: nombre (texto acabado en 0x50), tipo (0 normal,
//   1 con movimientos, 2 con objeto, 3 con objeto y movimientos) y su equipo: por Pokémon, nivel, especie,
//   [objeto], [4 movimientos]; el equipo acaba en 0xFF. El juego busca al entrenador n.º N de una clase
//   saltando los N-1 anteriores, así que no hay tamaños ni índices que mantener: basta con los punteros.
// - Nombres de las clases: lista de textos acabados en 0x50, uno por clase.
// Para poder cambiar el tamaño de los equipos se reescribe todo el bloque de equipos, en el mismo sitio, usando
// también el espacio libre del final de su banco; después se ajustan los punteros de las clases.

import { esOroPlata } from './familia2.js';

const BANCO = 0x4000;
const u16 = (d, o) => d[o] | (d[o + 1] << 8);

/** Lee un entrenador en `o`. Devuelve null si los bytes no tienen el formato. */
function leerUno(d, o, fin) {
  const ini = o;
  let n = 0;
  while (o < fin && d[o] !== 0x50) { if (++n > 16) return null; o++; }
  if (o >= fin || n === 0) return null;
  const nombreFin = ++o;
  const tipo = d[o++];
  if (tipo > 3) return null;
  const obj = tipo & 2, mov = tipo & 1;
  const equipo = [];
  while (o < fin && d[o] !== 0xff) {
    const nivel = d[o], esp = d[o + 1];
    if (!(nivel >= 1 && nivel <= 100 && esp >= 1 && esp <= 251) || equipo.length >= 6) return null;
    const m = { nivel, esp, obj: 0, movs: null };
    o += 2;
    if (obj) m.obj = d[o++];
    if (mov) { m.movs = [d[o], d[o + 1], d[o + 2], d[o + 3]]; if (m.movs.some(x => x > 251)) return null; o += 4; }
    equipo.push(m);
  }
  if (o >= fin || !equipo.length) return null;
  return { ini, nombreFin, tipo, equipo, fin: o + 1 };
}

/** Localiza la tabla de clases y el bloque de equipos. Devuelve null si no es una ROM con este formato. */
export function localizarEnt2(d) {
  for (let t = 0; t + 2 * 60 < d.length; t++) {
    const p0 = u16(d, t);
    if (p0 < 0x4000 || p0 >= 0x8000) continue;
    const B = Math.floor(t / BANCO) * BANCO;
    // Punteros no decrecientes al mismo banco; la primera clase empieza justo después de la tabla o más adelante
    const w = [p0];
    for (let i = 1; i < 120; i++) { const p = u16(d, t + 2 * i); if (p < w[i - 1] || p >= 0x8000) break; w.push(p); }
    if (w.length < 60) continue;
    const off = p => B + p - 0x4000;
    if (off(w[0]) < t + 2 * w.length) continue;
    // Las primeras clases deben contener entrenadores válidos de principio a fin
    let ok = true, n6 = 0;
    for (let c = 0; c < 6 && ok; c++) {
      let o = off(w[c]);
      const fin = off(w[c + 1]);
      while (o < fin && ok) { const e = leerUno(d, o, fin); if (!e) ok = false; else { o = e.fin; n6++; } }
      ok = ok && o === fin;
    }
    // Al menos un entrenador en cada una de las primeras clases (los líderes): descarta tablas casuales vacías
    if (!ok || n6 < 6) continue;
    // Recorre todas las clases. La última acaba donde deja de haber entrenadores (relleno del banco).
    const clases = [];
    const finBanco = B + BANCO;
    for (let c = 0; c < w.length; c++) {
      const ini = off(w[c]), fin = c + 1 < w.length ? off(w[c + 1]) : finBanco;
      const ents = [];
      let o = ini;
      while (o < fin) {
        if (c + 1 === w.length && d[o] === 0) break;
        const e = leerUno(d, o, fin);
        if (!e) { ok = false; break; }
        ents.push(e); o = e.fin;
      }
      if (!ok) break;
      clases.push({ ini, fin: o, ents });
    }
    if (!ok) continue;
    if (clases.reduce((x, c) => x + c.ents.length, 0) < 100) continue;
    return { tabla: t, B, n: w.length, clases, ini: clases[0].ini, fin: clases[clases.length - 1].fin, finBanco };
  }
  return null;
}


// ---- Traslado de los equipos a un banco vacío (cuando no caben en su banco)
// El código del juego que lee los equipos (ReadTrainerParty con TrainerType1-4, y GetTrainerName) está en el
// mismo banco que los datos y los lee directamente. Para usar un banco vacío se copia ese código allí (con sus
// direcciones internas ajustadas), junto con la tabla de clases y los equipos, y en el banco original se dejan
// dos entradas cortas que llaman a la copia con FarCall (rst $08). ComputeTrainerReward sigue en su sitio.
const LARGO = op => {
  if ([0x01, 0x11, 0x21, 0x31, 0x08, 0xc2, 0xc3, 0xca, 0xd2, 0xda, 0xc4, 0xcc, 0xcd, 0xd4, 0xdc, 0xea, 0xfa].includes(op)) return 3;
  if ([0x06, 0x0e, 0x16, 0x1e, 0x26, 0x2e, 0x36, 0x3e, 0x18, 0x20, 0x28, 0x30, 0x38, 0x10, 0xc6, 0xce, 0xd6, 0xde, 0xe6, 0xee, 0xf6, 0xfe, 0xe0, 0xf0, 0xe8, 0xf8, 0xcb].includes(op)) return 2;
  return 1;
};
const CON_DIR = new Set([0x01, 0x11, 0x21, 0xc2, 0xc3, 0xca, 0xd2, 0xda, 0xc4, 0xcc, 0xcd, 0xd4, 0xdc, 0xea, 0xfa]);
const igualA = (d, o, patron) => patron.every((b, k) => b == null || d[o + k] === b);

/** Localiza el código que lee los equipos. Devuelve null si no tiene la forma esperada. */
export function localizarCodigo2(d, L) {
  const B = L.B, tablaPtr = L.tabla - B + 0x4000;
  const refs = [];
  for (let o = B; o < B + BANCO - 3; o++) if (d[o] === 0x21 && u16(d, o + 1) === tablaPtr) refs.push(o);
  if (refs.length !== 2) return null;
  const dir = o => o - B + 0x4000, off = p => B + p - 0x4000;
  // ReadTrainerParty: empieza con las comprobaciones de Torre Batalla y combate por cable
  const ENTRADA_RTP = [0xfa, null, null, 0xcb, 0x47, 0xc0, 0xfa, null, null, 0xa7, 0xc0];
  // GetTrainerName: ld a,[..]; bit 0,a; ld hl,..; jp nz,..
  const ENTRADA_GTN = [0xfa, null, null, 0xcb, 0x47, 0x21, null, null, 0xc2];
  // v1.49: Oro y Plata no tienen Torre Batalla: solo la comprobación del cable; GetTrainerName empieza mirando la clase CAL
  const ENTRADA_RTP_OP = [0xfa, null, null, 0xa7, 0xc0, 0x21, null, null, 0xaf, 0x22, 0x3d, 0x77];
  const ENTRADA_GTN_OP = [0x79, 0xfe, null, 0x20, null, 0x3e, null, 0xcd];
  let nEntrada = ENTRADA_RTP.length;
  const OP = esOroPlata(d); // imprescindible: el patrón de Oro y Plata también encaja a mitad del código de Cristal
  let rtp = -1, gtn = -1, refRtp = -1, refGtn = -1;
  for (const r of refs) {
    for (let o = r; o > r - 0x60; o--) {
      if (!OP && igualA(d, o, ENTRADA_RTP) && rtp < 0) { rtp = o; refRtp = r; break; }
      if (OP && igualA(d, o, ENTRADA_RTP_OP) && rtp < 0) { rtp = o; refRtp = r; nEntrada = 5; break; }
      if (OP && igualA(d, o, ENTRADA_GTN_OP) && gtn < 0) { gtn = o; refGtn = r; break; }
      if (!OP && igualA(d, o, ENTRADA_GTN) && gtn < 0) { gtn = o; refGtn = r; break; }
    }
  }
  if (rtp < 0 || gtn < 0) return null;
  // Tras saltar el nombre: ld hl,TrainerTypes ... ld bc,.done; push bc; jp hl; .done: jp ComputeTrainerReward
  let tt = -1, done = -1;
  for (let o = refRtp; o < refRtp + 0x40; o++) {
    if (d[o] === 0x21 && d[o + 3] === 0x09 && d[o + 4] === 0x09 && d[o + 5] === 0x2a && d[o + 6] === 0x66 && d[o + 7] === 0x6f) tt = off(u16(d, o + 1));
    if (d[o] === 0x01 && d[o + 3] === 0xc5 && d[o + 4] === 0xe9) { done = off(u16(d, o + 1)); break; }
  }
  if (tt < 0 || done < 0 || d[done] !== 0xc3) return null;
  const finRtp = off(u16(d, done + 1)); // ComputeTrainerReward: justo después del bloque
  if (!(finRtp > done && finRtp <= gtn)) return null;
  const finGtn = L.tabla;
  if (!(gtn < finGtn && finGtn - gtn < 0x80)) return null;
  // Las 4 rutinas de TrainerTypes deben estar dentro del bloque
  const tipos = [0, 1, 2, 3].map(k => off(u16(d, tt + 2 * k)));
  if (!tipos.every(x => x > tt && x < finRtp)) return null;
  return { B, rtp, finRtp, gtn, finGtn, tt, done, dir, nEntrada };
}

/** Copia un bloque de código a `destino` (posición en la ROM, otro banco) ajustando las direcciones internas */
function copiarCodigo(d, ini, fin, destino, datos = [], extra = () => null) {
  const B = Math.floor(ini / BANCO) * BANCO, bD = Math.floor(destino / BANCO) * BANCO;
  const dIni = ini - B + 0x4000, dFin = fin - B + 0x4000, delta = (destino - bD) - (ini - B);
  const out = [...d.slice(ini, fin)];
  let o = ini;
  while (o < fin) {
    const dato = datos.find(([a, b]) => o >= a && o < b);
    if (dato) { // tabla de punteros dentro del bloque
      for (let q = dato[0]; q < dato[1]; q += 2) { const v = u16(d, q); if (v >= dIni && v < dFin) { const n = v + delta; out[q - ini] = n & 255; out[q - ini + 1] = n >> 8; } }
      o = dato[1]; continue;
    }
    const op = d[o], n = LARGO(op);
    if (n === 3 && CON_DIR.has(op)) {
      const v = u16(d, o + 1), r = extra(o, v);
      if (r != null) { r.forEach((b, k) => (out[o - ini + k] = b)); }
      else if (v >= dIni && v < dFin) { const nv = v + delta; out[o - ini + 1] = nv & 255; out[o - ini + 2] = nv >> 8; }
    }
    o += n;
  }
  return out;
}

/** Escribe los equipos en un banco vacío con una copia del código que los lee. Devuelve { cambios, noAplicados }. */
function trasladar(d, poner, L, bloques, reservar, banco) {
  const C = localizarCodigo2(d, L);
  if (!C) throw new Error('el código de la ROM que lee los entrenadores no tiene la forma esperada');
  const tamRtp = C.finRtp - C.rtp, tamGtn = C.finGtn - C.gtn, nTabla = L.n * 2;
  const datos = bloques.flat();
  const total = tamRtp + tamGtn + nTabla + datos.reduce((s, b) => s + b.length, 0);
  const ini = reservar(banco, total);
  const nRtp = ini, nGtn = ini + tamRtp, nTab = nGtn + tamGtn, nDat = nTab + nTabla;
  const dir = o => (o % BANCO) + 0x4000;
  const tablaVieja = C.dir(L.tabla);
  // Copia de ReadTrainerParty: la tabla de clases apunta a la nueva y «jp ComputeTrainerReward» pasa a «ret»
  const rtp = copiarCodigo(d, C.rtp, C.finRtp, nRtp, [[C.tt, C.tt + 8]], (o, v) => {
    if (o === C.done) return [0xc9, 0x00, 0x00];
    if (d[o] === 0x21 && v === tablaVieja) return [0x21, dir(nTab) & 255, dir(nTab) >> 8];
    return null;
  });
  const gtn = copiarCodigo(d, C.gtn, C.finGtn, nGtn, [], (o, v) => (d[o] === 0x21 && v === tablaVieja ? [0x21, dir(nTab) & 255, dir(nTab) >> 8] : null));
  // Tabla y equipos
  const tabla = [], cuerpo = [];
  let p = nDat;
  for (const c of bloques) { tabla.push(dir(p) & 255, dir(p) >> 8); for (const b of c) { cuerpo.push(...b); p += b.length; } }
  poner(ini, [...rtp, ...gtn, ...tabla, ...cuerpo]);
  // Entradas en el banco original
  const cr = C.dir(C.finRtp);
  poner(C.rtp, [...d.slice(C.rtp, C.rtp + C.nEntrada), 0x3e, banco, 0x21, dir(nRtp) & 255, dir(nRtp) >> 8, 0xcf, 0xc3, cr & 255, cr >> 8]);
  poner(C.gtn, [0x3e, banco, 0x21, dir(nGtn) & 255, dir(nGtn) >> 8, 0xcf, 0xc9]);
  // La tabla vieja ya no la usa nadie: se borra para que no se confunda con la nueva al volver a leer la ROM
  poner(L.tabla, Array(nTabla).fill(0));
  return total;
}

/** Banco totalmente vacío (todo 0x00 o todo 0xFF) para el traslado; el último que haya */
export function bancoVacio(d) {
  for (let b = d.length / BANCO - 1; b > 1; b--) {
    const s = d.subarray(b * BANCO, (b + 1) * BANCO), v = s[0];
    if ((v === 0 || v === 0xff) && s.every(x => x === v)) return b;
  }
  return -1;
}
/** Espacio para equipos si se trasladan (o null si no se puede) */
export function espacioTraslado(d, L) {
  const C = localizarCodigo2(d, L), b = bancoVacio(d);
  if (!C || b < 0) return null;
  return BANCO - 16 - (C.finRtp - C.rtp) - (C.finGtn - C.gtn) - L.n * 2;
}

/** Nombres de las clases: lista de textos con varias repeticiones seguidas al principio («LÍDER», «LEADER»…) */
function nombresClases(d, n, texto) {
  const valido = s => /^[A-ZÁÉÍÓÚÑÜa-zé0-9 .\-&]{2,13}$/.test(s);
  for (let o = 0; o < d.length - 200; o++) {
    if (d[o] < 0x80) continue;
    const lista = [];
    let q = o;
    while (lista.length < n) {
      let f = q; while (f < q + 14 && d[f] !== 0x50) f++;
      if (d[f] !== 0x50) break;
      const s = texto(d, q, f - q);
      if (!valido(s)) break;
      lista.push(s); q = f + 1;
    }
    // Al principio de la lista van los líderes de gimnasio: al menos 5 nombres de clase iguales seguidos
    if (lista.length === n && lista.slice(0, 5).every(s => s === lista[0])) return lista;
  }
  return [];
}

/**
 * Lee los entrenadores. `texto(d, o, max)`; `especie(n)`, `movimiento(n)`, `objeto(n)` dan ids; `propio(s)`.
 */
export function leerEntrenadores2(d, { texto, especie, movimiento, objeto, propio }) {
  const L = localizarEnt2(d);
  if (!L) return { entrenadores: [], avisos: ['No se encontraron los entrenadores de esta ROM.'] };
  const clases = nombresClases(d, L.n, texto).map(propio);
  const entrenadores = [];
  let indice = 0;
  L.clases.forEach((c, k) => c.ents.forEach((e, j) => {
    indice++;
    // El rival se llama como el jugador le haya puesto: en la ROM su nombre es «?»
    const nombre = propio(texto(d, e.ini, e.nombreFin - e.ini - 1)).replace(/^[^\p{L}\d]*$/u, '');
    entrenadores.push({
      id: `cr-ent-${k + 1}-${j + 1}`, nombre: `${clases[k] ?? `Clase ${k + 1}`} ${nombre}`.trim(), indice, combate: 'individual', n_pokemon: e.equipo.length,
      con_objetos: !!(e.tipo & 2), con_movimientos: !!(e.tipo & 1),
      equipo: e.equipo.map(m => ({ especie: especie(m.esp), nivel: m.nivel, objeto: m.obj ? objeto(m.obj) : null, movimientos: m.movs ? m.movs.filter(Boolean).map(movimiento).filter(Boolean) : null })),
      crudo: { clase: k + 1, n: j + 1, nombre: e.nombreFin - e.ini },
    });
  }));
  // Espacio para los equipos (bytes): el bloque actual más el libre del final del banco
  // Si el código tiene la forma esperada y hay un banco vacío, los equipos se pueden trasladar allí
  const tras = espacioTraslado(d, L);
  return { entrenadores, avisos: [], espacio: Math.max(L.finBanco - L.ini, tras ?? 0), espacioBanco: L.finBanco - L.ini };
}

/** Bytes que ocupa un entrenador de Cristal con su equipo (para avisar antes de que no quepa) */
export function tamEntrenador2(t) {
  const porPokemon = 2 + (t.con_objetos ? 1 : 0) + (t.con_movimientos ? 4 : 0);
  return (t.crudo?.nombre ?? 0) + 1 + (t.equipo?.length ?? 0) * porPokemon + 1;
}

/**
 * Escribe los entrenadores editados. `poner(off, bytes)`; `ixEsp/ixMov/ixObj(id)` dan el índice del juego.
 * `limite` es la última posición que se puede usar del banco (por si otra parte ya ha reservado espacio libre).
 */
export function escribirEntrenadores2(d, poner, base, editado, { ixEsp, ixMov, ixObj, limite, reservar }) {
  const L = localizarEnt2(d);
  if (!L) throw new Error('no se encontraron los entrenadores');
  const cambios = [], noAplicados = [];
  const bEnt = new Map(base.map(t => [t.id, t]));
  const eEnt = new Map(editado.map(t => [t.id, t]));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const t of editado) if (!bEnt.has(t.id)) noAplicados.push(`${t.nombre}: no se pueden añadir entrenadores nuevos.`);
  for (const t of editado) if (bEnt.has(t.id) && t.combate !== 'individual') noAplicados.push(`${t.nombre}: en este juego todos los combates contra entrenadores son individuales.`);

  // Bytes de cada entrenador: los originales si no cambia; si cambia, se codifican de nuevo
  let algun = false;
  const bloques = L.clases.map((c, k) => c.ents.map((e, j) => {
    const id = `cr-ent-${k + 1}-${j + 1}`, b = bEnt.get(id), t = eEnt.get(id);
    const crudo = d.slice(e.ini, e.fin);
    if (!b || !t || (igual(b.equipo, t.equipo) && b.con_objetos === t.con_objetos && b.con_movimientos === t.con_movimientos)) return crudo;
    try {
      if (!t.equipo?.length || t.equipo.length > 6) throw new Error('el equipo debe tener de 1 a 6 Pokémon');
      const tipo = (t.con_objetos ? 2 : 0) | (t.con_movimientos ? 1 : 0);
      const out = [...d.slice(e.ini, e.nombreFin), tipo];
      t.equipo.forEach((m, i) => {
        const nivel = m.nivel, esp = ixEsp(m.especie);
        if (!(Number.isInteger(nivel) && nivel >= 1 && nivel <= 100)) throw new Error(`Pokémon ${i + 1}: el nivel debe estar entre 1 y 100`);
        if (!(esp >= 1 && esp <= 251)) throw new Error(`Pokémon ${i + 1}: «${m.especie}» no existe en este juego`);
        out.push(nivel, esp);
        if (tipo & 2) { const o = m.objeto ? ixObj(m.objeto) : 0; if (o == null || o > 254) throw new Error(`Pokémon ${i + 1}: el objeto «${m.objeto}» no existe en este juego`); out.push(o); }
        if (tipo & 1) {
          const mv = (m.movimientos ?? []).map(x => { const v = ixMov(x); if (!(v >= 1 && v <= 251)) throw new Error(`Pokémon ${i + 1}: el movimiento «${x}» no existe en este juego`); return v; });
          if (!mv.length || mv.length > 4) throw new Error(`Pokémon ${i + 1}: de 1 a 4 movimientos`);
          out.push(...mv, ...Array(4 - mv.length).fill(0));
        }
      });
      out.push(0xff);
      algun = true;
      cambios.push(`${t.nombre}: equipo`);
      return Uint8Array.from(out);
    } catch (err) { noAplicados.push(`${t.nombre}: ${err.message}.`); return crudo; }
  }));
  if (!algun) return { cambios, noAplicados };

  // Reescribe el bloque completo desde el inicio de la primera clase
  const total = bloques.reduce((s, c) => s + c.reduce((x, b) => x + b.length, 0), 0);
  const tope = typeof limite === 'function' ? limite(L.B / BANCO) : null;
  const max = Math.min(L.finBanco, tope ?? L.finBanco) - L.ini;
  if (total > max && reservar) {
    // No cabe en su banco: se trasladan a un banco vacío con una copia del código que los lee
    const banco = bancoVacio(d);
    const tras = espacioTraslado(d, L);
    if (banco >= 0 && tras != null && total <= tras) {
      try { trasladar(d, poner, L, bloques, reservar, banco); cambios.push('Entrenadores: los equipos se han movido a una zona libre de la ROM para que quepan'); return { cambios, noAplicados }; }
      catch (e) { noAplicados.push(`Entrenadores: no se pudieron trasladar los equipos (${e.message}).`); cambios.length = 0; return { cambios, noAplicados }; }
    }
  }
  if (total > max) {
    // No cabe: no se escribe ningún equipo, y se dice cuánto sobra
    const cap = Math.max(max, espacioTraslado(d, L) ?? 0);
    noAplicados.push(`Entrenadores: los equipos nuevos no caben en la ROM (sobran ${total - cap} bytes). Quita Pokémon, objetos o movimientos a algunos entrenadores.`);
    cambios.length = 0;
    return { cambios, noAplicados };
  }
  const nuevo = new Uint8Array(Math.max(total, L.fin - L.ini));
  let o = 0;
  const punteros = [];
  bloques.forEach(c => { punteros.push(L.ini + o - L.B + 0x4000); for (const b of c) { nuevo.set(b, o); o += b.length; } });
  poner(L.ini, nuevo);
  const tabla = [];
  for (const p of punteros) tabla.push(p & 255, p >> 8);
  poner(L.tabla, tabla);
  return { cambios, noAplicados, fin: L.ini + total };
}
