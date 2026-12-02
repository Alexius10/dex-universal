// Equipos de los entrenadores (3.ª, 4.ª y 5.ª generación).
// Cada miembro: nivel, especie (y forma), "dificultad" (determina los IV), y según las banderas del entrenador,
// objeto y 4 movimientos. bit 0 = movimientos propios, bit 1 = objetos.
// Formatos:
//   5.ª: iv u8, extra u8 (género/habilidad), nivel u8, relleno u8, especie u16, forma u16, [objeto u16], [4 × mov u16]
//   4.ª: iv u8, extra u8, nivel u16, especie u16 (forma en los bits 10-15), [objeto u16], [4 × mov u16], cápsula u16 (Pt/HGSS)
//   3.ª: iv u16, nivel u16, especie u16, [objeto u16 | relleno si no hay objeto ni movimientos], [4 × mov u16], relleno si solo movimientos

const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const w16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = (v >> 8) & 255; };

export function tamMiembro(gen, banderas, capsula = true) {
  const mov = banderas & 1, obj = banderas & 2;
  if (gen === 3) return mov ? 16 : 8;
  return (gen === 5 ? 8 : 6) + (obj ? 2 : 0) + (mov ? 8 : 0) + (gen === 4 && capsula ? 2 : 0);
}

/** Bytes del equipo -> lista de miembros con índices internos. */
export function leerEquipo(d, n, banderas, gen, capsula = true) {
  const t = tamMiembro(gen, banderas, capsula), mov = banderas & 1, obj = banderas & 2;
  const out = [];
  for (let k = 0; k < n && (k + 1) * t <= d.length; k++) {
    const o = k * t;
    const m = {};
    let q;
    if (gen === 5) { m.iv = d[o]; m.extra = d[o + 1]; m.nivel = d[o + 2]; m.relleno = d[o + 3]; m.esp = u16(d, o + 4); m.forma = u16(d, o + 6); q = o + 8; }
    else if (gen === 4) { m.iv = d[o]; m.extra = d[o + 1]; m.nivel = u16(d, o + 2); const e = u16(d, o + 4); m.esp = e & 0x3ff; m.forma = e >> 10; q = o + 6; }
    else { m.iv = u16(d, o); m.nivel = u16(d, o + 2); m.esp = u16(d, o + 4); m.forma = 0; q = o + 6; }
    m.obj = 0;
    if (obj) { m.obj = u16(d, q); q += 2; } else if (gen === 3 && !mov) q += 2;
    if (mov) { m.movs = [0, 1, 2, 3].map(j => u16(d, q + j * 2)); q += 8; }
    if (gen === 4 && capsula) m.capsula = u16(d, q);
    out.push(m);
  }
  return out;
}

/** Lista de miembros -> bytes del equipo. */
export function escribirEquipo(miembros, banderas, gen, capsula = true) {
  const t = tamMiembro(gen, banderas, capsula), mov = banderas & 1, obj = banderas & 2;
  const d = new Uint8Array(miembros.length * t);
  miembros.forEach((m, k) => {
    const o = k * t;
    let q;
    if (gen === 5) { d[o] = m.iv ?? 0; d[o + 1] = m.extra ?? 0; d[o + 2] = m.nivel; d[o + 3] = m.relleno ?? 0; w16(d, o + 4, m.esp); w16(d, o + 6, m.forma ?? 0); q = o + 8; }
    else if (gen === 4) { d[o] = m.iv ?? 0; d[o + 1] = m.extra ?? 0; w16(d, o + 2, m.nivel); w16(d, o + 4, m.esp | ((m.forma ?? 0) << 10)); q = o + 6; }
    else { w16(d, o, m.iv ?? 0); w16(d, o + 2, m.nivel); w16(d, o + 4, m.esp); q = o + 6; }
    if (obj) { w16(d, q, m.obj ?? 0); q += 2; } else if (gen === 3 && !mov) q += 2;
    if (mov) { for (let j = 0; j < 4; j++) w16(d, q + j * 2, m.movs?.[j] ?? 0); q += 8; }
    if (gen === 4 && capsula) w16(d, q, m.capsula ?? 0);
  });
  return d;
}
