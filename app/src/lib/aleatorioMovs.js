// Aleatorio de los movimientos que aprende cada Pokémon (v0.61, mejora 2 del usuario). Nunca toca las evoluciones.
// Se mantienen los niveles de la lista original (mismos huecos) y se rellenan con movimientos al azar:
//  - modo «general»: cualquier movimiento del juego
//  - modo «estadísticas»: si el Ataque supera al Ataque Especial en más del umbral (15 % por defecto), solo ataques físicos y
//    de estado; al revés, especiales y de estado; si están parejos, todos. La categoría es la que tiene el movimiento en el hack
//    (en Cristal sin la división física/especial, la de su tipo)
//  - potencia progresiva: en cada nivel se elige entre los ataques de potencia cercana a lo que toca a ese nivel
//  - un ataque de daño del propio tipo en el primer hueco
//  - porcentaje de ataques del propio tipo y de movimientos de estado
//  - sin fulminantes (Fisura, Guillotina, Perforador, Frío Polar); nunca Forcejeo ni Salpicadura
//  - MT aleatorias (aparte): la misma cantidad de MT que tenía, al azar; las MO y los tutores no se tocan
export const FULMINANTES = new Set(['fissure', 'guillotine', 'horn-drill', 'sheer-cold']);
const NUNCA = new Set(['struggle', 'splash']); // Forcejeo no se aprende; Salpicadura no hace nada

export function categoriaEfectiva(m, porMovimiento, catTipo) {
  if (!((m.potencia ?? 0) > 1)) return 'estado';
  return (porMovimiento && m.categoria) || catTipo.get(m.tipo) || 'fisico';
}

export function rolEspecie(e, umbral) {
  const a = e.stats?.ataque ?? 0, s = e.stats?.at_esp ?? 0, u = 1 + umbral / 100;
  return a > s * u ? 'fisico' : s > a * u ? 'especial' : 'mixto';
}

export function azarAprendizaje(p, opc, rnd) {
  const { modo = 'estadisticas', umbral = 15, progresiva = true, stab1 = true, pctStab = 30, pctEstado = 20, sinFulminantes = true, mt = false } = opc;
  const porMovimiento = (p.reglas?.categoria_dano ?? 'por_tipo') !== 'por_tipo';
  const catTipo = new Map((p.tipos ?? []).map(t => [t.id, t.categoria]));
  const movs = (p.movimientos ?? []).filter(m => !NUNCA.has(m.id) && !(sinFulminantes && FULMINANTES.has(m.id)));
  const cat = new Map(movs.map(m => [m.id, categoriaEfectiva(m, porMovimiento, catTipo)]));
  const estado = movs.filter(m => cat.get(m.id) === 'estado');
  const dano = movs.filter(m => cat.get(m.id) !== 'estado');
  const elegir = a => a[Math.floor(rnd() * a.length)];
  const mts = (p.maquinas ?? []).filter(m => m.movimiento && /^tm/.test(m.id)).map(m => m.movimiento);
  const out = [];
  for (const e of p.especies ?? []) {
    const orig = e.aprendizaje?.nivel ?? [];
    if (!orig.length) continue;
    const rol = modo === 'estadisticas' ? rolEspecie(e, umbral) : 'mixto';
    const permitidos = dano.filter(m => rol === 'mixto' || cat.get(m.id) === rol);
    const niveles = orig.map(x => x[0]).sort((a, b) => a - b);
    const n = niveles.length;
    const nEstado = Math.min(n - 1, Math.round(n * pctEstado / 100));
    const nDano = n - nEstado;
    let nStab = Math.max(stab1 ? 1 : 0, Math.round(nDano * pctStab / 100));
    // huecos de estado al azar, nunca el primero si va el ataque del propio tipo
    const huecos = niveles.map((l, i) => ({ l, i }));
    const libres = barajar(huecos.slice(stab1 ? 1 : 0), rnd);
    const deEstado = new Set(libres.slice(0, nEstado).map(h => h.i));
    const usados = new Set(), lista = [];
    const stabDe = m => e.tipos.includes(m.tipo);
    for (const h of huecos) {
      if (deEstado.has(h.i)) {
        const c = estado.filter(m => !usados.has(m.id));
        if (c.length) { const m = elegir(c); usados.add(m.id); lista.push([h.l, m.id]); continue; }
      }
      const quiereStab = (h.i === 0 && stab1) || (nStab > 0 && rnd() < nStab / Math.max(1, nDano - lista.filter(x => cat.get(x[1]) !== 'estado').length));
      let c = permitidos.filter(m => !usados.has(m.id) && (quiereStab ? stabDe(m) : !stabDe(m)));
      if (!c.length) c = permitidos.filter(m => !usados.has(m.id));
      if (!c.length) c = dano.filter(m => !usados.has(m.id));
      if (!c.length) continue;
      // el primer ataque, flojo (como mucho 60 de potencia) si lo hay
      if (h.i === 0) { const flojos = c.filter(m => (m.potencia ?? 0) <= 60); if (flojos.length) c = flojos; }
      if (progresiva) {
        // potencia objetivo según el nivel: unos 35 a nivel 1, 80 a nivel 50, 125 a nivel 100
        const obj = 35 + h.l * 0.9;
        c = [...c].sort((a, b) => Math.abs((a.potencia ?? 60) - obj) - Math.abs((b.potencia ?? 60) - obj)).slice(0, 4);
      }
      const m = elegir(c);
      usados.add(m.id);
      if (stabDe(m)) nStab--;
      lista.push([h.l, m.id]);
    }
    const nuevo = { ...structuredClone(e), aprendizaje: { ...structuredClone(e.aprendizaje), nivel: lista } };
    if (mt && mts.length) {
      const tenia = (e.aprendizaje?.maquinas ?? []).filter(x => mts.includes(x));
      const otras = (e.aprendizaje?.maquinas ?? []).filter(x => !mts.includes(x)); // MO y lo que no es MT
      const k = tenia.length;
      nuevo.aprendizaje.maquinas = [...otras, ...barajar(mts, rnd).slice(0, k)].sort();
    }
    out.push(nuevo);
  }
  return out;
}

