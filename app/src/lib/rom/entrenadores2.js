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
    let ok = true;
    for (let c = 0; c < 6 && ok; c++) {
      let o = off(w[c]);
      const fin = off(w[c + 1]);
      while (o < fin && ok) { const e = leerUno(d, o, fin); if (!e) ok = false; else o = e.fin; }
      ok = ok && o === fin;
    }
    if (!ok) continue;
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
    return { tabla: t, B, n: w.length, clases, ini: clases[0].ini, fin: clases[clases.length - 1].fin, finBanco };
  }
  return null;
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
  return { entrenadores, avisos: [], espacio: L.finBanco - L.ini };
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
export function escribirEntrenadores2(d, poner, base, editado, { ixEsp, ixMov, ixObj, limite }) {
  const L = localizarEnt2(d);
  if (!L) throw new Error('no se encontraron los entrenadores');
  const cambios = [], noAplicados = [];
  const bEnt = new Map(base.map(t => [t.id, t]));
  const eEnt = new Map(editado.map(t => [t.id, t]));
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const t of editado) if (!bEnt.has(t.id)) noAplicados.push(`${t.nombre}: no se pueden añadir entrenadores nuevos.`);
  for (const t of editado) if (bEnt.has(t.id) && t.combate !== 'individual') noAplicados.push(`${t.nombre}: en Cristal todos los combates contra entrenadores son individuales.`);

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
        if (!(esp >= 1 && esp <= 251)) throw new Error(`Pokémon ${i + 1}: «${m.especie}» no existe en Cristal`);
        out.push(nivel, esp);
        if (tipo & 2) { const o = m.objeto ? ixObj(m.objeto) : 0; if (o == null || o > 254) throw new Error(`Pokémon ${i + 1}: el objeto «${m.objeto}» no existe en Cristal`); out.push(o); }
        if (tipo & 1) {
          const mv = (m.movimientos ?? []).map(x => { const v = ixMov(x); if (!(v >= 1 && v <= 251)) throw new Error(`Pokémon ${i + 1}: el movimiento «${x}» no existe en Cristal`); return v; });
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
  if (total > max) {
    // No cabe: no se escribe ningún equipo, y se dice cuánto sobra
    noAplicados.push(`Entrenadores: los equipos nuevos ocupan ${total - max} bytes más de los que caben en la ROM (hay ${max - (L.fin - L.ini)} libres). Quita Pokémon, objetos o movimientos a algunos entrenadores.`);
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
