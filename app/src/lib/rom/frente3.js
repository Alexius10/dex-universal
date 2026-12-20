// v1.35: Frente Batalla de Esmeralda (4.ª tanda).
// · Pokémon del Frente (gBattleFrontierMons, 882 de 16 bytes): especie u16, 4 movimientos u16, n.º de objeto (en la tabla
//   gBattleFrontierHeldItems), reparto de EV (bits PS/At/Def/Vel/AtE/DefE), naturaleza, relleno. De aquí salen los equipos
//   de los rivales de todas las instalaciones y los Pokémon de alquiler de la Fábrica Batalla.
// · Equipos de los Ases del Frente (sFrontierBrainsMons, 7 instalaciones × 2 símbolos × 3, de 20 bytes): especie, objeto
//   u16, IV fijo, naturaleza, 6 EV, 4 movimientos.
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
export const INSTALACIONES = ['Torre Batalla', 'Cúpula Batalla', 'Palacio Batalla', 'Dojo Batalla', 'Fábrica Batalla', 'Sierpe Batalla', 'Pirámide Batalla'];
// Orden de las naturalezas en el juego
export const NATURALEZAS3 = ['hardy', 'lonely', 'brave', 'adamant', 'naughty', 'bold', 'docile', 'relaxed', 'impish', 'lax', 'timid', 'hasty', 'serious', 'jolly', 'naive', 'modest', 'mild', 'quiet', 'bashful', 'rash', 'calm', 'gentle', 'sassy', 'careful', 'quirky'];
const N_MONS = 882, T_MON = 16, N_ASES = 42, T_AS = 20;

const monOk = (d, o, maxEsp, maxMov, maxObj) => {
  const sp = u16(d, o); if (sp < 1 || sp >= maxEsp) return false;
  for (let k = 0; k < 4; k++) if (u16(d, o + 2 + 2 * k) >= maxMov) return false;
  return u16(d, o + 2) > 0 && d[o + 10] < maxObj && d[o + 11] < 64 && d[o + 12] < 25 && d[o + 13] === 0 && u16(d, o + 14) === 0;
};
const asOk = (d, o, maxEsp, maxMov) => {
  const sp = u16(d, o); if (sp < 1 || sp >= maxEsp || u16(d, o + 2) > 400 || d[o + 4] > 31 || d[o + 5] > 24) return false;
  // (los EV de algunos Ases suman más de 510, p. ej. Shuckle)
  for (let k = 0; k < 4; k++) if (u16(d, o + 12 + 2 * k) >= maxMov) return false;
  return u16(d, o + 12) > 0;
};

/** { mons, ases, objetos: offset de la tabla de objetos, nObj } o null */
export function localizarFrente3(d, maxEsp = 412, maxMov = 355) {
  const fin = Math.min(d.length, 0x800000);
  // tabla de objetos: NADA, Roca del Rey, Baya Zidra, Baya Aranja… (u16) — se usa para validar los n.º de objeto
  let objetos = -1, nObj = 0;
  for (let i = 0x400000; i < fin - 8 && objetos < 0; i += 2) if (u16(d, i) === 0 && u16(d, i + 2) === 0xbb && u16(d, i + 4) === 0x8e && u16(d, i + 6) === 0x8b) objetos = i;
  if (objetos > 0) { nObj = 1; while (nObj < 80 && u16(d, objetos + 2 * nObj) > 0 && u16(d, objetos + 2 * nObj) < 400) nObj++; }
  if (objetos < 0) return null;
  let mons = -1;
  for (let i = 0x400000; i < fin - N_MONS * T_MON && mons < 0; i += 2) {
    if (!monOk(d, i, maxEsp, maxMov, nObj)) continue;
    let n = 0; while (n < N_MONS && monOk(d, i + n * T_MON, maxEsp, maxMov, nObj)) n++;
    if (n === N_MONS) mons = i; else i += Math.max(0, n * T_MON - 2);
  }
  let ases = -1;
  for (let i = 0x400000; i < fin - N_ASES * T_AS && ases < 0; i += 4) {
    let n = 0; while (n < N_ASES && asOk(d, i + n * T_AS, maxEsp, maxMov)) n++;
    if (n === N_ASES && !asOk(d, i - T_AS, maxEsp, maxMov)) ases = i;
  }
  if (mons < 0) return null;
  return { mons, ases, objetos, nObj };
}

