// v1.10: combates fijos de Rojo Fuego / Verde Hoja (3.ª gen). Dos formas en los scripts:
//  · setwildbattle (0xB6 especie u16, nivel u8, objeto u16) seguido de dowildbattle (0xB7) poco después:
//    Snorlax, Electrode, Hypno, Marowak fantasma, aves legendarias, Mewtwo.
//  · eventos de las islas (Lugia, Ho-Oh, Deoxys): setvar 0x8004 especie; setvar 0x8005 nivel; setvar 0x8006 objeto;
//    special 0x1BB; y la especie se repite en otros setvar 0x8004 del mismo script (grito).
// Se localizan por patrón (vale también tras cambiar la especie) y se ordenan por posición en la ROM: el orden es el mismo
// en Rojo Fuego y Verde Hoja.

const u16 = (d, o) => d[o] | (d[o + 1] << 8);

/** Lugar de cada combate por especie original (Kanto, Rojo Fuego/Verde Hoja) */
const LUGARES = {
  snorlax: 'Snorlax dormido (Ruta 12 o Ruta 16)', electrode: 'Electrode de la Central Energía (falsa Poké Ball)',
  hypno: 'Hypno del Bosque Baya (Isla Prima)', marowak: 'Marowak fantasma (Torre Pokémon)',
  articuno: 'Articuno (Islas Espuma)', zapdos: 'Zapdos (Central Energía)', moltres: 'Moltres (Monte Ascuas)',
  mewtwo: 'Mewtwo (Cueva Celeste)', lugia: 'Lugia (Roca Ombligo; necesita el Misti-ticket)',
  'ho-oh': 'Ho-Oh (Roca Ombligo; necesita el Misti-ticket)', deoxys: 'Deoxys (Isla Origen; necesita el Ori-ticket)',
};
// v1.32: Esmeralda
const LUGARES_E = {
  kecleon: 'Kecleon', regirock: 'Regirock (Ruinas Desierto)', regice: 'Regice (Cueva Insular)', registeel: 'Registeel (Tumba Antigua)',
  electrode: 'Electrode de la Guarida Aqua (falsa Poké Ball)', voltorb: 'Voltorb de Malvalanova (falsa Poké Ball)',
  rayquaza: 'Rayquaza (Pilar Celeste)', kyogre: 'Kyogre (Cueva Marina)', groudon: 'Groudon (Cueva Terrena)',
  latios: 'Latios (Isla del Sur; necesita el Ticket Eón)', latias: 'Latias (Isla del Sur; necesita el Ticket Eón)',
  sudowoodo: 'Sudowoodo del Frente Batalla', mew: 'Mew (Isla Suprema; necesita el Mapa Viejo)',
  deoxys: 'Deoxys (Isla Origen; necesita el Ori-ticket)', 'ho-oh': 'Ho-Oh (Roca Ombligo; necesita el Misti-ticket)',
  lugia: 'Lugia (Roca Ombligo; necesita el Misti-ticket)',
};
// v1.37: Rubí/Zafiro (pret/pokeruby)
const LUGARES_RS = { ...LUGARES_E,
  electrode: 'Electrode de la guarida del Equipo Magma (falsa Poké Ball)',
  groudon: 'Groudon (Cueva Ancestral)', kyogre: 'Kyogre (Cueva Ancestral)',
  latias: 'Latias (Isla del Sur; necesita el Ticket Eón)', latios: 'Latios (Isla del Sur; necesita el Ticket Eón)' };
const LUGARES_Z = { ...LUGARES_RS, electrode: 'Electrode de la guarida del Equipo Aqua (falsa Poké Ball)' };
const KECLEON_RS = ['Kecleon del puente (Ruta 120)', 'Kecleon invisibles (Rutas 119 y 120; el mismo para todos)'];
// Los dos Kecleon: el del puente de la Ruta 120 (antes del combate con Máximo) y el script común de los Kecleon invisibles
const KECLEON_E = ['Kecleon del puente (Ruta 120)', 'Kecleon invisibles (Rutas 119 y 120; el mismo para todos)'];
export const LEGENDARIOS3 = new Set(['articuno', 'zapdos', 'moltres', 'mewtwo', 'lugia', 'ho-oh', 'deoxys',
  'regirock', 'regice', 'registeel', 'kyogre', 'groudon', 'rayquaza', 'latios', 'latias', 'mew']);
