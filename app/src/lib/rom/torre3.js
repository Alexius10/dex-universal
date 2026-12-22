// v1.40: Torre Batalla de Rubí y Zafiro.
// · Pokémon de la Torre: dos listas de 300 (gBattleTowerLevel50Mons y gBattleTowerLevel100Mons), de 16 bytes: especie u16,
//   n.º de objeto (en la tabla sBattleTowerHeldItems, la misma lista de 62 objetos que el Frente de Esmeralda),
//   teamFlags, 4 movimientos u16, reparto de EV (bits PS/At/Def/Vel/AtE/DefE), naturaleza, 2 de relleno.
// · Entrenadores: 100 de 24 bytes (clase, nombre de 8, teamFlags, 2 de relleno, saludo de 6 palabras) justo antes de
//   la tabla de objetos. Solo se lee su teamFlags: hace falta para comprobar que cada entrenador puede formar equipo.
// · Cómo forma equipo el juego (FillBattleTowerTrainerParty): elige al azar en una ventana de la lista según el n.º del
//   entrenador (0-19: 0-59; 20-29: 30-89; 30-39: 60-119; 40-49: 90-149; 50-59: 120-179; 60-69: 150-209; 70-79: 180-239;
//   80-99: 200-299) hasta tener 3 con todos los teamFlags del entrenador, sin especie repetida y sin objeto repetido.
//   Si no hay 3 posibles, el juego se queda colgado buscando: por eso `torreViable` lo comprueba.
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
import { NATURALEZAS3, hayTres } from './frente3.js';
const N_MONS = 300, T_MON = 16, N_ENT = 100, T_ENT = 24;

export const VENTANAS = [[20, 0, 60], [30, 30, 60], [40, 60, 60], [50, 90, 60], [60, 120, 60], [70, 150, 60], [80, 180, 60], [100, 200, 100]];
export const ventana = t => { const v = VENTANAS.find(([h]) => t < h); return [v[1], v[1] + v[2]]; };

const monOk = (d, o, maxEsp, maxMov, nObj) => {
  const sp = u16(d, o); if (sp < 1 || sp >= maxEsp || d[o + 2] >= nObj || d[o + 13] > 24 || d[o + 12] > 63 || u16(d, o + 14) !== 0) return false;
  for (let k = 0; k < 4; k++) if (u16(d, o + 4 + 2 * k) >= maxMov) return false;
  return u16(d, o + 4) > 0;
};

/** { mons50, mons100, objetos, nObj, entrenadores } o null */
export function localizarTorre3(d, maxEsp = 412, maxMov = 355) {
  const fin = Math.min(d.length, 0x800000);
  let objetos = -1, nObj = 0;
  for (let i = 0x300000; i < fin - 8 && objetos < 0; i += 2) if (u16(d, i) === 0 && u16(d, i + 2) === 0xbb && u16(d, i + 4) === 0x8e && u16(d, i + 6) === 0x8b) objetos = i;
  if (objetos < 0) return null;
  nObj = 1; while (nObj < 80 && u16(d, objetos + 2 * nObj) > 0 && u16(d, objetos + 2 * nObj) < 400) nObj++;
  // las dos listas van seguidas, poco después de la tabla de objetos
  let mons50 = -1;
  for (let i = objetos + 2 * nObj; i < objetos + 0x400 && mons50 < 0; i += 2) {
    let n = 0; while (n < 2 * N_MONS && monOk(d, i + n * T_MON, maxEsp, maxMov, nObj)) n++;
    if (n === 2 * N_MONS) mons50 = i;
  }
  if (mons50 < 0) return null;
  const entrenadores = objetos - N_ENT * T_ENT;
  const entOk = k => { const o = entrenadores + k * T_ENT; return d[o + 1] !== 0xff && d.subarray(o + 1, o + 9).includes(0xff) && d[o + 10] === 0 && d[o + 11] === 0; };
  const ents = [...Array(N_ENT).keys()].every(entOk) ? entrenadores : -1;
  return { mons50, mons100: mons50 + N_MONS * T_MON, objetos, nObj, entrenadores: ents };
}