/** especie(i), mov(i), obj(i) → ids */
export function leerFrente3(d, { especie, mov, obj }, maxEsp, maxMov) {
  const L = localizarFrente3(d, maxEsp, maxMov);
  if (!L) return null;
  const out = [];
  const movs = o => [0, 1, 2, 3].map(k => { const v = u16(d, o + 2 * k); return v ? mov(v) ?? null : null; });
  const ob = v => (v ? obj(v) ?? null : null);
  for (let n = 0; n < N_MONS; n++) {
    const o = L.mons + n * T_MON;
    out.push({ id: `bf-${n}`, tipo: 'frente', especie: especie(u16(d, o)), movimientos: movs(o + 2), objeto: ob(u16(d, L.objetos + 2 * d[o + 10])), naturaleza: NATURALEZAS3[d[o + 12]], evs: d[o + 11] });
  }
  if (L.ases > 0) for (let n = 0; n < N_ASES; n++) {
    const o = L.ases + n * T_AS, f = Math.floor(n / 6), s = Math.floor((n % 6) / 3), k = n % 3;
    out.push({ id: `as-${f}-${s}-${k}`, tipo: 'as', lugar: `${INSTALACIONES[f]}, símbolo de ${s ? 'oro' : 'plata'}`, especie: especie(u16(d, o)), objeto: ob(u16(d, o + 2)), naturaleza: NATURALEZAS3[d[o + 5]], movimientos: movs(o + 12) });
  }
  return { lista: out, objetosFrente: [...Array(L.nObj)].map((_, k) => ob(u16(d, L.objetos + 2 * k))).filter(Boolean) };
}

/** Escribe lo que cambia. idx: { esp(id), mov(id), obj(id) } → índice; devuelve { cambios, noAplicados } */
export function escribirFrente3(d, poner, base, editado, idx, maxEsp, maxMov) {
  const cambios = [], no = [];
  const B = new Map((base ?? []).map(x => [x.id, x]));
  const ed = (editado ?? []).filter(x => B.has(x.id) && JSON.stringify(x) !== JSON.stringify(B.get(x.id)));
  if (!ed.length) return { cambios, noAplicados: no };
  const L = localizarFrente3(d, maxEsp, maxMov);
  if (!L) return { cambios, noAplicados: ['Frente Batalla: no se encontraron sus datos en la ROM.'] };
  const objsFrente = [...Array(L.nObj)].map((_, k) => u16(d, L.objetos + 2 * k));
  const w16 = v => [v & 255, v >> 8];
  let nM = 0, nA = 0;
  for (const x of ed) {
    const sp = idx.esp(x.especie), ms = (x.movimientos ?? []).slice(0, 4).map(m => (m ? idx.mov(m) : 0));
    while (ms.length < 4) ms.push(0);
    if (sp == null || ms.some(m => m == null)) { no.push(`Frente Batalla (${x.id}): Pokémon o movimiento desconocido.`); continue; }
    if (!ms[0]) { no.push(`Frente Batalla (${x.id}): necesita al menos un movimiento.`); continue; }
    const nat = Math.max(0, NATURALEZAS3.indexOf(x.naturaleza));
    if (x.tipo === 'as') {
      const [, f, s, k] = x.id.split('-').map(Number), o = L.ases + (f * 6 + s * 3 + k) * T_AS;
      if (L.ases < 0) { no.push('Frente Batalla: no se encontraron los equipos de los Ases.'); continue; }
      const it = x.objeto ? idx.obj(x.objeto) : 0;
      if (it == null) { no.push(`${x.lugar}: objeto desconocido.`); continue; }
      poner(o, w16(sp)); poner(o + 2, w16(it)); poner(o + 5, [nat]); poner(o + 12, ms.flatMap(w16)); nA++;
    } else {
      const n = Number(x.id.slice(3)), o = L.mons + n * T_MON;
      const it = x.objeto ? objsFrente.indexOf(idx.obj(x.objeto)) : 0;
      if (it < 0) { no.push(`Frente Batalla (${x.id}): ese objeto no lo puede llevar un Pokémon del Frente.`); continue; }
      poner(o, w16(sp)); poner(o + 2, ms.flatMap(w16)); poner(o + 10, [it, (x.evs ?? d[o + 11]) & 63, nat]); nM++;
    }
  }
  if (nM) cambios.push(`Frente Batalla: ${nM} Pokémon de rivales y de alquiler`);
  if (nA) cambios.push(`Frente Batalla: ${nA} Pokémon de los Ases`);
  return { cambios, noAplicados: no };
}
