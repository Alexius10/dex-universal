// Lector de ROMs de Nintendo DS (4.ª y 5.ª generación y sus hacks) -> paquete de datos.
// 4.ª: HeartGold/SoulSilver. 5.ª: Negro/Blanco, Negro 2/Blanco 2.
// Identifica especies, movimientos, habilidades, objetos y tipos por su NOMBRE (no solo por su posición),
// para que sirva también con hacks que añaden contenido o lo reordenan.
import { extraerSprites5 } from './sprites5.js';
import { abrirNDS, narc, textosGen4, textosGen5, u16 } from './nds.js';

// Formatos de datos por generación
const G5 = {
  gen: 5, rutaTextos: 'a/0/0/2', personal: 'a/0/1/6', aprend: 'a/0/1/8', evos: 'a/0/1/9', movs: 'a/0/2/1',
  p: { min: 0x38, genero: 0x12, crecimiento: 0x15, habs: [0x18, 0x19, 0x1a], mt: 0x28 }, offCombate: 2,
  mo: [15, 19, 57, 70, 127, 291], tm: 92, tmExtra: 3,
};
const G4 = {
  gen: 4, rutaTextos: 'a/0/2/7', personal: 'a/0/0/2', aprend: 'a/0/3/3', evos: 'a/0/3/4', movs: 'a/0/1/1',
  p: { min: 0x2c, genero: 0x10, crecimiento: 0x13, habs: [0x16, 0x17], mt: 0x1c }, offCombate: 16,
  tm: 92, tmExtra: 0,
};
export const FAMILIAS = {
  pt: {
    ...G4, nombre: 'Platino', oficial: 'platino', rutaTextos: 'msgdata/pl_msg.narc',
    personal: 'poketool/personal/pl_personal.narc', aprend: 'poketool/personal/wotbl.narc', evos: 'poketool/personal/evo.narc', movs: 'poketool/waza/pl_waza_tbl.narc',
    huevoOverlay: 5, entrenadores: 'poketool/trainer/trdata.narc',
    textos: { especies: 412, movimientos: 647, descMov: 646, habilidades: 610, descHab: 612, objetos: 392, descObj: 391, tipos: 624 },
    max: { especies: 493, movimientos: 467, habilidades: 123, objetos: 467 }, especiales: [494, 495],
    mo: [15, 19, 57, 70, 432, 249, 127, 431], combateDoble: 2,
    formas: { 386: 496, 413: 499, 487: 501, 492: 502, 479: 503 },
  },
  hgss: {
    ...G4, nombre: 'HeartGold / SoulSilver', oficial: 'heartgold-soulsilver', huevo: 'a/2/2/9', entrenadores: 'a/0/5/5',
    textos: { especies: 237, movimientos: 750, descMov: 749, habilidades: 720, descHab: 722, objetos: 222, descObj: 221, tipos: 735 },
    max: { especies: 493, movimientos: 467, habilidades: 123, objetos: 536 }, especiales: [494, 495],
    mo: [15, 19, 57, 70, 250, 249, 127, 431], combateDoble: 2,
    // Formas: posición de sus datos al final de la tabla de especies
    formas: { 386: 496, 413: 499, 487: 501, 492: 502, 479: 503 },
  },
  bw: {
    ...G5,
    nombre: 'Negro / Blanco', oficial: 'negro-blanco', huevo: 'a/1/2/3',
    entrenadores: 'a/0/9/2', textos: { especies: 70, movimientos: 203, descMov: 202, habilidades: 182, descHab: 183, objetos: 54, descObj: 53, tipos: 199 },
    max: { especies: 649, movimientos: 559, habilidades: 164, objetos: 632 }, especiales: [650, 649],
  },
  b2w2: {
    ...G5, nombre: 'Negro 2 / Blanco 2', oficial: 'negro2-blanco2', huevo: 'a/1/2/4',
    entrenadores: 'a/0/9/1', textos: { especies: 90, movimientos: 403, descMov: 402, habilidades: 374, descHab: 375, objetos: 64, descObj: 63, tipos: 398 },
    // En Negro 2/Blanco 2 los nombres 650-686 son atrezo de los Estudios Pokéwood, no especies
    max: { especies: 649, movimientos: 559, habilidades: 164, objetos: 638 }, especiales: [650, 686],
  },
};

