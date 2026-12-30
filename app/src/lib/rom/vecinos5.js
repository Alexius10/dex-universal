// v1.95: la gente de Ciudad Negra (Negro) y del Bosque Blanco (Blanco). Archivo a/1/5/4: uno de 48 bytes por cada una de las 30 personas que
// pueden vivir allí (todo u16 salvo lo indicado; comprobado en el código del juego):
//   +0x08, +0x0A, +0x0C  Pokémon que trae al Bosque: hierba, hierba alta y surf (0x21a95c4)
//   +0x10, +0x11, +0x12  su nivel (bytes)   ·   +0x14, +0x15, +0x16  cuánto pesa en el sorteo entre los que viven allí (bytes)
//   +0x18  entrenador con el que combate en la Ciudad (también en +0x1A)   ·   +0x24  guion 7000 + n del objeto que aparece en el suelo del Bosque
//   +0x28, +0x2A  objeto que hace vender en la Ciudad y su precio
// Las dos versiones llevan los mismos datos; en cada una solo existe uno de los dos sitios (al otro se va por el Entralink).
export const RUTA_VECINOS5 = 'a/1/5/4', VECINOS5 = 1000, N_VECINOS5 = 30;
const u16 = (d, o) => d[o] | (d[o + 1] << 8), w16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = (v >> 8) & 255; };
const MET = [['hierba', 'Hierba'], ['hierba_oscura', 'Hierba alta'], ['surf', 'Surf']];

/** Los 30 registros, o null si no tienen la forma esperada */
export function vecinos5(fs) {
  const l = (fs ?? []).slice(0, N_VECINOS5);
  if (l.length < N_VECINOS5 || !l.every(d => d.length === 48 && [0, 1, 2].every(k => { const e = u16(d, 8 + 2 * k); return e >= 1 && e <= 649 && d[0x10 + k] >= 1 && d[0x10 + k] <= 100; }) && u16(d, 0x24) >= 7000 && u16(d, 0x24) < 7400 && u16(d, 0x28) >= 1 && u16(d, 0x28) <= 638)) return null;
  return l.map((d, n) => ({ n, entrenador: u16(d, 0x18), suelo: u16(d, 0x24) - 7000, venta: u16(d, 0x28), precio: u16(d, 0x2a), mons: [0, 1, 2].map(k => ({ esp: u16(d, 8 + 2 * k), nivel: d[0x10 + k], peso: d[0x14 + k] })) }));
}
/** Bosque Blanco como una zona más. nombre(entrenador) → cómo se llama la persona */
export function zonaBosque5(v, nombre) {
  return { indice: VECINOS5, nombre: 'Bosque Blanco', temporadas: 1, metodos: MET.map(([clave, met], k) => {
    const total = v.reduce((s, x) => s + x.mons[k].peso, 0);
    return { clave, nombre: met, temporada: null, tasa: null, nivel_unico: true, condicion: 'vecinos', ranuras: v.map(x => ({ esp: x.mons[k].esp, forma: 0, min: x.mons[k].nivel, max: x.mons[k].nivel, prob: Math.round(1000 * x.mons[k].peso / total) / 10, quien: nombre(x.entrenador) })) };
  }) };
}
export function escribirBosque5(fs, metodos) {
  if (!vecinos5(fs)) throw new Error('no se encuentran los datos en la ROM');
  MET.forEach(([clave], k) => { const m = metodos.find(x => x.clave === clave); if (!m || m.ranuras.length !== N_VECINOS5) throw new Error('no coincide con la ROM'); m.ranuras.forEach((r, n) => { if (!r.esp) throw new Error('no puede quedar ninguna ranura vacía'); fs[n] = fs[n].slice(); w16(fs[n], 8 + 2 * k, r.esp); fs[n][0x10 + k] = r.min; }); });
}
export function escribirVenta5(fs, n, objeto, precio) { if (!vecinos5(fs) || !(n >= 0 && n < N_VECINOS5)) throw new Error('no se encuentra en la ROM'); if (!(precio >= 1 && precio <= 65535)) throw new Error('el precio va de 1 a 65 535'); fs[n] = fs[n].slice(); w16(fs[n], 0x28, objeto); w16(fs[n], 0x2a, precio); }
