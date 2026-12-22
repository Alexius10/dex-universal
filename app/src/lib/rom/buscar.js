// v1.45: búsqueda rápida de firmas de bytes (null = cualquier valor). Salta con indexOf al byte menos frecuente de la firma.
let ult = null, frec = null;
function frecuencias(d) {
  if (ult?.deref?.() !== d) { frec = new Uint32Array(256); for (let i = 0; i < d.length; i += 7) frec[d[i]]++; ult = typeof WeakRef === 'function' ? new WeakRef(d) : null; }
  return frec;
}
/** Posición de la primera coincidencia desde `desde` que acabe antes de `hasta` y caiga en desde + k·paso; -1 si no hay. */
export function buscarFirma(d, p, desde = 0, hasta = d.length, paso = 1) {
  const n = p.length, F = frecuencias(d);
  let k = -1;
  for (let j = 0; j < n; j++) if (p[j] != null && (k < 0 || F[p[j]] < F[p[k]])) k = j;
  hasta = Math.min(hasta, d.length);
  if (k < 0) return desde + n <= hasta ? desde : -1;
  fuera: for (let q = desde + k; (q = d.indexOf(p[k], q)) >= 0; q++) {
    const i = q - k;
    if (i + n > hasta) return -1;
    if (paso > 1 && (i - desde) % paso) continue;
    for (let j = 0; j < n; j++) if (p[j] != null && d[i + j] !== p[j]) continue fuera;
    return i;
  }
  return -1;
}
export function buscarTodas(d, p, desde = 0, hasta = d.length) {
  const r = [];
  for (let i = desde; (i = buscarFirma(d, p, i, hasta)) >= 0; i++) r.push(i);
  return r;
}
