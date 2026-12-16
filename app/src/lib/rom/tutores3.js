// v1.12: tutores de movimientos de Rojo Fuego / Verde Hoja. Tabla de 15 movimientos (u16) seguida de la compatibilidad
// de cada especie (u16 por especie interna, bit k = tutor k). Puñetazo Mega, Danza Espada, … Sustituto. Los tres
// movimientos definitivos de los iniciales (Planta Feroz, Anillo Ígneo, Hidrocañón) van aparte en el código: no se tocan.
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
export const N_TUTORES3 = 15;
const ORIGINAL = [5, 14, 25, 34, 38, 68, 69, 102, 118, 135, 138, 86, 153, 157, 164];
// Literal del código que apunta a la tabla (por si ya no tiene los movimientos originales)
const PUNTERO = { BPRS: 0x120d44, BPGS: 0x120d1c };

/** Devuelve el offset de la tabla de movimientos o -1. conocido: offset guardado en una lectura anterior */
export function localizarTutores3(d, codigo = null, conocido = -1, nMov = 355) {
  const ok = o => o > 0 && o + 32 + 2 * 412 <= d.length && [...Array(N_TUTORES3)].every((_, k) => { const v = u16(d, o + 2 * k); return v > 0 && v < nMov; }) && u16(d, o + 30) === 0;
  if (conocido > 0 && ok(conocido)) return conocido;
  for (let i = 0x100000; i < d.length - 40; i += 2) if (ORIGINAL.every((v, k) => u16(d, i + 2 * k) === v)) return ok(i) ? i : -1;
  const p = PUNTERO[codigo];
  if (p != null) { const o = u32(d, p) - 0x08000000; if (ok(o)) return o; }
  return -1;
}

/** mov(indice) → id; devuelve { tutores: [{ id, nombre, movimiento, bit }], deEspecie(indiceInterno) → [ids] } */
export function leerTutores3(d, o, mov) {
  const tutores = [...Array(N_TUTORES3)].map((_, k) => ({ id: `tutor${String(k + 1).padStart(2, '0')}`, nombre: `Tutor ${k + 1}`, movimiento: mov(u16(d, o + 2 * k)), bit: k }));
  const deEspecie = n => { const v = u16(d, o + 30 + 2 * n); return tutores.filter(t => t.movimiento && v & (1 << t.bit)).map(t => t.movimiento); };
  return { tutores, deEspecie };
}

/** Escribe la lista de tutores y la compatibilidad de las especies que cambian. idxMov(id), idxEsp(id) */
export function escribirTutores3(d, poner, o, base, editado, { idxMov, idxEsp }) {
  const cambios = [], no = [];
  const lista = editado.tutores ?? base.tutores ?? [];
  for (const t of lista) {
    const b = (base.tutores ?? []).find(x => x.id === t.id);
    if (!b || b.movimiento === t.movimiento) continue;
    const v = idxMov(t.movimiento);
    if (v == null) { no.push(`${t.nombre}: el movimiento no existe en este juego.`); continue; }
    poner(o + 2 * b.bit, [v & 255, v >> 8]);
    cambios.push(`${t.nombre}: ${b.movimiento} → ${t.movimiento}`);
  }
  const bEsp = new Map((base.especies ?? []).map(e => [e.id, e]));
  const porMov = new Map(lista.map(t => [t.movimiento, t.bit]));
  const tut = e => [...(e.aprendizaje?.tutor ?? [])].sort().join();
  let n = 0;
  for (const e of editado.especies ?? []) {
    const b = bEsp.get(e.id);
    if (!b || e.forma_de || tut(e) === tut(b)) continue;
    const i = idxEsp(e.id);
    if (i == null) continue;
    let v = 0;
    const fuera = [];
    for (const m of e.aprendizaje?.tutor ?? []) { const k = porMov.get(m); if (k == null) fuera.push(m); else v |= 1 << k; }
    if (fuera.length) no.push(`${e.nombre}: ${fuera.join(', ')} no lo enseña ningún tutor de este juego.`);
    poner(o + 30 + 2 * i, [v & 255, v >> 8]);
    n++;
  }
  if (n) cambios.push(`Tutores: compatibilidad de ${n} Pokémon`);
  return { cambios, noAplicados: no };
}