export function detectarFamilia(titulo, codigo) {
  const t = (titulo || '').toUpperCase(), c = (codigo || '').slice(0, 3);
  if (/^POKEMON (HG|SS)\b/.test(t) || c === 'IPK' || c === 'IPG') return 'hgss';
  if (/^POKEMON PL\b/.test(t) || c === 'CPU') return 'pt';
  if (/^POKEMON [BW]2/.test(t) || c === 'IRE' || c === 'IRD') return 'b2w2';
  if (/^POKEMON [BW]\b/.test(t) || c === 'IRB' || c === 'IRA') return 'bw';
  return null;
}

export function normalizarNombre(s) {
  return (s || '').replace(/[♀⑮]/g, 'f').replace(/[♂⑭]/g, 'm').toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
}
const RELLENO = new Set(['', 'egg', 'badegg', 'huevo', 'huevomalo', 'none', 'ninguno', 'ninguna', 'nada']);
const esRelleno = s => /^[\s\-–—―?]*$/.test(s || '') || RELLENO.has(normalizarNombre(s));

/** Busca un nombre abreviado (p. ej. "Bramblghst") entre los oficiales: misma inicial y letras en orden. */
function aproximado(n, tabla) {
  if (n.length < 5) return null;
  const cand = [];
  for (const [k, id] of Object.entries(tabla)) {
    if (k.length < n.length || k.length - n.length > 5 || k.slice(0, 3) !== n.slice(0, 3)) continue;
    let j = 0;
    for (const ch of k) if (ch === n[j]) j++;
    if (j === n.length) cand.push(id);
  }
  const unicos = [...new Set(cand)];
  return unicos.length === 1 ? unicos[0] : null;
}

/**
 * Identifica cada posición de una tabla de nombres de la ROM.
 * Devuelve array de { id, oficial } o null (relleno).
 */
function identificar(nombres, { porNombre, porIndice, max, prefijo, especiales }) {
  const usados = new Set();
  return nombres.map((nom, i) => {
    if (i === 0) return null;
    const n = normalizarNombre(nom);
    const porNom = porNombre[n] ?? null;
    let id;
    if (i <= max && porIndice[i]) {
      // Rango original: se confía en la posición (el juego abrevia nombres: "ViceGrip", "Golpe Karate"),
      // salvo que el nombre corresponda claramente a otra cosa oficial (el hack ha sustituido ese hueco)
      id = porNom && porNom !== porIndice[i] && !usados.has(porNom) ? porNom : porIndice[i];
    } else id = porNom;
    if (!id && especiales && i >= especiales[0] && i <= especiales[1]) return null;
    if (!id && esRelleno(nom)) return null;
    if (!id) id = aproximado(n, porNombre);
    if (id && !usados.has(id)) { usados.add(id); return { id, oficial: true }; }
    if (id && usados.has(id) && i <= max) return { id, oficial: true };
    // Contenido propio del hack
    let nuevo = `${prefijo}-${n || i}`, k = 2;
    while (usados.has(nuevo)) nuevo = `${prefijo}-${n || i}-${k++}`;
    usados.add(nuevo);
    return { id: nuevo, oficial: false };
  });
}

const CRECIMIENTO = ['medio', 'erratico', 'fluctuante', 'parabolico', 'rapido', 'lento'];
const CLASE = ['estado', 'fisico', 'especial'];
const CLASE4 = ['fisico', 'especial', 'estado'];
const ESTADO = { 1: 'paralizar', 2: 'dormir', 3: 'congelar', 4: 'quemar', 5: 'envenenar', 6: 'confundir' };
const GENERO = { 0: 0, 31: 0.125, 63: 0.25, 127: 0.5, 191: 0.75, 225: 0.875, 254: 1, 255: null };
const MOV_FORMA = { 'rotom-heat': 'overheat', 'rotom-wash': 'hydro-pump', 'rotom-frost': 'blizzard', 'rotom-fan': 'air-slash', 'rotom-mow': 'leaf-storm' };
const MULT = { 0: 0, 2: 0.5, 4: 1, 8: 2 };