const EVENTO = new Set(['lugia', 'ho-oh', 'deoxys', 'latios', 'latias', 'mew']);

// v1.40 (v1.51: hasta 64 PP, que es lo que deja el editor; con más de 40 se tomaba un movimiento por un combate fijo): registro de 12 bytes de gBattleMoves: efecto, potencia, tipo, precisión, PP, prob. de efecto, objetivo, prioridad, banderas, 3 libres
const pareceMovimiento = (d, o) => d[o] <= 214 && d[o + 2] <= 17 && d[o + 3] <= 100 && d[o + 4] && d[o + 4] <= 64 && d[o + 5] <= 100 && d[o + 6] <= 0x40 && (d[o + 7] <= 5 || d[o + 7] >= 0xf9) && d[o + 10] <= 17 && d[o + 11] === 0; // byte 10: tipo de la categoría con Físico/Especial
/** Busca los combates fijos. maxEsp: número de especies internas válidas. Devuelve [{ off, forma, especie (índice), nivel, extra: [offs] }] */
export function localizarEncuentros3(d, maxEsp = 412) {
  const out = [];
  const fin = Math.min(d.length - 300, 0x800000);
  for (let i = 0x100000; i < fin; i++) {
    if (d[i] === 0xb6) {
      const sp = u16(d, i + 1), lv = d[i + 3], it = u16(d, i + 4);
      if (sp < 1 || sp >= maxEsp || lv < 2 || lv > 100 || it > 400) continue;
      if (!d[i - 1] && !d[i - 2] && !d[i - 3]) continue; // relleno, no un script
      if (d[i + 1] === 0x08 && ((d[i + 8] === 0xb6 && d[i + 9] === 0x08) || (d[i - 8] === 0xb6 && d[i - 7] === 0x08))) continue; // v1.32: tabla de punteros (0x08B6xxxx cada 8 bytes), no un script. v1.75: con el 08, porque el grito de Bellossom (0xB6) cae en ese mismo byte y su combate se perdía
      if (pareceMovimiento(d, i - 12) && pareceMovimiento(d, i) && pareceMovimiento(d, i + 12)) continue; // v1.40: la tabla de movimientos (Fuerza Bruta tiene el efecto 0xB6; con Físico/Especial su byte libre deja de ser 0)
      // detrás, a poca distancia: dowildbattle (0xB7) o un special (0x25 xx 0x01: combate de legendario, Marowak fantasma)
      let j = -1;
      // v1.37: hasta 100 bytes (el Kecleon común de Rubí/Zafiro tiene 7 comprobaciones entre medias)
      for (let k = i + 6; k < i + (d[i + 6] === 0x21 && d[i + 7] === 0x04 && d[i + 8] === 0x80 ? 100 : 48); k++) if (d[k] === 0xb7 || (d[k] === 0x25 && d[k + 2] === 0x01)) { j = k; break; }
      if (j < 0) continue;
      // el grito suele ir justo detrás (playmoncry 0xA1 especie) o antes: se cambia también si nombra a la misma especie
      const extra = [];
      for (let k = i - 40; k < j; k++) if (k !== i && d[k] === 0xa1 && u16(d, k + 1) === sp) extra.push(k + 1);
      out.push({ off: i, forma: 'b6', especie: sp, nivel: lv, extra });
    } else if (d[i] === 0x16 && d[i + 1] === 0x04 && d[i + 2] === 0x80 && d[i + 5] === 0x16 && d[i + 6] === 0x05 && d[i + 7] === 0x80
      && d[i + 10] === 0x16 && d[i + 11] === 0x06 && d[i + 12] === 0x80 && d[i + 15] === 0x25 && ((d[i + 16] === 0xbb && d[i + 17] === 0x01) || (d[i + 16] === 0xe2 && d[i + 17] === 0x01))) {
      // special 0x1BB en Rojo Fuego / Verde Hoja, 0x1E2 en Esmeralda (crea el Pokémon de evento)
      const sp = u16(d, i + 3), lv = u16(d, i + 8);
      if (sp < 1 || sp >= maxEsp || lv < 2 || lv > 100) continue;
      const extra = [];
      for (let k = i + 18; k < i + 0x100; k++) if (d[k] === 0x16 && d[k + 1] === 0x04 && d[k + 2] === 0x80 && u16(d, k + 3) === sp && d[k + 5] === 0x05 && d[k + 9] === 0x08 && d[k + 10] === 0x02) extra.push(k + 3); // v1.75: solo los que saltan al aviso común («goto … end»): con Caterpie (10), o con Latios y Latias iguales, se tomaban por suyos datos de otro guion
      out.push({ off: i, forma: 'var', especie: sp, nivel: lv, extra });
    }
  }
  return out;
}

