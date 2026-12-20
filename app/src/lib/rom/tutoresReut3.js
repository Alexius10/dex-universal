// v1.34: tutores reutilizables en Esmeralda. Los 10 tutores que enseñan una sola vez (Contoneo, Desenrollar, Corte Furia,
// Mimético, Metrónomo, Sonámbulo, Sustituto, Puño Dinámico, Doble Filo y Explosión) guardan una bandera al enseñar
// (FLAG_MOVE_TUTOR_TAUGHT_*, 0x1B1-0x1BA) y no vuelven a enseñar si está puesta; antes avisan «solo se puede aprender una vez».
// Se cambian por «nop» (comando 0x00 de los scripts): la comprobación de la bandera al empezar, el aviso y el setflag.
// Cada bloque de enseñar es: setvar 0x8005, n; call abrir_equipo; goto_if_eq VAR_RESULT, 0, …; setflag F; goto …
const u16 = (d, o) => d[o] | (d[o + 1] << 8);
const u32 = (d, o) => (d[o] | (d[o + 1] << 8) | (d[o + 2] << 16) | (d[o + 3] << 24)) >>> 0;
const PTR = 0x08000000;
const esPtr = (d, o) => { const v = u32(d, o); return v >= PTR && v < PTR + d.length; };
const F0 = 0x1b1, F1 = 0x1ba;

/** { sitios: [[offset, n.º de bytes]], bloques, parcheado } o null */
export function localizarTutoresReut3(d) {
  const bloques = [];
  for (let i = 0x1c0000; i < Math.min(d.length, 0x300000) - 30; i++) {
    if (d[i] !== 0x16 || d[i + 1] !== 0x05 || d[i + 2] !== 0x80 || d[i + 4] !== 0 || d[i + 5] !== 0x04 || !esPtr(d, i + 6)) continue;
    const g = i + 10;
    if (!(d[g] === 0x21 && d[g + 1] === 0x0d && d[g + 2] === 0x80 && d[g + 3] === 0 && d[g + 4] === 0 && d[g + 5] === 0x06 && d[g + 6] === 0x01 && esPtr(d, g + 7))) continue;
    const s = g + 11;
    const f = u16(d, s + 1);
    const conFlag = d[s] === 0x29 && f >= F0 && f <= F1, sinFlag = d[s] === 0 && d[s + 1] === 0 && d[s + 2] === 0;
    if ((conFlag || sinFlag) && d[s + 3] === 0x05 && esPtr(d, s + 4)) bloques.push({ i, s, flag: conFlag ? f : null });
  }
  if (bloques.length < 10) return null;
  const sitios = [];
  for (const b of bloques) {
    if (b.flag == null) continue;
    sitios.push([b.s, 3]);
    // hacia atrás: goto_if_set F (2B F 06 01 ptr) y call «solo una vez» (04 ptr → msgbox sí/no; return)
    for (let k = b.i - 1; k > b.i - 0x60; k--) {
      if (d[k] === 0x2b && u16(d, k + 1) === b.flag && d[k + 3] === 0x06 && d[k + 4] === 0x01 && esPtr(d, k + 5)) sitios.push([k, 9]);
      if (d[k] === 0x04 && esPtr(d, k + 1)) { const t = u32(d, k + 1) - PTR; if (d[t] === 0x0f && d[t + 1] === 0 && esPtr(d, t + 2) && d[t + 6] === 0x09 && d[t + 7] === 0x05 && d[t + 8] === 0x03) sitios.push([k, 5]); }
    }
  }
  return { sitios, bloques, parcheado: bloques.every(b => b.flag == null) };
}

export const leerTutoresReut3 = d => !!localizarTutoresReut3(d)?.parcheado;

export function escribirTutoresReut3(d, poner) {
  const m = localizarTutoresReut3(d);
  if (!m) throw new Error('no se encontraron los tutores de movimientos');
  if (m.parcheado) return;
  for (const [o, n] of m.sitios) poner(o, Array(n).fill(0));
}
