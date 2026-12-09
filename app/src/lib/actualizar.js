// Actualizar a la regulación actual (v0.57: movimientos).
// Para cada movimiento se toman los datos del juego más reciente en el que existe (Escarlata/Púrpura, si no Espada/Escudo,
// si no Ultrasol/Ultraluna…). Solo se cambian campos que el juego del hack puede guardar:
//  - potencia: si en los dos es un número fijo ≥ 2 (las de daño fijo o variable, como Sísmico o Patada Baja, no se tocan;
//    en 1.ª y 2.ª gen la potencia 1 marca daño especial)
//  - precisión: si en los dos es un número (los que nunca fallan, sin precisión, no se tocan)
//  - PP
//  - tipo: si el tipo existe en el juego (en Cristal no hay Hada) y no es Maldición (en 2.ª gen es de tipo ???)
//  - categoría: solo si el juego la guarda por movimiento (4.ª gen en adelante, o Cristal con la división física/especial)
//  - probabilidad del efecto: si los dos tienen efecto con probabilidad
// Los efectos en sí no se cambian.

export const FUENTES = ['escarlata-purpura', 'espada-escudo', 'ultrasol-ultraluna', 'sol-luna', 'x-y', 'negro2-blanco2'];
export const CAMPOS_MOV = {
  potencia: 'Potencia', precision: 'Precisión', pp: 'PP', tipo: 'Tipo', categoria: 'Categoría', probabilidad: 'Probabilidad de efecto',
};
const NO_TIPO = new Set(['curse']);

/** Carga las fuentes modernas (resueltas). `cargar(id)` → paquete resuelto. Devuelve lista de paquetes, del más nuevo al más viejo. */
export async function cargarFuentes(cargar) {
  const r = [];
  for (const id of FUENTES) { try { r.push(await cargar(id)); } catch { /* sin esa fuente */ } }
  if (!r.length) throw new Error('No se han podido cargar los datos de los juegos recientes.');
  return r;
}

function buscar(fuentes, seccion, id) {
  for (const f of fuentes) {
    const x = (f[seccion] ?? []).find(e => e.id === id);
    if (x) return { x, de: f.manifiesto?.nombre ?? f.manifiesto?.id };
  }
  return null;
}
const num = v => typeof v === 'number' && Number.isFinite(v);

/**
 * Cambios propuestos para los movimientos del hack.
 * p: paquete resuelto del hack; porMovimiento: true si el juego guarda la categoría por movimiento.
 * Devuelve [{ id, nombre, de, cambios: [{ campo, antes, despues }] }]
 */
export function proponerMovimientos(p, fuentes, { porMovimiento }) {
  const tipos = new Set((p.tipos ?? []).map(t => t.id));
  const catTipo = new Map((p.tipos ?? []).map(t => [t.id, t.categoria]));
  const out = [];
  for (const m of p.movimientos ?? []) {
    const f = buscar(fuentes, 'movimientos', m.id);
    if (!f) continue;
    const a = f.x, cambios = [];
    const poner = (campo, antes, despues) => { if (antes !== despues) cambios.push({ campo, antes, despues }); };
    if (num(m.potencia) && m.potencia >= 2 && num(a.potencia) && a.potencia >= 2) poner('potencia', m.potencia, a.potencia);
    if (num(m.precision) && num(a.precision)) poner('precision', m.precision, a.precision);
    if (num(m.pp) && num(a.pp)) poner('pp', m.pp, a.pp);
    if (a.tipo && tipos.has(a.tipo) && !NO_TIPO.has(m.id)) poner('tipo', m.tipo, a.tipo);
    // categoría: sin valor propio sigue la de su tipo (Cristal con división); solo cambia si la efectiva es distinta
    if (porMovimiento && ['fisico', 'especial', 'estado'].includes(a.categoria)) {
      const tipoFinal = cambios.find(c => c.campo === 'tipo')?.despues ?? m.tipo;
      const efectiva = m.categoria ?? (num(m.potencia) && m.potencia > 0 ? catTipo.get(tipoFinal) : 'estado');
      if (efectiva !== a.categoria) poner('categoria', m.categoria ?? null, a.categoria);
    }
    const pa = m.efecto?.probabilidad, pn = a.efecto?.probabilidad;
    if (num(pa) && num(pn)) poner('probabilidad', pa, pn);
    if (cambios.length) out.push({ id: m.id, nombre: m.nombre, de: f.de, cambios });
  }
  return out;
}

/** El movimiento con los cambios de los campos elegidos */
export function aplicarMovimiento(m, cambios, campos) {
  const n = structuredClone(m);
  for (const c of cambios) {
    if (!campos.has(c.campo)) continue;
    if (c.campo === 'probabilidad') n.efecto = { ...n.efecto, probabilidad: c.despues };
    else n[c.campo] = c.despues;
  }
  return n;
}