function barajar(a, rnd) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** v0.96 (petición del usuario): qué enseña cada MT, al azar. Las MO no cambian (hacen falta para avanzar). Cada MT de
 *  ataque pasa a otro ataque y cada MT de estado a otro de estado, sin repetir ni coincidir con una MO. Decisión del
 *  usuario sobre quién la aprende: «según el Pokémon»: los que ya podían aprender ese movimiento (por nivel, MT, tutor o
 *  huevo), los de su tipo y, si es de tipo Normal, casi todos (los que podían usar al menos 4 MT). Devuelve
 *  { maquinas, especies } (especies: solo las que cambian, con su lista de MT nueva). */
// MT que también se usan fuera de combate (romper rocas, árboles, atraer salvajes): no cambian
const CAMPO = new Set(['rock-smash', 'headbutt', 'sweet-scent']);
// v2.02 (petición del usuario): con libre = true, cualquier movimiento: no importa si la MT era de ataque o de estado, y entran también los fulminantes,
// los de los tutores y los raros (Metrónomo, Salpicadura…). Siguen fuera Forcejeo, las MO y los que sirven fuera de combate
export function azarMT(p, rnd, { libre = false } = {}) {
  const tms = (p.maquinas ?? []).filter(m => /^tm/.test(m.id) && m.movimiento);
  const hms = new Set((p.maquinas ?? []).filter(m => !/^tm/.test(m.id)).map(m => m.movimiento));
  const viejos = new Set(tms.map(m => m.movimiento));
  const NO = new Set(['struggle', 'sketch', 'splash', 'transform', 'mimic', 'metronome', 'mirror-move']);
  const movs = new Map((p.movimientos ?? []).map(m => [m.id, m]));
  const dano = m => (m?.potencia ?? 0) > 1;
  // los de tutor (en Cristal, Lanzallamas, Rayo y Rayo Hielo) tampoco: comparten la compatibilidad de otra forma
  const tutor = new Set((p.especies ?? []).flatMap(e => e.aprendizaje?.tutor ?? []));
  const gen2 = ['cristal', 'oro-plata'].includes(p.manifiesto?.juego_base); // allí MT y tutor comparten la tabla de quién lo aprende
  const pool = [...movs.values()].filter(m => !CAMPO.has(m.id) && !hms.has(m.id) && m.tipo && (libre ? m.id !== 'struggle' && !(gen2 && tutor.has(m.id)) : !NO.has(m.id) && !tutor.has(m.id) && !FULMINANTES.has(m.id)));
  const usados = new Set();
  const nuevas = (p.maquinas ?? []).map(m => {
    if (!/^tm/.test(m.id) || !m.movimiento || CAMPO.has(m.movimiento)) return m;
    const quiere = dano(movs.get(m.movimiento));
    const c = pool.filter(x => (libre || dano(x) === quiere) && !usados.has(x.id));
    if (!c.length) return m;
    const x = c[Math.floor(rnd() * c.length)];
    usados.add(x.id);
    return { ...m, movimiento: x.id };
  });
  const nuevosTM = nuevas.filter(m => /^tm/.test(m.id)).map(m => m.movimiento);
  const especies = [];
  for (const e of p.especies ?? []) {
    const a = e.aprendizaje ?? {};
    const antes = a.maquinas ?? [];
    const nTM = antes.filter(x => viejos.has(x)).length;
    const sabe = new Set([...(a.nivel ?? []).map(x => x[1]), ...antes, ...(a.tutor ?? []), ...(a.huevo ?? [])]);
    const puede = id => { const m = movs.get(id); return sabe.has(id) || (nTM >= 2 && e.tipos?.includes(m.tipo)) || (nTM >= 4 && m.tipo === 'normal'); };
    const lista = [...new Set([...antes.filter(x => !viejos.has(x)), ...nuevosTM.filter(puede)])].sort();
    if (lista.join() !== [...antes].sort().join()) especies.push({ ...e, aprendizaje: { ...a, maquinas: lista } });
  }
  return { maquinas: nuevas, especies };
}