function evolucion(met, param, ids) {
  const c = {};
  let metodo = 'subir_nivel';
  switch (met) {
    case 1: c.amistad_minima = 220; break;
    case 2: c.amistad_minima = 220; c.momento = 'dia'; break;
    case 3: c.amistad_minima = 220; c.momento = 'noche'; break;
    case 4: c.nivel_minimo = param; break;
    case 5: metodo = 'intercambio'; break;
    case 6: metodo = 'intercambio'; c.objeto_equipado = ids.obj(param); break;
    case 7: metodo = 'intercambio'; c.intercambio_por = ids.esp(param); break;
    case 8: metodo = 'usar_objeto'; c.objeto = ids.obj(param); break;
    case 9: c.nivel_minimo = param; c.ataque_vs_defensa = 'mayor'; break;
    case 10: c.nivel_minimo = param; c.ataque_vs_defensa = 'igual'; break;
    case 11: c.nivel_minimo = param; c.ataque_vs_defensa = 'menor'; break;
    case 12: case 13: c.nivel_minimo = param; c.detalle = 'según el valor de personalidad'; break;
    case 14: c.nivel_minimo = param; break;
    case 15: metodo = 'muda'; c.nivel_minimo = param; break;
    case 16: c.belleza_minima = param; break;
    case 17: metodo = 'usar_objeto'; c.objeto = ids.obj(param); c.genero = 'macho'; break;
    case 18: metodo = 'usar_objeto'; c.objeto = ids.obj(param); c.genero = 'hembra'; break;
    case 19: c.objeto_equipado = ids.obj(param); c.momento = 'dia'; break;
    case 20: c.objeto_equipado = ids.obj(param); c.momento = 'noche'; break;
    case 21: c.movimiento = ids.mov(param); break;
    case 22: c.especie_en_equipo = ids.esp(param); break;
    case 23: c.nivel_minimo = param; c.genero = 'macho'; break;
    case 24: c.nivel_minimo = param; c.genero = 'hembra'; break;
    case 25: c.detalle = 'en un lugar con campo magnético'; break;
    case 26: c.cerca_de_roca = true; c.detalle = 'roca musgo'; break;
    case 27: c.cerca_de_roca = true; c.detalle = 'roca hielo'; break;
    default: metodo = 'otro'; c.detalle = `método ${met} del hack (parámetro ${param})`;
  }
  return { metodo, condiciones: c };
}

/** Busca la tabla de tipos (N×N bytes con 0/2/4/8) en el código del juego. */
async function buscarTablaTipos(rom, n) {
  const fila = [4, 4, 4, 4, 4, 2, 4, 0, 2, ...Array(n - 9).fill(4)];
  const lista = await rom.overlays();
  const fuentes = [() => rom.arm9(), ...lista.map(ov => () => rom.overlay(ov))];
  for (const f of fuentes) {
    let d;
    try { d = await f(); } catch { continue; }
    outer: for (let i = 0; i + n * n <= d.length; i++) {
      for (let j = 0; j < n; j++) if (d[i + j] !== fila[j]) continue outer;
      for (let j = 0; j < n * n; j++) if (!(d[i + j] in MULT)) continue outer;
      return d.subarray(i, i + n * n);
    }
  }
  return null;
}

/** 4.ª gen: la tabla de tipos es una lista de tríos (atacante, defensor, ×10) que acaba en 0xFF. */
async function buscarTablaTipos4(rom, n) {
  const M4 = { 0: 0, 5: 0.5, 10: 1, 20: 2 };
  const inicio = [0, 5, 5, 0, 8, 5, 10, 10, 5]; // Normal→Roca ½, Normal→Acero ½, Fuego→Fuego ½
  const lista = await rom.overlays();
  const fuentes = [() => rom.arm9(), ...lista.map(ov => () => rom.overlay(ov))];
  for (const f of fuentes) {
    let d;
    try { d = await f(); } catch { continue; }
    for (let i = 0; i + 9 <= d.length; i++) {
      if (!inicio.every((x, j) => d[i + j] === x)) continue;
      const out = [];
      let o = i, ok = true;
      for (; o + 2 < d.length; o += 3) {
        const a = d[o], b = d[o + 1], v = d[o + 2];
        if (a === 0xff) break;
        if (a === 0xfe) continue; // separador (Profecía / Rastreo)
        if (a >= n || b >= n || !(v in M4)) { ok = false; break; }
        out.push([a, b, M4[v]]);
      }
      if (ok && out.length > 80) return out;
    }
  }
  return null;
}

/**
 * Lee una ROM de 5.ª generación y devuelve { paquete, info, avisos }.
 * @param leer (offset, longitud) -> Promise<Uint8Array>
 * @param mapa public/mapas/gen5.json (índices originales de Gen 5)
 * @param nombres public/mapas/nombres.json (nombres oficiales -> ids)
 * @param cargarOficial (id) -> Promise<paquete resuelto>
 */
