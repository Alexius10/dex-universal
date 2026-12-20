// v1.12: tutores de movimientos de Rojo Fuego / Verde Hoja. Tabla de 15 movimientos (u16) seguida de la compatibilidad
// de cada especie (u16 por especie interna, bit k = tutor k). Puñetazo Mega, Danza Espada, … Sustituto. Los tres
// movimientos definitivos de los iniciales (Planta Feroz, Anillo Ígneo, Hidrocañón) van aparte en el código: no se tocan.
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
// v1.32: Esmeralda: 30 tutores (los 15 de Rojo Fuego + 15 de Johto) y compatibilidad u32 por especie.
export const N_TUTORES3 = 15;
const FORMA = {
  frlg: { n: 15, ancho: 2, original: [5, 14, 25, 34, 38, 68, 69, 102, 118, 135, 138, 86, 153, 157, 164] },
  e: { n: 30, ancho: 4, original: [5, 14, 25, 34, 38, 68, 69, 102, 118, 135, 138, 86, 153, 157, 164, 223, 205, 244, 173, 196, 203, 189, 8, 207, 214, 129, 111, 9, 7, 210] },
};
const juegoDe = codigo => (/^BPE/.test(codigo ?? '') ? 'e' : 'frlg');
// Literal del código que apunta a la tabla (por si ya no tiene los movimientos originales)
const PUNTERO = { BPRS: 0x120d44, BPGS: 0x120d1c, BPES: 0x13ab38 };
const leerC = (d, o, ancho) => (ancho === 4 ? u32(d, o) : u16(d, o));

/** Devuelve el offset de la tabla de movimientos o -1. conocido: offset guardado en una lectura anterior */
export function localizarTutores3(d, codigo = null, conocido = -1, nMov = 355) {
  const f = FORMA[juegoDe(codigo)], fin = 2 * f.n;
  const ok = o => o > 0 && o + fin + f.ancho * 412 <= d.length && [...Array(f.n)].every((_, k) => { const v = u16(d, o + 2 * k); return v > 0 && v < nMov; }) && leerC(d, o + fin, f.ancho) === 0;
  if (conocido > 0 && ok(conocido)) return conocido;
  for (let i = 0x100000; i < d.length - 80; i += 2) if (f.original.every((v, k) => u16(d, i + 2 * k) === v)) return ok(i) ? i : -1;
  const p = PUNTERO[codigo];
  if (p != null) { const o = u32(d, p) - 0x08000000; if (ok(o)) return o; }
  return -1;
}

/** mov(indice) → id; devuelve { tutores: [{ id, nombre, movimiento, bit }], deEspecie(indiceInterno) → [ids] } */
export function leerTutores3(d, o, mov, codigo = null) {
  const f = FORMA[juegoDe(codigo)], fin = 2 * f.n;
  const tutores = [...Array(f.n)].map((_, k) => ({ id: `tutor${String(k + 1).padStart(2, '0')}`, nombre: `Tutor ${k + 1}`, movimiento: mov(u16(d, o + 2 * k)), bit: k }));
  const deEspecie = n => { const v = leerC(d, o + fin + f.ancho * n, f.ancho); return tutores.filter(t => t.movimiento && (v >>> t.bit) & 1).map(t => t.movimiento); };
  return { tutores, deEspecie };
}

/** Escribe la lista de tutores y la compatibilidad de las especies que cambian. idxMov(id), idxEsp(id) */
export function escribirTutores3(d, poner, o, base, editado, { idxMov, idxEsp, codigo = null }) {
  const f = FORMA[juegoDe(codigo)], fin = 2 * f.n;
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
  // v1.32: los bits se comparan, no los nombres: si un tutor cambia de movimiento, un Pokémon con la misma lista de
  // movimientos puede necesitar otros bits (antes se saltaba y se quedaba con el bit del tutor viejo)
  const porMovB = new Map((base.tutores ?? []).map(t => [t.movimiento, t.bit]));
  const bits = (l, m) => { let v = 0; for (const x of l ?? []) { const k = m.get(x); if (k != null) v = (v | (1 << k)) >>> 0; } return v; };
  let n = 0;
  for (const e of editado.especies ?? []) {
    const b = bEsp.get(e.id);
    if (!b || e.forma_de) continue;
    const i = idxEsp(e.id);
    if (i == null) continue;
    const v = bits(e.aprendizaje?.tutor, porMov);
    if (v === bits(b.aprendizaje?.tutor, porMovB)) continue;
    const fuera = (e.aprendizaje?.tutor ?? []).filter(m => !porMov.has(m));
    if (fuera.length) no.push(`${e.nombre}: ${fuera.join(', ')} no lo enseña ningún tutor de este juego.`);
    poner(o + fin + f.ancho * i, f.ancho === 4 ? [v & 255, (v >> 8) & 255, (v >> 16) & 255, v >>> 24] : [v & 255, v >> 8]);
    n++;
  }
  if (n) cambios.push(`Tutores: compatibilidad de ${n} Pokémon`);
  return { cambios, noAplicados: no };
}