/** Lista de los 600 Pokémon + teamFlags de los 100 entrenadores. */
export function leerTorre3(d, { especie, mov, obj }, maxEsp, maxMov) {
  const L = localizarTorre3(d, maxEsp, maxMov);
  if (!L) return null;
  const ob = v => (v ? obj(v) ?? null : null);
  const out = [];
  for (const [nivel, ini] of [[50, L.mons50], [100, L.mons100]]) for (let n = 0; n < N_MONS; n++) {
    const o = ini + n * T_MON;
    out.push({ id: `bt${nivel}-${n}`, tipo: 'torre', especie: especie(u16(d, o)), movimientos: [0, 1, 2, 3].map(k => { const v = u16(d, o + 4 + 2 * k); return v ? mov(v) ?? null : null; }), objeto: ob(u16(d, L.objetos + 2 * d[o + 2])), naturaleza: NATURALEZAS3[d[o + 13]], evs: d[o + 12], equipo: d[o + 3] });
  }
  const flags = L.entrenadores >= 0 ? [...Array(N_ENT).keys()].map(k => d[L.entrenadores + k * T_ENT + 9]) : null;
  return { lista: out, objetosFrente: [...Array(L.nObj)].map((_, k) => ob(u16(d, L.objetos + 2 * k))).filter(Boolean), torreEquipos: flags };
}

/** Entrenadores (n.º 0-99) que no podrían formar equipo con la lista dada, en el nivel 50 o 100: [{ nivel, entrenador }] */
export function torreViable(lista, flags) {
  if (!flags) return [];
  const malos = [];
  for (const nivel of [50, 100]) {
    const L = lista.filter(x => x.tipo === 'torre' && x.id.startsWith(`bt${nivel}-`)).sort((a, b) => Number(a.id.split('-')[1]) - Number(b.id.split('-')[1]));
    const memo = new Map();
    for (let t = 0; t < flags.length; t++) {
      const [a, b] = ventana(t), tf = flags[t], clave = `${a}-${tf}`;
      if (!memo.has(clave)) {
        const c = L.slice(a, b).filter(x => !tf || ((x.equipo ?? 0) & tf) === tf);
        memo.set(clave, hayTres(c));
      }
      if (!memo.get(clave)) malos.push({ nivel, entrenador: t });
    }
  }
  return malos;
}
/** Escribe lo que cambia. Se niega si algún entrenador no podría formar equipo (el juego se colgaría). */
export function escribirTorre3(d, poner, base, editado, idx, maxEsp, maxMov, flags) {
  const cambios = [], no = [];
  const B = new Map((base ?? []).filter(x => x.tipo === 'torre').map(x => [x.id, x]));
  const ed = (editado ?? []).filter(x => B.has(x.id) && JSON.stringify(x) !== JSON.stringify(B.get(x.id)));
  if (!ed.length) return { cambios, noAplicados: no };
  const L = localizarTorre3(d, maxEsp, maxMov);
  if (!L) return { cambios, noAplicados: ['Torre Batalla: no se encontraron sus datos en la ROM.'] };
  const malos = torreViable(editado, flags);
  if (malos.length) return { cambios, noAplicados: [`Torre Batalla: no se escribe, porque ${malos.length} entrenador${malos.length === 1 ? '' : 'es'} no podría${malos.length === 1 ? '' : 'n'} formar equipo (necesitan 3 Pokémon distintos con objetos distintos) y el juego se quedaría colgado. Revisa los Pokémon repetidos.`] };
  const objs = [...Array(L.nObj)].map((_, k) => u16(d, L.objetos + 2 * k));
  const w16 = v => [v & 255, v >> 8];
  let n = 0;
  for (const x of ed) {
    const sp = idx.esp(x.especie), ms = (x.movimientos ?? []).slice(0, 4).map(m => (m ? idx.mov(m) : 0));
    while (ms.length < 4) ms.push(0);
    if (sp == null || ms.some(m => m == null)) { no.push(`Torre Batalla (${x.id}): Pokémon o movimiento desconocido.`); continue; }
    if (!ms[0]) { no.push(`Torre Batalla (${x.id}): necesita al menos un movimiento.`); continue; }
    const it = x.objeto ? objs.indexOf(idx.obj(x.objeto)) : 0;
    if (it < 0) { no.push(`Torre Batalla (${x.id}): ese objeto no lo puede llevar un Pokémon de la Torre.`); continue; }
    const [nv, k] = x.id.slice(2).split('-').map(Number), o = (nv === 100 ? L.mons100 : L.mons50) + k * T_MON;
    poner(o, w16(sp)); poner(o + 2, [it]); poner(o + 4, ms.flatMap(w16)); poner(o + 12, [(x.evs ?? d[o + 12]) & 63, Math.max(0, NATURALEZAS3.indexOf(x.naturaleza))]); n++;
  }
  if (n) cambios.push(`Torre Batalla: ${n} Pokémon`);
  return { cambios, noAplicados: no };
}