export async function leerRomDS(leer, mapa, nombres, cargarOficial, { id, nombre } = {}) {
  const rom = await abrirNDS(leer);
  const fam = detectarFamilia(rom.titulo, rom.codigo);
  if (!fam) throw new Error(`Esta ROM ("${rom.titulo}", ${rom.codigo}) no es de un juego base admitido. Por ahora: Platino, HeartGold/SoulSilver, Negro/Blanco y Negro 2/Blanco 2.`);
  const F = FAMILIAS[fam];
  if (typeof mapa === 'function') mapa = await mapa(F.gen);
  const oficial = await cargarOficial(F.oficial);
  const avisos = [];

  const txt = narc(await rom.archivo(F.rutaTextos));
  const decod = F.gen === 4 ? textosGen4 : textosGen5;
  const texto = i => (txt[i] ? decod(txt[i]) : []);
  const T = F.textos;
  // En 4.ª gen los nombres de especie y de tipo van en mayúsculas: se muestran como nombre propio
  const propio = s => (F.gen === 4 && s && s === s.toUpperCase() && /\p{Lu}/u.test(s) ? s.toLowerCase().replace(/(^|[\s.-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : s);
  const nEsp = texto(T.especies).map(propio), nMov = texto(T.movimientos), dMov = texto(T.descMov);
  const nHab = texto(T.habilidades), dHab = texto(T.descHab), nObj = texto(T.objetos), dObj = texto(T.descObj), nTip = texto(T.tipos).map(propio);
  const personal = narc(await rom.archivo(F.personal));
  const aprend = narc(await rom.archivo(F.aprend));
  const evos = narc(await rom.archivo(F.evos));
  const movs = narc(await rom.archivo(F.movs));
  let huevos = [];
  // 4.ª gen: una tabla con bloques "especie + 20000" seguidos de sus movimientos (archivo propio en HGSS, dentro de un overlay en Platino)
  let tablaHuevo4 = null, iniHuevo4 = 0;
  try {
    if (F.huevoOverlay != null) {
      const ov = (await rom.overlays()).find(o => o.id === F.huevoOverlay);
      tablaHuevo4 = await rom.overlay(ov);
      iniHuevo4 = -1;
      for (let o = 0; o + 3 < tablaHuevo4.length; o += 2) if (u16(tablaHuevo4, o) === 20001 && u16(tablaHuevo4, o + 2) < 1000) { iniHuevo4 = o; break; }
      if (iniHuevo4 < 0) throw new Error();
    } else {
      huevos = narc(await rom.archivo(F.huevo));
      if (F.gen === 4) tablaHuevo4 = huevos[0];
    }
  } catch { avisos.push('No se encontraron los movimientos huevo en la ROM.'); }
  let huevos4 = null;
  if (F.gen === 4 && tablaHuevo4) {
    huevos4 = new Map();
    const h = tablaHuevo4;
    let actual = null;
    for (let o = iniHuevo4; o + 1 < h.length; o += 2) {
      const v = u16(h, o);
      if (v === 0xffff) break;
      if (v > 20000) { actual = v - 20000; huevos4.set(actual, []); } else if (actual) huevos4.get(actual).push(v);
    }
  }

  // ---- idioma de la ROM: el que más nombres originales reconoce (movimientos, que cambian más entre idiomas que las especies)
  let idioma = 'en', mejor = -1;
  for (const l of Object.keys(nombres.movimientos)) {
    let k = 0;
    for (let i = 1; i <= F.max.movimientos && i < nMov.length; i++) if (nombres.movimientos[l][normalizarNombre(nMov[i])] === mapa.movimientos[i]) k += 2;
    for (let i = 1; i <= F.max.especies && i < nEsp.length; i++) if (nombres.especies[l][normalizarNombre(nEsp[i])] === mapa.especies[i]) k++;
    if (k > mejor) { mejor = k; idioma = l; }
  }
  const N = { especies: nombres.especies[idioma], movimientos: nombres.movimientos[idioma], habilidades: nombres.habilidades[idioma], objetos: nombres.objetos[idioma], tipos: nombres.tipos[idioma] };

  // ---- identificación por nombre
  const nomArr = arr => [...arr];
  const idEspArr = identificar(nomArr(nEsp), { porNombre: N.especies, porIndice: mapa.especies, max: F.max.especies, prefijo: 'hack', especiales: F.especiales });
  const idMovArr = identificar(nomArr(nMov), { porNombre: N.movimientos, porIndice: mapa.movimientos, max: Math.min(F.max.movimientos, movs.length - 1), prefijo: 'hack-mov' });
  const idHabArr = identificar(nomArr(nHab), { porNombre: N.habilidades, porIndice: mapa.habilidades, max: F.max.habilidades, prefijo: 'hack-hab' });
  const idObjArr = identificar(nomArr(nObj), { porNombre: N.objetos, porIndice: mapa.objetos, max: F.max.objetos, prefijo: 'hack-obj' });
  const idTipoArr = nTip.map((t, i) => N.tipos[normalizarNombre(t)] ?? mapa.tipos[i] ?? `hack-tipo-${normalizarNombre(t) || i}`);
  const esp = i => idEspArr[i]?.id ?? `especie-${i}`;
  const mov = i => idMovArr[i]?.id ?? null;
  const hab = i => idHabArr[i]?.id ?? null;
  const obj = i => idObjArr[i]?.id ?? `objeto-${i}`;
  const tipo = i => idTipoArr[i] ?? `tipo-${i}`;
  const limpio = s => (s ?? '').replace(/\n/g, ' ').trim();
  const ids = { esp, mov: i => mov(i) ?? `movimiento-${i}`, obj };

  if (nHab.length > 256) avisos.push(`Este hack tiene ${nHab.length - 1} habilidades: las que pasan de la 255 se guardan de una forma que la app aún no sabe leer, así que algunas habilidades pueden salir mal.`);

  // ---- tipos y tabla de tipos
  const tipos = nTip.map((t, i) => ({ id: tipo(i), nombre: t || tipo(i) }));
  let tabla_tipos = {};
  const tablaRom = F.gen === 4 ? null : await buscarTablaTipos(rom, tipos.length).catch(() => null);
  const tabla4 = F.gen === 4 ? await buscarTablaTipos4(rom, tipos.length).catch(() => null) : null;
  if (tabla4) {
    for (const [a, d, v] of tabla4) if (tipos[a] && tipos[d]) (tabla_tipos[tipos[a].id] ??= {})[tipos[d].id] = v;
  } else if (tablaRom) {
    for (let a = 0; a < tipos.length; a++) for (let d = 0; d < tipos.length; d++) {
      const v = MULT[tablaRom[a * tipos.length + d]];
      if (v !== 1) (tabla_tipos[tipos[a].id] ??= {})[tipos[d].id] = v;
    }
  } else {
    // Sin tabla legible: si el hack añade Hada se usa la tabla moderna (6.ª gen en adelante); si no, la oficial
    const conHada = tipos.some(t => t.id === 'fairy');
    if (conHada) {
      const moderna = await cargarOficial('x-y');
      tabla_tipos = structuredClone(moderna.tabla_tipos);
      avisos.push('La tabla de tipos de este hack no se pudo leer de la ROM; se usa la tabla oficial desde X/Y (con el tipo Hada).');
    } else {
      tabla_tipos = structuredClone(oficial.tabla_tipos);
      avisos.push('La tabla de tipos no se pudo leer de la ROM; se usa la oficial.');
    }
  }
  const tiposValidos = new Set(tipos.map(t => t.id));
  for (const [a, fila] of Object.entries(tabla_tipos)) {
    if (!tiposValidos.has(a)) { delete tabla_tipos[a]; continue; }
    for (const d of Object.keys(fila)) if (!tiposValidos.has(d)) delete fila[d];
  }

  // ---- movimientos
  const movimientos = [], movIds = new Set();
  for (let n = 1; n < movs.length && n < nMov.length; n++) {
    const m = movs[n], ident = idMovArr[n];
    if (!ident || m.length < (F.gen === 4 ? 14 : 16)) continue;
    if (F.gen === 4) {
      // 4.ª gen: efecto (u16), clase, potencia, tipo, precisión, PP, prob. efecto, objetivo (u16), prioridad
      const prec = m[5];
      const ofi = ident.oficial ? oficial.movimientos.find(x => x.id === ident.id) : null;
      movimientos.push({
        id: ident.id, nombre: nMov[n] || ident.id, tipo: tipo(m[4]), categoria: CLASE4[m[2]] ?? null,
        potencia: m[3] > 1 ? m[3] : null, precision: prec === 0 || prec > 100 ? null : prec, pp: m[6], prioridad: (m[10] << 24) >> 24,
        efecto: ofi ? structuredClone(ofi.efecto ?? null) : null,
        descripcion: limpio(dMov[n]), descripcion_de: null, descripcion_cambio: false,
        ...(ident.oficial ? {} : { nuevo_hack: true }),
      });
      movIds.add(ident.id);
      continue;
    }
    const prec = m[4], estado = u16(m, 8), prob = m[10];
    movimientos.push({
      id: ident.id, nombre: nMov[n] || ident.id, tipo: tipo(m[0]), categoria: CLASE[m[2]] ?? null,
      potencia: m[3] > 1 ? m[3] : null, precision: prec > 100 || prec === 0 ? null : prec, pp: m[5], prioridad: (m[6] << 24) >> 24,
      efecto: ESTADO[estado] ? { codigo: ESTADO[estado], probabilidad: prob || (m[2] === 0 ? 100 : null) } : m[15] ? { codigo: 'amedrentar', probabilidad: m[15] } : null,
      descripcion: limpio(dMov[n]), descripcion_de: null, descripcion_cambio: false,
      ...(ident.oficial ? {} : { nuevo_hack: true }),
    });
    movIds.add(ident.id);
  }

  // ---- lista de MT/MO (código ARM9). Tabla: MT01-92, MO01-06, MT93-95; bits: MT01-95 y MO01-06
  let listaMaq = null;
  try {
    const a9 = await rom.arm9();
    const mo = F.mo, antes = F.tm * 2;
    for (let k = antes; k + mo.length * 2 + 6 <= a9.length; k += 2) {
      if (mo.every((x, i) => u16(a9, k + i * 2) === x)) {
        const mt = [...Array(F.tm)].map((_, i) => u16(a9, k - antes + i * 2)).concat([...Array(F.tmExtra)].map((_, i) => u16(a9, k + mo.length * 2 + i * 2)));
        if (mt.every(x => x > 0 && x < movs.length)) {
          listaMaq = [...mt.map((x, i) => ({ id: `tm${String(i + 1).padStart(2, '0')}`, nombre: `MT${String(i + 1).padStart(2, '0')}`, movimiento: ids.mov(x) })),
            ...mo.map((x, i) => ({ id: `hm${String(i + 1).padStart(2, '0')}`, nombre: `MO${String(i + 1).padStart(2, '0')}`, movimiento: ids.mov(x) }))];
        }
        break;
      }
    }
  } catch { /* se usa la oficial */ }
  if (listaMaq) listaMaq = listaMaq.map((m, b) => ({ ...m, bit: b })); // bit: posición en la compatibilidad de MT de cada especie
  if (!listaMaq) {
    avisos.push('No se pudo leer la lista de MT de la ROM: se usa la oficial.');
    listaMaq = [...oficial.maquinas].sort((a, b) => (a.id.startsWith('hm') - b.id.startsWith('hm')) || a.id.localeCompare(b.id, 'en', { numeric: true }));
  }

  const movsHuevo = i => {
    if (huevos4) return [...new Set((huevos4.get(i) ?? []).map(mov).filter(Boolean))].filter(x => movIds.has(x)).sort();
    const h = huevos[i];
    if (!h || h.length < 2) return [];
    const k = u16(h, 0), out = [];
    for (let j = 0; j < k && 2 + j * 2 + 1 < h.length; j++) { const x = mov(u16(h, 2 + j * 2)); if (x) out.push(x); }
    return [...new Set(out)].filter(x => movIds.has(x)).sort();
  };

  // ---- especies y formas
  const especies = [], habUsadas = new Set();
  // Orden de las formas en el juego cuando no coincide con el de los datos oficiales
  const ORDEN_FORMAS = { kyurem: ['kyurem-white', 'kyurem-black'] };
  const formasOficiales = base => {
    const l = oficial.especies.filter(e => e.forma_de === base && e.tipo_forma !== 'mega' && e.tipo_forma !== 'gigamax');
    const orden = ORDEN_FORMAS[base];
    return orden ? orden.map(id => l.find(e => e.id === id)).filter(Boolean) : l;
  };
  const vistos = new Set(), paraSprites = [];
  for (let n = 1; n < nEsp.length && n < personal.length; n++) {
    const ident = idEspArr[n];
    if (!ident) continue;
    const pb = personal[n];
    if (!pb || pb.length < F.p.min || pb.slice(0, 6).every(x => x === 0)) continue;
    let fo, nf;
    if (F.gen === 4) {
      const ini = ident.oficial ? F.formas?.[nombres.nacional[ident.id]] : null;
      const nOf = ini ? formasOficiales(ident.id).length : 0;
      fo = ini ?? 0; nf = ini ? nOf + 1 : 1;
    } else { fo = u16(pb, 0x1c); nf = pb[0x20]; }
    const ofi = ident.oficial ? formasOficiales(ident.id) : [];
    for (let f = 0; f < (fo && nf > 1 ? nf : 1); f++) {
      const idx = f === 0 ? n : fo + f - 1;
      const p = personal[idx];
      if (!p || p.length < F.p.min) continue;
      const idF = f === 0 ? ident.id : (ofi.length === nf - 1 ? ofi[f - 1].id : `${ident.id}-forma-${f}`);
      if (vistos.has(idF)) continue;
      vistos.add(idF);
      const nomBase = nEsp[n] || ident.id;
      const nomF = f === 0 ? nomBase : (ofi.length === nf - 1 ? ofi[f - 1].nombre : `${nomBase} (forma ${f})`);
      const hs = F.p.habs.map(o => p[o]);
      const habilidades = [];
      if (hab(hs[0])) habilidades.push({ id: hab(hs[0]), oculta: false });
      if (hs[1] && hs[1] !== hs[0] && hab(hs[1])) habilidades.push({ id: hab(hs[1]), oculta: false });
      if (hs[2] && hab(hs[2])) habilidades.push({ id: hab(hs[2]), oculta: true });
      habilidades.forEach(h => habUsadas.add(h.id));
      const nivel = [];
      const a = aprend[idx] ?? new Uint8Array();
      if (F.gen === 4) {
        for (let o = 0; o + 1 < a.length; o += 2) {
          const v = u16(a, o);
          if (v === 0xffff) break;
          const x = mov(v & 0x1ff);
          if (x) nivel.push([v >> 9, x]);
        }
      } else for (let o = 0; o + 3 < a.length; o += 4) {
        const mv = u16(a, o), lv = u16(a, o + 2);
        if (mv === 0xffff) break;
        const x = mov(mv);
        if (x) nivel.push([lv, x]);
      }
      const maquinas = [];
      for (let b = 0; b < listaMaq.length; b++) if (p[F.p.mt + (b >> 3)] & (1 << (b & 7))) maquinas.push(listaMaq[b].movimiento);
      const evoluciones = [];
      const e = evos[idx] ?? new Uint8Array();
      for (let o = 0; o + 5 < e.length; o += 6) {
        const met = u16(e, o), param = u16(e, o + 2), dest = u16(e, o + 4);
        if (!met || !dest || !idEspArr[dest]) continue;
        // 4.ª gen no tiene "intercambio por otro Pokémon" (7 en 5.ª): sus métodos desde el 7 van uno por detrás
        evoluciones.push({ a: esp(dest), ...evolucion(F.gen === 4 && met >= 7 ? met + 1 : met, param, ids) });
      }
      const g = p[F.p.genero];
      const ent = {
        id: idF, numero: nombres.nacional[ident.id] ?? n, nombre: nomF,
        tipos: p[6] === p[7] ? [tipo(p[6])] : [tipo(p[6]), tipo(p[7])],
        stats: { ps: p[0], ataque: p[1], defensa: p[2], at_esp: p[4], def_esp: p[5], velocidad: p[3] },
        habilidades, crecimiento: CRECIMIENTO[p[F.p.crecimiento]] ?? 'medio', ratio_captura: p[8], ratio_hembra: g in GENERO ? GENERO[g] : g / 254,
        evoluciones, aprendizaje: { nivel, maquinas: [...new Set(maquinas)].filter(x => movIds.has(x)).sort(), huevo: movsHuevo(n), tutor: [] },
        indice_juego: n, indice_personal: idx,
      };
      if (!ident.oficial) ent.nuevo_hack = true;
      if (f > 0) Object.assign(ent, { forma_de: ident.id, tipo_forma: 'alternativa', requiere_objeto: null, indice_forma: f });
      if (MOV_FORMA[idF] && movIds.has(MOV_FORMA[idF])) ent.aprendizaje.tutor = [MOV_FORMA[idF]];
      especies.push(ent);
      paraSprites.push({ id: idF, nacional: nombres.nacional[ident.id] ?? null, indice: f === 0 ? n : idx, forma: f });
    }
  }
  // Las evoluciones solo pueden apuntar a especies leídas
  const espIds = new Set(especies.map(e => e.id));
  for (const e of especies) e.evoluciones = e.evoluciones.filter(v => espIds.has(v.a));

  const habilidades = [];
  for (let n = 1; n < nHab.length; n++) {
    const ident = idHabArr[n];
    if (!ident) continue;
    habilidades.push({ id: ident.id, nombre: nHab[n] || ident.id, descripcion: limpio(dHab[n]), descripcion_de: null, descripcion_cambio: false, ...(ident.oficial ? {} : { nuevo_hack: true }) });
  }

  const catOficial = new Map(oficial.objetos.map(o => [o.id, o.categoria]));
  const objetos = [], objVistos = new Set();
  for (let n = 1; n < nObj.length; n++) {
    const ident = idObjArr[n];
    if (!ident || !nObj[n] || nObj[n] === '???' || objVistos.has(ident.id)) continue;
    objVistos.add(ident.id);
    objetos.push({ id: ident.id, nombre: nObj[n], categoria: catOficial.get(ident.id) ?? null, descripcion: limpio(dObj[n]), descripcion_de: null, descripcion_cambio: false });
  }

  // ---- índices internos (para leer y escribir partidas de este juego)
  const aMapa = arr => Object.fromEntries(arr.map((x, i) => [i, x?.id]).filter(([, v]) => v));
  const bolsilloDe = idO => {
    const k = Object.entries(mapa.objetos).find(([, v]) => v === idO)?.[0];
    return (k && mapa.bolsillos[k]) || 'objetos';
  };
  const indices_juego = {
    especies: Object.fromEntries(especies.filter(e => !e.forma_de).map(e => [e.indice_juego, e.id])),
    movimientos: aMapa(idMovArr), habilidades: aMapa(idHabArr), objetos: aMapa(idObjArr), tipos: Object.fromEntries(tipos.map((t, i) => [i, t.id])),
    bolsillos: Object.fromEntries(idObjArr.map((x, i) => [i, x ? bolsilloDe(x.id) : null]).filter(([, v]) => v)),
  };

  // ---- entrenadores (de momento: nombre, tipo de combate y n.º de Pokémon)
  const entrenadores = [];
  try {
    const td = narc(await rom.archivo(F.entrenadores));
    // Nombres: el archivo de texto con tantas entradas como entrenadores
    let nomEnt = [];
    for (let i = 0; i < txt.length && !nomEnt.length; i++) {
      if (u16(txt[i], F.gen === 4 ? 0 : 2) !== td.length) continue;
      try { const t = decod(txt[i]); if (t.filter(x => /^[\p{L} .'&-]{2,}$/u.test(x)).length > td.length / 2) nomEnt = t; } catch { /* otro archivo */ }
    }
    const COMBATE = ['individual', 'doble', 'triple', 'rotatorio'];
    td.forEach((d, i) => {
      if (i === 0 || d.length < 4 || !d[3]) return;
      const c = d[F.offCombate];
      entrenadores.push({ id: `entrenador-${i}`, nombre: nomEnt[i] || `Entrenador ${i}`, indice: i, combate: F.gen === 4 ? (c ? 'doble' : 'individual') : COMBATE[c] ?? 'individual', n_pokemon: d[3] });
    });
  } catch { avisos.push('No se pudieron leer los entrenadores.'); }

  // ---- sprites (solo para este dispositivo)
  let sprites = null;
  if (F.gen === 5) try { sprites = extraerSprites5(narc(await rom.archivo('a/0/0/4')), fam, paraSprites); } catch { sprites = null; }

  avisos.push('Naturalezas tomadas del juego oficial (no cambian en los hacks).');
  if (fam === 'b2w2') avisos.push('Los movimientos de los tutores de Negro 2/Blanco 2 aún no se leen de la ROM.');
  if (F.gen === 4) avisos.push('4.ª generación: los efectos secundarios de los movimientos se toman del juego oficial; los tutores aún no se leen de la ROM.');
  const nuevos = { especies: especies.filter(e => e.nuevo_hack && !e.forma_de).length, movimientos: movimientos.filter(m => m.nuevo_hack).length, habilidades: habilidades.filter(h => h.nuevo_hack).length };

  return {
    paquete: {
      manifiesto: { id: id ?? `rom-${rom.codigo.toLowerCase()}`, nombre: nombre ?? `ROM ${rom.titulo}`, version: '0.2.0', formato: '0.6', extiende: null,
        autor: 'Extraído de la ROM del usuario', comparar_con: F.oficial, juego_base: fam,
        lectura: { habilidades_dudosas: nHab.length > 256 }, notas: avisos.join(' ') },
      reglas: { ...structuredClone(oficial.reglas), habilidades: true },
      tipos, tabla_tipos, especies, movimientos, habilidades, entrenadores,
      naturalezas: structuredClone(oficial.naturalezas), objetos, maquinas: listaMaq.filter(m => movIds.has(m.movimiento)),
      indices_juego,
    },
    sprites,
    info: { titulo: rom.titulo, codigo: rom.codigo, juego: F.nombre, familia: fam, idioma, nuevos },
    avisos,
  };
}

export const leerRomGen5 = leerRomDS;
