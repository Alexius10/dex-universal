// v2.07: lo que es igual en todas las partidas: cajas vacías, mover, soltar, duplicar… Cada juego pone cómo se lee y se escribe un lugar.
// Un lugar es { tipo: 'equipo', i } o { tipo: 'caja', caja, i }; los Pokémon, siempre descifrados.
/**
 * plano(buf, lugar), tamEquipo(buf), especie(d), esHuevo(d), objeto(d), tamCaja (bytes de un Pokémon guardado en una caja) y
 * cartas: [primera, última], por número de objeto; escribirLugares(buf, equipo | null, [[lugar, Pokémon | null]]) → partida nueva con las sumas al día
 */
export function organizador({ nCajas, porCaja, tamCaja, plano, tamEquipo, especie, esHuevo, objeto, cartas = [137, 148], escribirLugares }) {
  const todas = Array.from({ length: nCajas }, (_, b) => b), sitios = Array.from({ length: porCaja }, (_, i) => i);
  const huecosCaja = (s, caja) => sitios.filter(i => especie(plano(s, { tipo: 'caja', caja, i })) === 0);
  const cajasVacias = s => todas.filter(b => huecosCaja(s, b).length === porCaja);
  const vacio = (s, l) => (l.tipo === 'equipo' ? l.i >= tamEquipo(s) : especie(plano(s, l)) === 0);
  const clonar = s => Array.from({ length: tamEquipo(s) }, (_, i) => plano(s, { tipo: 'equipo', i }));
  const aCaja = d => { const o = objeto(d); if (o >= cartas[0] && o <= cartas[1]) throw new Error('Ese Pokémon lleva una carta. Quítasela en el juego antes de dejarlo en una caja.'); return d.subarray(0, tamCaja); };
  const escribir = (buf, equipo, cajas) => {
    if (equipo && equipo.length > 6) throw new Error('El equipo ya tiene 6 Pokémon.');
    if (equipo && !equipo.some(d => !esHuevo(d))) throw new Error('En el equipo tiene que quedar al menos un Pokémon que no sea un Huevo.');
    return escribirLugares(buf, equipo, cajas);
  };
  /**
   * Lleva un Pokémon a otro lugar; si hay otro, se intercambian. completar(d): de caja a equipo, con nivel y estadísticas.
   * Devuelve { buf, lugar } con el lugar donde ha quedado (el equipo no deja huecos en medio).
   */
  function moverPk(buf, de, a, completar) {
    if (vacio(buf, de)) throw new Error('Ahí no hay ningún Pokémon.');
    if (de.tipo === a.tipo && de.i === a.i && de.caja === a.caja) return { buf, lugar: de };
    const E = clonar(buf), x = plano(buf, de), y = vacio(buf, a) ? null : plano(buf, a), cajas = [];
    let lugar = a;
    if (de.tipo === 'equipo' && a.tipo === 'equipo') { if (y) { E[de.i] = y; E[a.i] = x; } else { E.splice(de.i, 1); E.push(x); lugar = { tipo: 'equipo', i: E.length - 1 }; } }
    else if (de.tipo === 'caja' && a.tipo === 'caja') cajas.push([a, x], [de, y]);
    else if (de.tipo === 'caja') { if (y) { E[a.i] = completar(x); cajas.push([de, aCaja(y)]); } else { E.push(completar(x)); cajas.push([de, null]); lugar = { tipo: 'equipo', i: E.length - 1 }; } }
    else { cajas.push([a, aCaja(x)]); if (y) E[de.i] = completar(y); else E.splice(de.i, 1); }
    return { buf: escribir(buf, de.tipo === 'equipo' || a.tipo === 'equipo' ? E : null, cajas), lugar };
  }
  function soltarPk(buf, l) {
    if (l.tipo === 'caja') return escribir(buf, null, [[l, null]]);
    const E = clonar(buf); E.splice(l.i, 1); return escribir(buf, E, []);
  }
  /** Primer hueco, empezando por la caja que se está viendo */
  function primerHueco(s, caja = 0) {
    for (const k of todas) { const c = (caja + k) % nCajas, h = huecosCaja(s, c)[0]; if (h != null) return { tipo: 'caja', caja: c, i: h }; }
    throw new Error('No queda ningún hueco en las cajas.');
  }
  return {
    huecosCaja, cajasVacias, moverPk, soltarPk, primerHueco,
    /** Deja un Pokémon en el primer hueco a partir de la caja dada */
    dejarPk(buf, d, caja) { const lugar = primerHueco(buf, caja); return { buf: escribir(buf, null, [[lugar, aCaja(d)]]), lugar }; },
    /** Añade un Pokémon, ya completo, al final del equipo */
    anadirAlEquipo(buf, d) { const E = clonar(buf); if (E.length >= 6) throw new Error('El equipo ya tiene 6 Pokémon.'); E.push(d); return { buf: escribirLugares(buf, E, []), lugar: { tipo: 'equipo', i: E.length - 1 } }; },
    /** Escribe cajas enteras: [{ caja, pk: [Pokémon] }]. Solo en cajas vacías */
    escribirCajas(buf, lista) {
      const vacias = new Set(cajasVacias(buf));
      for (const { caja } of lista) if (!vacias.delete(caja)) throw new Error(`La caja ${caja + 1} no está vacía.`);
      return escribir(buf, null, lista.flatMap(({ caja, pk }) => pk.map((d, i) => [{ tipo: 'caja', caja, i }, d])));
    },
    /** Vacía una caja que solo tiene Huevos (para volver a llenarla) */
    vaciarCajaHuevos(buf, caja) {
      for (const i of sitios) { const d = plano(buf, { tipo: 'caja', caja, i }); if (especie(d) && !esHuevo(d)) throw new Error('En esa caja hay Pokémon que no son Huevos.'); }
      return escribir(buf, null, sitios.map(i => [{ tipo: 'caja', caja, i }, null]));
    },
  };
}