/** ids por orden de posición; especie(idx) → id de especie (null si no se conoce) */
export function leerEncuentros3(d, especie, maxEsp) {
  return localizarEncuentros3(d, maxEsp).map((x, n) => ({ id: `g3-fijo-${n}`, especie: especie(x.especie), nivel: x.nivel })).filter(x => x.especie);
}

/**
 * Pone el lugar y el tipo a partir del juego original (base), por el mismo id. base: lista leída de la ROM original.
 * Si un id no está en base (no debería), se queda sin lugar.
 */
// Orden en la ROM (igual en Rojo Fuego y Verde Hoja, comprobado): así el lugar sale bien también en un hack hecho sobre
// una ROM ya cambiada
const ORDEN_FRLG = ['mewtwo', 'articuno', 'marowak', 'zapdos', 'electrode', 'electrode', 'moltres', 'hypno', 'ho-oh', 'lugia', 'deoxys', 'snorlax', 'snorlax'];
// v1.32: Esmeralda (español, comprobado en la ROM)
// v1.37: Rubí (Zafiro: Kyogre y Latios en esos huecos), comprobado en las ROM españolas
const ORDEN_RS = { 'rs-r': ['kecleon', 'regirock', 'groudon', 'voltorb', 'voltorb', 'voltorb', 'regice', 'registeel', 'rayquaza', 'latias', 'electrode', 'electrode', 'kecleon'],
  'rs-z': ['kecleon', 'regirock', 'kyogre', 'voltorb', 'voltorb', 'voltorb', 'regice', 'registeel', 'rayquaza', 'latios', 'electrode', 'electrode', 'kecleon'] };
const ORDEN_E = ['kecleon', 'regirock', 'electrode', 'electrode', 'voltorb', 'voltorb', 'voltorb', 'regice', 'registeel', 'rayquaza', 'kyogre', 'groudon', 'latios', 'latias', 'sudowoodo', 'mew', 'deoxys', 'ho-oh', 'lugia', 'kecleon'];
export function etiquetar(lista, base = null, juego = 'frlg') {
  const rs = juego.startsWith('rs'), ORDEN = juego === 'e' ? ORDEN_E : rs ? ORDEN_RS[juego] ?? [] : ORDEN_FRLG, LUG = juego === 'e' ? LUGARES_E : juego === 'rs-z' ? LUGARES_Z : rs ? LUGARES_RS : LUGARES;
  const porOrden = lista.length === ORDEN.length && lista.every((x, n) => x.id === `g3-fijo-${n}`);
  const orig = new Map((base ?? lista).map((x, n) => [x.id, porOrden ? ORDEN[n] : x.especie]));
  const veces = new Map();
  return lista.map(x => {
    const o0 = orig.get(x.id) ?? x.especie, o = /^deoxys/.test(o0) ? 'deoxys' : o0; // Deoxys: el id lleva la forma
    const k = (veces.get(o) ?? 0) + 1; veces.set(o, k);
    const lugar = (juego === 'e' || rs) && o === 'kecleon' ? (rs ? KECLEON_RS : KECLEON_E)[k - 1] ?? LUG[o]
      : LUG[o] ? (['snorlax', 'electrode', 'voltorb'].includes(o) ? `${LUG[o]} n.º ${k}` : LUG[o]) : 'combate fijo';
    return { ...x, tipo: EVENTO.has(o) ? 'evento' : 'fijo', lugar, ...(LEGENDARIOS3.has(o) ? { legendario: true } : {}) };
  });
}

