// Lector de ROMs de Pokémon Negro/Blanco (y sus hacks) -> paquete de datos (formato 0.5)
import { abrirNDS, narc, textosGen5, u16 } from './nds.js';

export const CODIGOS_BW = { IRB: 'Negro', IRA: 'Blanco' };

const CRECIMIENTO = ['medio', 'erratico', 'fluctuante', 'parabolico', 'rapido', 'lento'];
const CLASE = ['estado', 'fisico', 'especial'];
const ESTADO = { 1: 'paralizar', 2: 'dormir', 3: 'congelar', 4: 'quemar', 5: 'envenenar', 6: 'confundir' };
const GENERO = { 0: 0, 31: 0.125, 63: 0.25, 127: 0.5, 191: 0.75, 225: 0.875, 254: 1, 255: null };
// Movimiento que aprende cada forma de Rotom al cambiar de forma (mecánica del juego, no está en tablas de la ROM)
const MOV_FORMA = { 'rotom-heat': 'overheat', 'rotom-wash': 'hydro-pump', 'rotom-frost': 'blizzard', 'rotom-fan': 'air-slash', 'rotom-mow': 'leaf-storm' };
const T = { especies: 70, movimientos: 203, descMov: 202, habilidades: 182, descHab: 183, objetos: 54, descObj: 53, tipos: 199 };

// Métodos de evolución de Gen 5 -> formato del paquete
function evolucion(met, param, mapa, idEsp) {
  const obj = id => mapa.objetos[id] ?? `objeto-${id}`;
  const c = {};
  let metodo = 'subir_nivel';
  switch (met) {
    case 1: c.amistad_minima = 220; break;
    case 2: c.amistad_minima = 220; c.momento = 'dia'; break;
    case 3: c.amistad_minima = 220; c.momento = 'noche'; break;
    case 4: c.nivel_minimo = param; break;
    case 5: metodo = 'intercambio'; break;
    case 6: metodo = 'intercambio'; c.objeto_equipado = obj(param); break;
    case 7: metodo = 'intercambio'; c.intercambio_por = idEsp(param); break;
    case 8: metodo = 'usar_objeto'; c.objeto = obj(param); break;
    case 9: c.nivel_minimo = param; c.ataque_vs_defensa = 'mayor'; break;
    case 10: c.nivel_minimo = param; c.ataque_vs_defensa = 'igual'; break;
    case 11: c.nivel_minimo = param; c.ataque_vs_defensa = 'menor'; break;
    case 12: case 13: c.nivel_minimo = param; c.detalle = 'según el valor de personalidad'; break;
    case 14: c.nivel_minimo = param; break;
    case 15: metodo = 'muda'; c.nivel_minimo = param; break;
    case 16: c.belleza_minima = param; break;
    case 17: metodo = 'usar_objeto'; c.objeto = obj(param); c.genero = 'macho'; break;
    case 18: metodo = 'usar_objeto'; c.objeto = obj(param); c.genero = 'hembra'; break;
    case 19: c.objeto_equipado = obj(param); c.momento = 'dia'; break;
    case 20: c.objeto_equipado = obj(param); c.momento = 'noche'; break;
    case 21: c.movimiento = mapa.movimientos[param] ?? `movimiento-${param}`; break;
    case 22: c.especie_en_equipo = idEsp(param); break;
    case 23: c.nivel_minimo = param; c.genero = 'macho'; break;
    case 24: c.nivel_minimo = param; c.genero = 'hembra'; break;
    case 25: c.detalle = 'en un lugar con campo magnético'; break;
    case 26: c.cerca_de_roca = true; c.detalle = 'roca musgo'; break;
    case 27: c.cerca_de_roca = true; c.detalle = 'roca hielo'; break;
    default: metodo = 'otro'; c.detalle = `método ${met} (parámetro ${param})`;
  }
  return { metodo, condiciones: c };
}

/**
 * Extrae un paquete completo de una ROM de Negro/Blanco.
 * @param leer  función (offset, longitud) -> Promise<Uint8Array>
 * @param mapa  public/mapas/gen5.json
 * @param oficial paquete oficial resuelto de Negro/Blanco (para tabla de tipos, naturalezas y lista de MT, que no se leen de la ROM)
 */