// v1.12: qué enseña cada tutor (Rojo Fuego / Verde Hoja). Mismo criterio que las MT: ataque por ataque, estado por estado;
// sin movimientos de MT/MO ni fulminantes; lo aprenden los que ya lo sabían y los de su tipo (si es Normal, casi todos).
export function azarTutores(p, rnd) {
  const tut = (p.tutores ?? []).filter(t => t.movimiento && !t.fijo); // fijo (v1.75): el de Golpe Cabeza de HeartGold y SoulSilver
  if (!tut.length) return { tutores: p.tutores ?? [], especies: [] };
  const viejos = new Set(tut.map(t => t.movimiento));
  const NO = new Set(['struggle', 'sketch', 'splash', 'transform']);
  const movs = new Map((p.movimientos ?? []).map(m => [m.id, m]));
  const dano = m => (m?.potencia ?? 0) > 1;
  const maq = new Set((p.maquinas ?? []).map(m => m.movimiento));
  const pool = [...movs.values()].filter(m => !NO.has(m.id) && !CAMPO.has(m.id) && !maq.has(m.id) && !FULMINANTES.has(m.id) && m.tipo);
  const usados = new Set();
  const nuevos = (p.tutores ?? []).map(t => {
    if (!t.movimiento || t.fijo) return t;
    const quiere = dano(movs.get(t.movimiento));
    const c = pool.filter(x => dano(x) === quiere && !usados.has(x.id));
    if (!c.length) return t;
    const x = c[Math.floor(rnd() * c.length)];
    usados.add(x.id);
    return { ...t, movimiento: x.id };
  });
  const nuevosT = nuevos.filter(t => !t.fijo).map(t => t.movimiento).filter(Boolean);
  const especies = [];
  for (const e of p.especies ?? []) {
    const a = e.aprendizaje ?? {};
    const antes = a.tutor ?? [];
    const n = antes.filter(x => viejos.has(x)).length;
    const sabe = new Set([...(a.nivel ?? []).map(x => x[1]), ...(a.maquinas ?? []), ...antes, ...(a.huevo ?? [])]);
    const puede = id => { const m = movs.get(id); return sabe.has(id) || (n >= 2 && e.tipos?.includes(m.tipo)) || (n >= 4 && m.tipo === 'normal'); };
    const lista = [...new Set([...antes.filter(x => !viejos.has(x)), ...nuevosT.filter(puede)])].sort();
    if (lista.join() !== [...antes].sort().join()) especies.push({ ...e, aprendizaje: { ...a, tutor: lista } });
  }
  return { tutores: nuevos, especies };
}