/** Escribe especie y nivel de los combates fijos cambiados. idx(id) → índice interno. Devuelve textos de cambios */
export function escribirEncuentros3(d, base, editado, idx, poner = (o, b) => d.set(b, o)) {
  const lista = localizarEncuentros3(d);
  const bmap = new Map((base ?? []).map(x => [x.id, x]));
  const cambios = [], no = [];
  for (const x of editado ?? []) {
    if (!/^g3-fijo-/.test(x.id)) continue;
    const o = bmap.get(x.id), n = Number(x.id.slice(8)), c = lista[n];
    if (!o || (o.especie === x.especie && o.nivel === x.nivel)) continue;
    if (!c) { no.push(`${x.lugar ?? x.id}: no se encontró en la ROM.`); continue; }
    const sp = idx(x.especie);
    if (sp == null) { no.push(`${x.lugar ?? x.id}: Pokémon desconocido.`); continue; }
    if (!(x.nivel >= 2 && x.nivel <= 100)) { no.push(`${x.lugar ?? x.id}: nivel fuera de rango (2-100).`); continue; }
    if (c.forma === 'b6') poner(c.off + 1, [sp & 255, sp >> 8, x.nivel]);
    else { poner(c.off + 3, [sp & 255, sp >> 8]); poner(c.off + 8, [x.nivel, 0]); }
    for (const k of c.extra) poner(k, [sp & 255, sp >> 8]);
    cambios.push(`${x.lugar ?? x.id}: ${o.especie} nv. ${o.nivel} → ${x.especie} nv. ${x.nivel}`);
  }
  return { cambios, noAplicados: no };
}

// ---------- v1.11: premios del Casino de Azulona (Rojo Fuego / Verde Hoja)
// Cada premio: setvar 0x4001 especie; setvar 0x4002 fichas; goto común (16 bytes, 5 seguidos con el mismo goto).
// En el común, un «switch» compara 0x8000 con cada especie (21 00 80 especie 06 01 ptr) y salta a givemon 0x4001, nivel.
// El menú es un multichoice con un texto por premio: NOMBRE {fc 13 xx}{fc 06 00 00} PRECIO FICHAS.
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const PTR = 0x08000000;

export function localizarCasino3(d, nombreDe = null) {
  for (let i = 0x100000; i < Math.min(d.length - 100, 0x800000); i++) {
    if (d[i] !== 0x16 || d[i + 1] !== 0x01 || d[i + 2] !== 0x40 || d[i + 5] !== 0x16 || d[i + 6] !== 0x02 || d[i + 7] !== 0x40 || d[i + 10] !== 0x05 || d[i + 15] !== 0x02) continue;
    const dest = u32(d, i + 11);
    const premios = [];
    for (let k = 0; k < 8; k++) {
      const q = i + k * 16;
      if (!(d[q] === 0x16 && d[q + 1] === 0x01 && d[q + 2] === 0x40 && d[q + 5] === 0x16 && d[q + 6] === 0x02 && d[q + 10] === 0x05 && u32(d, q + 11) === dest)) break;
      premios.push({ off: q, especie: u16(d, q + 3), fichas: u16(d, q + 8) });
    }
    if (premios.length < 3) continue;
    // switch del común
    const c = dest - PTR, casos = [];
    for (let q = c; q < c + 200; q++) {
      if (d[q] === 0x21 && d[q + 1] === 0x00 && d[q + 2] === 0x80 && d[q + 5] === 0x06 && d[q + 6] === 0x01) {
        const g = u32(d, q + 7) - PTR;
        if (g > 0 && g < d.length && d[g] === 0x79 && d[g + 1] === 0x01 && d[g + 2] === 0x40) casos.push({ off: q + 3, especie: u16(d, q + 3), nivelOff: g + 3 });
      }
    }
    if (!casos.length) continue;
    // menú: tabla de punteros (8 bytes por opción) a textos que empiezan por el nombre de cada premio
    let menu = null;
    if (nombreDe) {
      const primero = nombreDe(premios[0].especie);
      for (let t = 0x300000; t < Math.min(d.length - 64, 0x800000) && !menu; t += 4) {
        if (d[t + 3] !== 0x08) continue;
        const ok = premios.every((p, k) => { const s = u32(d, t + k * 8) - PTR; if (s < 0 || s >= d.length || u32(d, t + k * 8 + 4) !== 0) return false; const n = nombreDe(p.especie); return n && n.every((b, j) => d[s + j] === b) && d[s + n.length] === 0xfc; });
        if (ok && primero) menu = premios.map((p, k) => ({ ptr: t + k * 8, texto: u32(d, t + k * 8) - PTR }));
      }
    }
    return { premios, casos, menu };
  }
  return null;
}