export async function leerRomBW(leer, mapa, oficial, { id, nombre } = {}) {
  const rom = await abrirNDS(leer);
  const base = rom.codigo.slice(0, 3);
  if (!CODIGOS_BW[base]) throw new Error(`Esta ROM (${rom.codigo}) no es de Pokémon Negro o Blanco. Por ahora solo se admiten esos juegos base.`);
  const avisos = [];
  const txt = narc(await rom.archivo('a/0/0/2'));
  const texto = i => textosGen5(txt[i]);
  const nEsp = texto(T.especies), nMov = texto(T.movimientos), dMov = texto(T.descMov);
  const nHab = texto(T.habilidades), dHab = texto(T.descHab), nObj = texto(T.objetos), dObj = texto(T.descObj), nTip = texto(T.tipos);
  const personal = narc(await rom.archivo('a/0/1/6'));
  const aprend = narc(await rom.archivo('a/0/1/8'));
  const evos = narc(await rom.archivo('a/0/1/9'));
  const movs = narc(await rom.archivo('a/0/2/1'));
  let huevos = [];
  try { huevos = narc(await rom.archivo('a/1/2/3')); } catch { avisos.push('No se encontraron los movimientos huevo en la ROM.'); }

  const idEsp = n => mapa.especies[n] ?? `especie-${n}`;
  const idMov = n => mapa.movimientos[n] ?? `movimiento-${n}`;
  const idHab = n => mapa.habilidades[n] ?? `habilidad-${n}`;
  const idTipo = n => mapa.tipos[n] ?? `tipo-${n}`;
  const limpio = s => (s ?? '').replace(/\n/g, ' ').trim();

  const tipos = mapa.tipos.map((tid, i) => ({ id: tid, nombre: nTip[i] || tid }));

  const movimientos = [];
  for (let n = 1; n < movs.length && n < nMov.length; n++) {
    const m = movs[n];
    if (m.length < 12) continue;
    const prec = m[4], estado = u16(m, 8), prob = m[10];
    movimientos.push({
      id: idMov(n), nombre: nMov[n] || idMov(n), tipo: idTipo(m[0]), categoria: CLASE[m[2]] ?? null,
      potencia: m[3] > 1 ? m[3] : null, /* 1 = daño fijo o fulminante */ precision: prec > 100 || prec === 0 ? null : prec, pp: m[5], prioridad: (m[6] << 24) >> 24,
      efecto: ESTADO[estado] ? { codigo: ESTADO[estado], probabilidad: prob || (m[2] === 0 ? 100 : null) }
        : m[15] ? { codigo: 'amedrentar', probabilidad: m[15] } : null,
      descripcion: limpio(dMov[n]), descripcion_de: null, descripcion_cambio: false,
    });
  }
  const movIds = new Set(movimientos.map(m => m.id));

  // Lista de MT/MO: se lee del código del juego (ARM9). En la tabla van MT01-92, MO01-06 y MT93-95;
  // en los bits de compatibilidad de cada especie el orden es MT01-95 y luego MO01-06.
  let listaMaq = null;
  try {
    const a9 = await rom.arm9();
    const mo = [15, 19, 57, 70, 127, 291];
    for (let k = 184; k + 18 <= a9.length; k += 2) {
      if (mo.every((m, i) => u16(a9, k + i * 2) === m)) {
        const mt = [...Array(92)].map((_, i) => u16(a9, k - 184 + i * 2)).concat([0, 1, 2].map(i => u16(a9, k + 12 + i * 2)));
        if (mt.every(m => m > 0 && m < movs.length)) {
          listaMaq = [...mt.map((m, i) => ({ id: `tm${String(i + 1).padStart(2, '0')}`, nombre: `MT${String(i + 1).padStart(2, '0')}`, movimiento: idMov(m) })),
            ...mo.map((m, i) => ({ id: `hm${String(i + 1).padStart(2, '0')}`, nombre: `MO${String(i + 1).padStart(2, '0')}`, movimiento: idMov(m) }))];
        }
        break;
      }
    }
  } catch { /* se usa la lista oficial */ }
  if (!listaMaq) {
    avisos.push('No se pudo leer la lista de MT de la ROM: se usa la de Negro/Blanco oficial.');
    listaMaq = [...oficial.maquinas].sort((a, b) => (a.id.startsWith('hm') - b.id.startsWith('hm')) || a.id.localeCompare(b.id, 'en', { numeric: true }));
  }

  const movsHuevo = i => {
    const h = huevos[i];
    if (!h || h.length < 2) return [];
    const k = u16(h, 0), out = [];
    for (let j = 0; j < k && 2 + j * 2 + 1 < h.length; j++) out.push(idMov(u16(h, 2 + j * 2)));
    return [...new Set(out)].filter(x => movIds.has(x)).sort();
  };
  const especies = [];
  const formasOficiales = base => oficial.especies.filter(e => e.forma_de === base && e.tipo_forma !== 'mega' && e.tipo_forma !== 'gigamax');
  for (let n = 1; n <= 649 && n < personal.length; n++) {
    const pb = personal[n];
    if (pb.length < 0x38) continue;
    const fo = u16(pb, 0x1c), nf = pb[0x20];
    const ofi = formasOficiales(idEsp(n));
    // Forma 0 = especie base; formas 1..nf-1 en personal[fo + f - 1]
    for (let f = 0; f < (fo && nf > 1 ? nf : 1); f++) {
    const idx = f === 0 ? n : fo + f - 1;
    const p = personal[idx];
    if (!p || p.length < 0x38) continue;
    const idF = f === 0 ? idEsp(n) : (ofi.length === nf - 1 ? ofi[f - 1].id : `${idEsp(n)}-forma-${f}`);
    const nomF = f === 0 ? (nEsp[n] || idEsp(n)) : (ofi.length === nf - 1 ? ofi[f - 1].nombre : `${nEsp[n] || idEsp(n)} (forma ${f})`);
    const habs = [p[0x18], p[0x19], p[0x1a]];
    const habilidades = [];
    if (habs[0]) habilidades.push({ id: idHab(habs[0]), oculta: false });
    if (habs[1] && habs[1] !== habs[0]) habilidades.push({ id: idHab(habs[1]), oculta: false });
    // La habilidad oculta se conserva aunque coincida con otra (en hacks como Blaze Black el 2.º hueco suele ser la oculta)
    if (habs[2]) habilidades.push({ id: idHab(habs[2]), oculta: true });
    const tiposE = p[6] === p[7] ? [idTipo(p[6])] : [idTipo(p[6]), idTipo(p[7])];
    const nivel = [];
    const a = aprend[idx] ?? new Uint8Array();
    for (let o = 0; o + 3 < a.length; o += 4) {
      const mv = u16(a, o), lv = u16(a, o + 2);
      if (mv === 0xffff) break;
      nivel.push([lv, idMov(mv)]);
    }
    const maquinas = [];
    for (let b = 0; b < listaMaq.length; b++) if (p[0x28 + (b >> 3)] & (1 << (b & 7))) maquinas.push(listaMaq[b].movimiento);
    const evoluciones = [];
    const e = evos[idx] ?? new Uint8Array();
    for (let o = 0; o + 5 < e.length; o += 6) {
      const met = u16(e, o), param = u16(e, o + 2), dest = u16(e, o + 4);
      if (!met || !dest) continue;
      evoluciones.push({ a: idEsp(dest), ...evolucion(met, param, mapa, idEsp) });
    }
    const g = p[0x12];
    const ent = {
      id: idF, numero: n, nombre: nomF, tipos: tiposE,
      stats: { ps: p[0], ataque: p[1], defensa: p[2], at_esp: p[4], def_esp: p[5], velocidad: p[3] },
      habilidades, crecimiento: CRECIMIENTO[p[0x15]] ?? 'medio', ratio_captura: p[8], ratio_hembra: g in GENERO ? GENERO[g] : g / 254,
      evoluciones, aprendizaje: { nivel, maquinas: [...new Set(maquinas)].filter(x => movIds.has(x)).sort(), huevo: movsHuevo(n), tutor: [] },
    };
    if (f > 0) Object.assign(ent, { forma_de: idEsp(n), tipo_forma: 'alternativa', requiere_objeto: null, indice_forma: f });
    if (MOV_FORMA[idF] && movIds.has(MOV_FORMA[idF])) ent.aprendizaje.tutor = [MOV_FORMA[idF]];
    especies.push(ent);
    }
  }

  const habilidades = [];
  for (let n = 1; n < nHab.length; n++) habilidades.push({ id: idHab(n), nombre: nHab[n] || idHab(n), descripcion: limpio(dHab[n]), descripcion_de: null, descripcion_cambio: false });

  const objetos = [];
  for (const [k, oid] of Object.entries(mapa.objetos)) {
    const i = Number(k);
    if (!nObj[i] || nObj[i] === '???') continue;
    objetos.push({ id: oid, nombre: nObj[i], categoria: oficial.objetos.find(o => o.id === oid)?.categoria ?? null, descripcion: limpio(dObj[i]), descripcion_de: null, descripcion_cambio: false });
  }

  avisos.push('Tabla de tipos y naturalezas tomadas de Negro/Blanco oficial (no se leen de la ROM).');
  avisos.push('Negro/Blanco no tiene tutores de movimientos generales (solo los especiales de los iniciales y de Kyurem/Keldeo/Meloetta); no se incluyen.');
  avisos.push('Formas alternativas: se leen de la ROM; sus nombres se toman del juego oficial cuando el número de formas coincide.');

  return {
    paquete: {
      manifiesto: { id: id ?? `rom-${rom.codigo.toLowerCase()}`, nombre: nombre ?? `ROM ${rom.titulo} (${rom.codigo})`, version: '0.1.0', formato: '0.5', extiende: null,
        autor: 'Extraído de la ROM del usuario', comparar_con: 'negro-blanco', notas: avisos.join(' ') },
      reglas: structuredClone(oficial.reglas),
      tipos, tabla_tipos: structuredClone(oficial.tabla_tipos),
      especies, movimientos, habilidades,
      naturalezas: structuredClone(oficial.naturalezas), objetos, maquinas: listaMaq.filter(m => movIds.has(m.movimiento)),
    },
    info: { titulo: rom.titulo, codigo: rom.codigo, juego: CODIGOS_BW[base] },
    avisos,
  };
}
