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
  mewtwo: 'Mewtwo (Cueva Celeste)', lugia: 'Lugia (Ombligo Roca; necesita el Ticket Misterio)',
  'ho-oh': 'Ho-Oh (Ombligo Roca; necesita el Ticket Misterio)', deoxys: 'Deoxys (Isla Origen; necesita el Ticket Aurora)',
};
export const LEGENDARIOS3 = new Set(['articuno', 'zapdos', 'moltres', 'mewtwo', 'lugia', 'ho-oh', 'deoxys']);
const EVENTO = new Set(['lugia', 'ho-oh', 'deoxys']);

/** Busca los combates fijos. maxEsp: número de especies internas válidas. Devuelve [{ off, forma, especie (índice), nivel, extra: [offs] }] */
export function localizarEncuentros3(d, maxEsp = 412) {
  const out = [];
  const fin = Math.min(d.length - 300, 0x800000);
  for (let i = 0x100000; i < fin; i++) {
    if (d[i] === 0xb6) {
      const sp = u16(d, i + 1), lv = d[i + 3], it = u16(d, i + 4);
      if (sp < 1 || sp >= maxEsp || lv < 2 || lv > 100 || it > 400) continue;
      if (!d[i - 1] && !d[i - 2] && !d[i - 3]) continue; // relleno, no un script
      // detrás, a poca distancia: dowildbattle (0xB7) o un special (0x25 xx 0x01: combate de legendario, Marowak fantasma)
      let j = -1;
      for (let k = i + 6; k < i + 48; k++) if (d[k] === 0xb7 || (d[k] === 0x25 && d[k + 2] === 0x01)) { j = k; break; }
      if (j < 0) continue;
      // el grito suele ir justo detrás (playmoncry 0xA1 especie) o antes: se cambia también si nombra a la misma especie
      const extra = [];
      for (let k = i - 40; k < j; k++) if (k !== i && d[k] === 0xa1 && u16(d, k + 1) === sp) extra.push(k + 1);
      out.push({ off: i, forma: 'b6', especie: sp, nivel: lv, extra });
    } else if (d[i] === 0x16 && d[i + 1] === 0x04 && d[i + 2] === 0x80 && d[i + 5] === 0x16 && d[i + 6] === 0x05 && d[i + 7] === 0x80
      && d[i + 10] === 0x16 && d[i + 11] === 0x06 && d[i + 12] === 0x80 && d[i + 15] === 0x25 && d[i + 16] === 0xbb && d[i + 17] === 0x01) {
      const sp = u16(d, i + 3), lv = u16(d, i + 8);
      if (sp < 1 || sp >= maxEsp || lv < 2 || lv > 100) continue;
      const extra = [];
      for (let k = i + 18; k < i + 0x100; k++) if (d[k] === 0x16 && d[k + 1] === 0x04 && d[k + 2] === 0x80 && u16(d, k + 3) === sp) extra.push(k + 3);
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
export function etiquetar(lista, base = null) {
  const porOrden = lista.length === ORDEN_FRLG.length && lista.every((x, n) => x.id === `g3-fijo-${n}`);
  const orig = new Map((base ?? lista).map((x, n) => [x.id, porOrden ? ORDEN_FRLG[n] : x.especie]));
  const veces = new Map();
  return lista.map(x => {
    const o0 = orig.get(x.id) ?? x.especie, o = /^deoxys/.test(o0) ? 'deoxys' : o0; // Deoxys: el id lleva la forma
    const k = (veces.get(o) ?? 0) + 1; veces.set(o, k);
    const lugar = LUGARES[o] ? (['snorlax', 'electrode'].includes(o) ? `${LUGARES[o]} n.º ${k}` : LUGARES[o]) : 'combate fijo';
    return { ...x, tipo: EVENTO.has(o) ? 'evento' : 'fijo', lugar, ...(LEGENDARIOS3.has(o) ? { legendario: true } : {}) };
  });
}

/** Escribe especie y nivel de los combates fijos cambiados. idx(id) → índice interno. Devuelve textos de cambios */
export function escribirEncuentros3(d, base, editado, idx) {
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
    if (c.forma === 'b6') { d[c.off + 1] = sp & 255; d[c.off + 2] = sp >> 8; d[c.off + 3] = x.nivel; }
    else { d[c.off + 3] = sp & 255; d[c.off + 4] = sp >> 8; d[c.off + 8] = x.nivel; d[c.off + 9] = 0; }
    for (const k of c.extra) { d[k] = sp & 255; d[k + 1] = sp >> 8; }
    cambios.push(`${x.lugar ?? x.id}: ${o.especie} nv. ${o.nivel} → ${x.especie} nv. ${x.nivel}`);
  }
  return { cambios, noAplicados: no };
}