export function leerCasino3(d, especie, nombreDe) {
  const c = localizarCasino3(d, nombreDe);
  if (!c) return [];
  return c.premios.map((p, k) => {
    const caso = c.casos.find(x => x.especie === p.especie);
    return { id: `g3-casino-${k}`, tipo: 'casino', especie: especie(p.especie), nivel: caso ? d[caso.nivelOff] : null, lugar: `premio del Casino de Azulona n.º ${k + 1} (${p.fichas} fichas)` };
  }).filter(x => x.especie && x.nivel);
}

/** nombreBytes(idx) → nombre codificado en mayúsculas (para el menú); reservar(n) → offset libre */
export function escribirCasino3(d, poner, base, editado, { idx, nombreDe, nombreNuevo, reservar }) {
  const cambios = [], no = [];
  const bmap = new Map((base ?? []).map(x => [x.id, x]));
  const ed = (editado ?? []).filter(x => /^g3-casino-/.test(x.id));
  if (!ed.some(x => { const o = bmap.get(x.id); return o && (o.especie !== x.especie || o.nivel !== x.nivel); })) return { cambios, noAplicados: no };
  const c = localizarCasino3(d, nombreDe);
  if (!c) return { cambios, noAplicados: ['Casino de Azulona: no se encontraron los premios en la ROM.'] };
  const especies = ed.map(x => x.especie);
  if (new Set(especies).size !== especies.length) return { cambios, noAplicados: ['Casino de Azulona: dos premios no pueden ser el mismo Pokémon (el juego daría a los dos el nivel del primero).'] };
  // casos del switch que usa cada premio (por su especie actual en la ROM)
  const usados = c.premios.map(p => c.casos.find(x => x.especie === p.especie));
  // Casos del «switch» que no usa ningún premio (p. ej. Pinsir en Rojo Fuego, que es de Verde Hoja): si un premio pasa a
  // ser ese Pokémon, el juego encontraría antes ese caso y daría su nivel; se anulan (especie 0 no coincide nunca)
  const nuevas = new Set(ed.map(x => idx(x.especie)));
  for (const cs of c.casos) if (!usados.includes(cs) && nuevas.has(cs.especie)) poner(cs.off, [0, 0]);
  for (const x of ed) {
    const o = bmap.get(x.id), k = Number(x.id.slice(10)), p = c.premios[k], caso = usados[k];
    if (!o || !p || (o.especie === x.especie && o.nivel === x.nivel)) continue;
    try {
      const sp = idx(x.especie);
      if (sp == null) throw new Error('Pokémon desconocido');
      if (!caso) throw new Error('no se encontró su nivel en la ROM');
      if (!(x.nivel >= 2 && x.nivel <= 100)) throw new Error('nivel fuera de rango (2-100)');
      poner(p.off + 3, [sp & 255, sp >> 8]);
      poner(caso.off, [sp & 255, sp >> 8]);
      poner(caso.nivelOff, [x.nivel]);
      // texto del menú: nombre nuevo + el resto del texto original (precio y «FICHAS»)
      if (c.menu?.[k] && o.especie !== x.especie) {
        const s = c.menu[k].texto, viejo = nombreDe(p.especie);
        let fin = s; while (d[fin] !== 0xff && fin < s + 64) fin++;
        const bytes = [...nombreNuevo(x.especie), ...d.subarray(s + viejo.length, fin + 1)];
        const q = reservar(bytes.length); poner(q, bytes);
        const a = q + PTR; poner(c.menu[k].ptr, [a & 255, (a >> 8) & 255, (a >> 16) & 255, a >>> 24]);
      } else if (!c.menu && o.especie !== x.especie) no.push(`${x.lugar}: el menú del Casino sigue mostrando el nombre original.`);
      cambios.push(`${x.lugar}: ${o.especie} nv. ${o.nivel} → ${x.especie} nv. ${x.nivel}`);
    } catch (e) { no.push(`${x.lugar}: ${e.message}.`); }
  }
  return { cambios, noAplicados: no };
}

// ---------- v1.11: intercambios con personajes (Rojo Fuego / Verde Hoja). Tabla sIngameTrades, 60 bytes por intercambio:
// mote 0-10, especie u16 @12, IV @14-19, habilidad @20, id del entrenador u32 @24, condiciones @28, personalidad u32 @36,
// objeto u16 @40, carta @42, nombre del entrenador @43 (8), sexo @51, brillo @52, especie que piden u16 @56.
// Los textos de los personajes toman los nombres de esta tabla, así que se actualizan solos.
const TAM_INT = 60;
// v1.32: en Esmeralda el nombre del entrenador ocupa 11 bytes (43-53) y el sexo va en 54; son 4 intercambios
const FORMA_INT = { frlg: { ot: 8, sexo: 51, min: 6, ini: 0x200000, fin: 0x500000 }, e: { ot: 11, sexo: 54, min: 4, ini: 0x300000, fin: 0x400000 },
  rs: { ot: 11, sexo: 54, min: 3, ini: 0x180000, fin: 0x400000 } }; // v1.37: Rubí/Zafiro, 3 intercambios
const valido = (d, e, maxEsp, f) => {
  const sp = u16(d, e + 12), pide = u16(d, e + 56);
  if (sp < 1 || sp >= maxEsp || pide < 1 || pide >= maxEsp || d[e + 20] > 1 || d[e + f.sexo] > 1) return false;
  let fin = -1; for (let k = 0; k < 11; k++) if (d[e + k] === 0xff) { fin = k; break; }
  if (fin < 1) return false;
  let fo = -1; for (let k = 0; k < f.ot; k++) if (d[e + 43 + k] === 0xff) { fo = k; break; }
  return fo >= 1;
};
export function localizarIntercambios3(d, maxEsp = 412, juego = 'frlg') {
  const f = FORMA_INT[juego] ?? FORMA_INT.frlg;
  for (let i = f.ini; i < Math.min(d.length - TAM_INT * 10, f.fin); i += 4) {
    let n = 0; while (n < 16 && valido(d, i + n * TAM_INT, maxEsp, f)) n++;
    if (n >= f.min) return { ini: i, n, ot: f.ot };
  }
  return null;
}
export function leerIntercambios3(d, especie, texto, juego = 'frlg') {
  const t = localizarIntercambios3(d, 412, juego);
  if (!t) return [];
  const out = [];
  for (let k = 0; k < t.n; k++) {
    const e = t.ini + k * TAM_INT, ot = texto ? texto(d, e + 43, t.ot) : '';
    const x = { id: `g3-int-${k}`, tipo: 'intercambio', especie: especie(u16(d, e + 12)), pide: especie(u16(d, e + 56)), lugar: `intercambio con ${ot || 'un personaje'}` };
    if (x.especie && x.pide) out.push(x);
  }
  return out;
}
/** nombreNuevo(id) → bytes del nombre (para el mote, como si no tuviera) */
export function escribirIntercambios3(d, poner, base, editado, { idx, nombreNuevo, juego = 'frlg' }) {
  const cambios = [], no = [];
  const bmap = new Map((base ?? []).map(x => [x.id, x]));
  const ed = (editado ?? []).filter(x => /^g3-int-/.test(x.id) && bmap.has(x.id) && (bmap.get(x.id).especie !== x.especie || bmap.get(x.id).pide !== x.pide));
  if (!ed.length) return { cambios, noAplicados: no };
  const t = localizarIntercambios3(d, 412, juego);
  if (!t) return { cambios, noAplicados: ['Intercambios: no se encontró la tabla en la ROM.'] };
  for (const x of ed) {
    const o = bmap.get(x.id), k = Number(x.id.slice(7)), e = t.ini + k * TAM_INT;
    try {
      if (k >= t.n) throw new Error('no se encontró en la ROM');
      const sp = idx(x.especie), pide = idx(x.pide);
      if (sp == null || pide == null) throw new Error('Pokémon desconocido');
      if (sp === pide) throw new Error('el Pokémon que piden y el que dan no pueden ser el mismo');
      poner(e + 12, [sp & 255, sp >> 8]); poner(e + 56, [pide & 255, pide >> 8]);
      // mote: el nombre del Pokémon nuevo (el original era un mote del Pokémon de antes)
      if (o.especie !== x.especie) { const n = nombreNuevo(x.especie).slice(0, 10); poner(e, [...n, ...Array(11 - n.length).fill(0xff)]); }
      cambios.push(`${x.lugar}: ${o.pide} por ${o.especie} → ${x.pide} por ${x.especie}`);
    } catch (err) { no.push(`${x.lugar}: ${err.message}.`); }
  }
  return { cambios, noAplicados: no };
}
