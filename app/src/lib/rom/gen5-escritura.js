// Escritura de cambios en ROMs (3.ª: Rojo Fuego/Verde Hoja, Esmeralda; 4.ª: Platino, HeartGold/SoulSilver;
// 5.ª: Negro/Blanco, Negro 2/Blanco 2) y sus hacks.
// Compara el paquete editado con el paquete leído de esa misma ROM y solo toca lo que cambia:
// el resto de bytes queda igual que en la ROM original.

import { conCombateReal } from '../mejoras.js';
import { escribirMasiva, OV_MAPA5, OV_MAPA5B } from './masiva5.js';
import { CLAROS5, RUTA_CLAROS5, escribirClaro5 } from './claros5.js'; // v1.96
import { escribirRegalos5 } from './regalos5.js'; // v1.86
import { abrirTextos5, anchos5 } from './textos5.js'; // v1.86
import { dibujarEleccion5, RUTA_ELECCION5, RUTA_SPRITES5 } from './eleccion5.js'; // v1.86
import { RUTA_VECINOS5, escribirBosque5 } from './vecinos5.js'; // v1.95
import { escribirObjetos5 } from './objetos5.js'; // v1.86
import { escribirMT5 } from './mt5.js'; // v1.86
import { narc } from './nds.js';
import { construirNARC, romEditable, w16 } from './nds-escritura.js';
import { familia, esPerla, esBlanco, esBlanco2 } from './gen5.js';
import { abrirGBA, almacenGBA, leerSalvajes3, ranurasSalvajes3, codificarTexto3 } from './gba.js';
import { escribirRegalos3 } from './regalos3.js';
import { escribirRegalos4 } from './regalos4.js'; // v1.53
import { escribirTutores4, escribirTutoresHG, escribirMT4, RUTA_TUTORES_HG } from './tutores4.js'; // v1.55; v1.75
import { escribirRegalosHG } from './regalos-hg.js'; // v1.75
import { escribirObjetos4 } from './objetos4.js'; // v1.54
import { escribirParches4, escribirNivel4, taparExperiencia4, sinBucleTrofeo, sinEquipo4, torreHG, JUEGO4 } from './parches4.js'; // v1.59
import { codigoNDS } from './codigo-nds.js';
import { localizarTutores3, escribirTutores3 } from './tutores3.js';
import { escribirFrente3 } from './frente3.js';
import { escribirFrente4, RUTAS_FRENTE4, conMetro } from './frente4.js'; // v1.62
import { RUTAS_PWT5 } from './pwt5.js'; // v2.00
import { escribirTorre3 } from './torre3.js';
import { escribirParches3, obedecenSinEvento3 } from './parches3.js';
import { escribirRegalos5B, RUTA_ELECCION5B } from './regalos5b.js'; // v1.97
import { RUTA_TIENDAS2, RUTA_CUENTAS2 } from './tiendas5b.js';
import { escribirTutores5 } from './tutores5.js';
import { escribirParches5, escribirNivel5, RUTA_OBJETOS5, pocosPokemon5, claseCambiada5, hierbaOscura5, combateOriginal5, combateOriginal5B, OV5, OV5B, BW, B2 } from './parches5.js'; // v1.88
import { localizarMochila3, escribirMochila3 } from './mochila3.js';
import { localizarDobles3, escribirDobles3 } from './dobles3.js';
import { escribirNivel3, leerNivel3, escribirGuarderia3 } from './nivel3.js';
import { escribirCategorias3, leerCategorias3 } from './categorias3.js';
import { calcularHitos, hitosParaRom } from '../nivelmax.js';
import { escribirNombres5, BANCOS_B2 } from './nombres5.js'; // v1.87
import { escribirNombres4 } from './nombres4.js';
import { escribirEncuentros4, especiesErrantes4, distinguirErrantes4, RUTA_TRATOS4 } from './encuentros4.js';
import { escribirEncuentros5, dibujante5, especiesErrantes5, distinguirErrantes5, RUTA_TRATOS5, RUTA_DIBUJOS5, RUTA_MODELOS5, RUTA_ICONOS5, OV_CAMPO5 } from './encuentros5.js'; // v1.87
import { escribirEncuentros5B, RUTA_TRATOS5B, RUTA_DIBUJOS5B, RUTA_MODELOS5B, ICONO5B, PROPIOS5B, HUECO_ZORUA } from './encuentros5b.js'; // v1.98
import { escribirEncuentrosHG, especiesErrantesHG, distinguirErrantesHG, RUTA_TRATOS_HG } from './encuentros-hg.js'; // v1.76
import { escribirEncuentros3, escribirCasino3, escribirIntercambios3 } from './encuentros3.js';
import { escribirObjetos3 } from './objetos3.js';
import { escribirGB } from './gb.js';
import { escribirEquipo, tamMiembro } from './equipos.js';
import { escribirZona5, escribirZona4, escribirSueltos4, RUTA_SUELTOS4, SUELTOS4, escribirSueltosHG, RUTAS_HG } from './zonas.js';

const CRECIMIENTO = ['medio', 'erratico', 'fluctuante', 'parabolico', 'rapido', 'lento'];
const CLASE = ['estado', 'fisico', 'especial'], CLASE4 = ['fisico', 'especial', 'estado'];
const GENERO = { 0: 0, 31: 0.125, 63: 0.25, 127: 0.5, 191: 0.75, 225: 0.875, 254: 1 };
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const invertir = m => { const r = new Map(); for (const [k, v] of Object.entries(m ?? {})) if (v && !r.has(v)) r.set(v, +k); return r; };
const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const tope = (m, min) => Math.max(min, ...Object.keys(m ?? {}).map(Number).map(k => k + 1));

/**
 * @param buffer ArrayBuffer con la ROM original (se modifica)
 * @param base paquete leído de esa ROM (sin editar)
 * @param editado paquete resuelto con los cambios
 * @returns { rom: Uint8Array, cambios: string[], noAplicados: string[] }
 */
export function escribirGen5(buffer, base, editado) {
  if (editado.reglas?.parches_gba?.sinTriples || editado.reglas?.parches_gba?.sinDobles) editado = { ...editado, entrenadores: conCombateReal(editado.entrenadores, base.entrenadores, editado.reglas, base.reglas) }; // v1.90
  if (['amarillo', 'rojo-azul', 'cristal', 'oro-plata'].includes(base.manifiesto.juego_base)) return escribirGB(buffer, base, editado);
  const F = familia(base.manifiesto.juego_base, base.manifiesto.codigo_juego), sinnoh = ['pt', 'dp'].includes(base.manifiesto.juego_base); // v1.65
  const hgss = base.manifiesto.juego_base === 'hgss', bw = base.manifiesto.juego_base === 'bw', b2w2 = base.manifiesto.juego_base === 'b2w2'; // v1.74; v1.86; v1.96
  const SOUL = hgss && /^IPG/i.test(base.manifiesto.codigo_juego ?? '');
  if (!F) throw new Error('Este juego base todavía no se puede escribir.');
  const g4 = F.gen <= 4, g3 = F.gen === 3, rutaEnt = F.entrenadores;
  // Almacén: listas de registros por clave y forma de devolverlas a la ROM (NARC en DS, tablas en GBA)
  let A;
  const G3 = g3 ? abrirGBA(new Uint8Array(buffer)) : null;
  const nombresEsp4 = [], nombresMov4 = []; // v1.58
  // v1.11: nombres de especie tal como están en la ROM antes de escribir nada (para encontrar el menú del Casino)
  const nombres3 = G3 && G3.o.nombresEsp >= 0 ? G3.datos.slice(G3.o.nombresEsp, G3.o.nombresEsp + 11 * 450) : null;
  const nombre3De = i => { if (!nombres3) return null; const r = []; for (let k = 0; k < 11 && nombres3[i * 11 + k] !== 0xff; k++) r.push(nombres3[i * 11 + k]); return r.length ? r : null; };
  if (g3) A = almacenGBA(G3, base.manifiesto.lectura?.tmCompat ?? -1);
  else {
    const R = romEditable(buffer), crudos = {};
    let codigo = null;
    A = {
      lista: ruta => { crudos[ruta] = R.leer(ruta); return narc(crudos[ruta]).map(x => x.slice()); },
      guardar: (ruta, lista) => R.escribir(ruta, construirNARC(crudos[ruta], lista)),
      leer: ruta => R.leer(ruta), escribir: (ruta, d) => R.escribir(ruta, d),
      codigo: () => (codigo ??= Object.assign(codigoNDS(R), { juego: base.manifiesto.juego_base })),
      cerrarCodigo: () => codigo?.cerrar(),
      resultado: () => ({ rom: R.rom, paginas: R.paginas, movidos: R.movidos }),
    };
  }
  const cambios = [], noAplicados = [];
  const ij = base.indices_juego ?? {};
  const iMov = invertir(ij.movimientos), iHab = invertir(ij.habilidades), iObj = invertir(ij.objetos), iTipo = invertir(ij.tipos), iEsp = invertir(ij.especies);
  const bEsp = new Map(base.especies.map(e => [e.id, e])), bMov = new Map(base.movimientos.map(m => [m.id, m]));

  const rutas = { personal: F.personal, nivel: F.aprend, evo: F.evos, mov: F.movs };
  const archivos = Object.fromEntries(Object.entries(rutas).map(([k, r]) => [k, A.lista(r)]));
  const tocado = new Set();

  const idx = (mapa, id, que) => { const i = mapa.get(id); if (i == null) throw new Error(`${que} «${id}» no existe en la ROM`); return i; };

  // ---- v1.12: qué enseña cada MT en 3.ª gen (tabla de 58 u16; las MO no se tocan). La compatibilidad de las especies se
  // escribe con la lista nueva (mismas posiciones de bit)
  const mtsCambian = (g3 || sinnoh || hgss || bw || b2w2) && !igual((editado.maquinas ?? []).map(m => [m.id, m.movimiento]), (base.maquinas ?? []).map(m => [m.id, m.movimiento]));
  const listaMaqE = mtsCambian ? editado.maquinas.map(m => ({ ...m, bit: m.bit ?? base.maquinas.find(x => x.id === m.id)?.bit })) : base.maquinas;
  if (mtsCambian && g3) {
    for (const m of editado.maquinas) {
      const b0 = base.maquinas.find(x => x.id === m.id);
      if (!b0 || b0.movimiento === m.movimiento) continue;
      try {
        if (!/^tm/.test(m.id) || !(b0.bit < 50)) throw new Error('las MO no se pueden cambiar');
        if (G3.o.mt < 0) throw new Error('no se encontró la tabla de MT');
        const v = idx(iMov, m.movimiento, 'El movimiento');
        A.poner(G3.o.mt + b0.bit * 2, [v & 255, v >> 8]);
        cambios.push(`${m.nombre}: ${b0.movimiento} → ${m.movimiento}`);
      } catch (err) { noAplicados.push(`${m.nombre}: ${err.message}.`); }
    }
  }

  // ---- Pokémon
  for (const e of editado.especies) {
    const o = bEsp.get(e.id);
    if (!o) { noAplicados.push(`${e.nombre}: es un Pokémon nuevo; todavía no se pueden añadir especies a la ROM.`); continue; }
    const n = o.indice_personal ?? o.indice_juego;
    const p = archivos.personal[n];
    if (!p) { noAplicados.push(`${e.nombre}: no se encontraron sus datos en la ROM.`); continue; }
    const hechos = [];
    try {
      if (!igual(e.stats, o.stats)) {
        const orden = ['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'];
        for (const [k, s] of orden.entries()) { const v = e.stats[s]; if (!(v >= 1 && v <= 255)) throw new Error(`estadística ${s} fuera de rango (1-255)`); p[k] = v; }
        hechos.push('estadísticas');
      }
      if (!igual(e.tipos, o.tipos)) {
        p[6] = idx(iTipo, e.tipos[0], 'El tipo'); p[7] = idx(iTipo, e.tipos[1] ?? e.tipos[0], 'El tipo');
        hechos.push('tipos');
      }
      if (e.ciclos_huevo != null && e.ciclos_huevo !== o.ciclos_huevo) { // v1.28
        const v = e.ciclos_huevo; if (!(Number.isInteger(v) && v >= 1 && v <= 255)) throw new Error('ciclos de huevo fuera de rango (1-255)');
        p[F.p.genero + 1] = v; hechos.push(`ciclos de huevo (${o.ciclos_huevo ?? '?'} → ${v})`);
      }
      if (e.ratio_captura !== o.ratio_captura) { if (!(e.ratio_captura >= 0 && e.ratio_captura <= 255)) throw new Error('ratio de captura fuera de rango (0-255)'); p[8] = e.ratio_captura; hechos.push('ratio de captura'); }
      if (g3 && o.objetos_salvaje && !igual(e.objetos_salvaje ?? null, o.objetos_salvaje)) { // v1.06
        const os = e.objetos_salvaje ?? {};
        const v1 = os.comun ? idx(iObj, os.comun, 'El objeto') : 0, v2 = os.raro ? idx(iObj, os.raro, 'El objeto') : 0;
        p[12] = v1 & 255; p[13] = v1 >> 8; p[14] = v2 & 255; p[15] = v2 >> 8; hechos.push('objetos que lleva');
      }
      if (e.ratio_hembra !== o.ratio_hembra) {
        const r = e.ratio_hembra;
        const k = r == null ? 255 : Object.entries(GENERO).find(([, v]) => v === r)?.[0] ?? Math.min(253, Math.max(1, Math.round(r * 254)));
        p[F.p.genero] = +k; hechos.push('género');
      }
      if (e.crecimiento !== o.crecimiento) { const k = CRECIMIENTO.indexOf(e.crecimiento); if (k < 0) throw new Error('crecimiento desconocido'); p[F.p.crecimiento] = k; hechos.push('crecimiento'); }
      const clvH = x => (x.habilidades ?? []).map(h => h.id + (h.oculta ? '*' : '')).join(',');
      if (clvH(e) !== clvH(o)) {
        const nor = e.habilidades.filter(h => !h.oculta), oc = e.habilidades.find(h => h.oculta);
        // En hacks con habilidades ampliadas (Boundless Black 2) el byte alto va en lectura.hab_altas
        const altas = base.manifiesto.lectura?.hab_altas ?? null;
        const hx = id => { const i = idx(iHab, id, 'La habilidad'); if (i > (altas ? 0xffff : 255)) throw new Error(`la habilidad ${id} tiene un número mayor de 255 y no cabe en los datos del Pokémon`); return i; };
        if (!nor.length) throw new Error('necesita al menos una habilidad normal');
        if (nor.length > 2) throw new Error('como máximo dos habilidades normales');
        if (g3) for (const h of nor) if (idx(iHab, h.id, 'La habilidad') > 77) throw new Error(`la habilidad ${h.id} no existe en la 3.ª generación`);
        const [h1, h2, h3] = F.p.habs;
        const pon = (o, k, v) => { p[o] = v & 255; if (altas) p[altas[k]] = v >> 8; };
        const v1 = hx(nor[0].id);
        const v2 = nor[1] ? hx(nor[1].id) : (p[h2] === 0 && !(altas && p[altas[1]]) ? 0 : v1);
        pon(h1, 0, v1); pon(h2, 1, v2);
        if (h3 != null) pon(h3, 2, oc ? hx(oc.id) : 0);
        else if (oc) throw new Error('las habilidades ocultas no existen antes de la 5.ª generación');
        hechos.push('habilidades');
      }
      const mq = x => [...(x.aprendizaje?.maquinas ?? [])].sort();
      // v1.51: si cambia lo que enseña alguna MT, se comparan las posiciones y no los nombres: al intercambiar dos MT, un Pokémon que
      // aprende solo una de ellas tiene la misma lista de movimientos pero en otra MT (antes se quedaba con la posición vieja)
      const posMT = (x, l) => { const s = new Set(x.aprendizaje?.maquinas ?? []); return l.filter(m => s.has(m.movimiento)).map(m => m.id); };
      if (!igual(mq(e), mq(o)) || (mtsCambian && !igual(posMT(e, listaMaqE), posMT(o, base.maquinas)))) {
        const quiere = new Set(e.aprendizaje?.maquinas ?? []);
        const enLista = new Set(listaMaqE.map(m => m.movimiento));
        for (const m of quiere) if (!enLista.has(m)) throw new Error(`${m} no se enseña con ninguna MT/MO de este juego`);
        for (const m of listaMaqE) {
          if (m.bit == null) throw new Error('la lista de MT de esta ROM no tiene posiciones; vuelve a leer la ROM');
          const byte = F.p.mt + (m.bit >> 3), bit = 1 << (m.bit & 7);
          if (quiere.has(m.movimiento)) p[byte] |= bit; else p[byte] &= ~bit;
        }
        hechos.push('compatibilidad con MT');
      }
      // Movimientos por nivel
      if (!igual(e.aprendizaje?.nivel ?? [], o.aprendizaje?.nivel ?? [])) {
        const lista = [...e.aprendizaje.nivel].sort((a, b) => a[0] - b[0]);
        for (const [lv] of lista) if (!(lv >= 0 && lv <= 100)) throw new Error(`nivel ${lv} fuera de rango`);
        let d;
        if (g4) {
          // 4.ª gen: (nivel << 9) | movimiento, fin 0xFFFF, relleno hasta múltiplo de 4
          d = new Uint8Array(((lista.length + 1) * 2 + 3) & ~3);
          lista.forEach(([lv, mv], i) => { const x = idx(iMov, mv, 'El movimiento'); if (x > 511) throw new Error(`${mv} no cabe en los datos de 4.ª gen`); w16(d, i * 2, (lv << 9) | x); });
          w16(d, lista.length * 2, 0xffff);
        } else {
          d = new Uint8Array(lista.length * 4 + 4).fill(0xff);
          lista.forEach(([lv, mv], i) => { w16(d, i * 4, idx(iMov, mv, 'El movimiento')); w16(d, i * 4 + 2, lv); });
        }
        archivos.nivel[n] = d; tocado.add('nivel');
        hechos.push('movimientos por nivel');
      }
      // Evoluciones (las que no cambian conservan sus bytes originales)
      const clvE = v => JSON.stringify([v.a, v.metodo, v.condiciones ?? {}]);
      if (!igual((e.evoluciones ?? []).map(clvE), (o.evoluciones ?? []).map(clvE))) {
        const orig = new Map();
        const ev0 = archivos.evo[n];
        // Emparejar las evoluciones originales con sus bytes, en el mismo orden en que se leyeron
        let j = 0;
        for (let k = 0; k + 5 < ev0.length && j < (o.evoluciones ?? []).length; k += 6) {
          const met = u16(ev0, k), dest = u16(ev0, k + 4);
          if (!met || !dest) continue;
          const v = o.evoluciones[j];
          if (v && iEsp.get(v.a) === dest) { orig.set(clvE(v), ev0.slice(k, k + 6)); j++; }
        }
        const nuevas = e.evoluciones ?? [];
        const maxEvo = g3 ? 5 : 7;
        if (nuevas.length > maxEvo) throw new Error(`como máximo ${maxEvo} evoluciones`);
        const d = new Uint8Array(ev0.length || 42);
        nuevas.forEach((v, i) => d.set(orig.get(clvE(v)) ?? codificarEvo(v, { iEsp, iObj, iMov }, F.gen), i * 6));
        archivos.evo[n] = d; tocado.add('evo');
        hechos.push('evoluciones');
      }
    } catch (err) { noAplicados.push(`${e.nombre}: ${err.message}.`); continue; }
    if (hechos.length) { tocado.add('personal'); cambios.push(`${e.nombre}: ${hechos.join(', ')}`); }
    if (e.nombre !== o.nombre) {
      if (g3 && G3.o.nombresEsp >= 0) { try { nombre3(G3.o.nombresEsp, 11, idx(iEsp, e.id, 'El Pokémon'), e.nombre); cambios.push(`${o.nombre} → ${e.nombre}: nombre`); } catch (err) { noAplicados.push(`${e.nombre}: ${err.message}.`); } }
      else if (sinnoh || hgss || bw || b2w2) nombresEsp4.push({ n: idx(iEsp, e.id, 'El Pokémon'), antes: o.nombre, nombre: e.nombre }); // v1.58
      else noAplicados.push(`${e.nombre}: el cambio de nombre todavía no se escribe en la ROM.`);
    }
  }
  for (const o of base.especies) if (!editado.especies.some(e => e.id === o.id)) noAplicados.push(`${o.nombre}: eliminar Pokémon no se aplica a la ROM (sigue en el juego).`);

  // v1.06: en 3.ª gen el nombre se escribe en su tabla (11 bytes por especie, 13 por movimiento; 0xFF al final)
  function nombre3(ini, tam, k, nombre) {
    const b = codificarTexto3(nombre);
    if (!nombre.trim() || b.length > tam - 1) throw new Error(`el nombre debe tener entre 1 y ${tam - 1} letras`);
    if ([...nombre].some(c => b[[...nombre].indexOf(c)] === 0 && c !== ' ')) throw new Error('el nombre tiene letras que el juego no puede escribir');
    A.poner(ini + k * tam, [...b, ...Array(tam - b.length).fill(0xff)]);
  }

  // ---- Movimientos
  // v1.24: división física/especial en Rojo Fuego / Verde Hoja (byte 10 de cada movimiento: 0 físico, 10 especial)
  const divisionG3 = g3 && ['frlg', 'e', 'rs'].includes(base.manifiesto.juego_base) && editado.reglas?.categoria_dano === 'por_movimiento'; // v1.33: Esmeralda
  // Sin categoría en el tipo (paquetes de Rojo Fuego leídos de la ROM) un movimiento sin categoría fija cuenta como físico,
  // igual que en la pantalla Físico/Especial (así quedaron los hacks ya hechos). v1.33: Esmeralda trae la categoría en cada tipo.
  const catTipoG3 = new Map((base.tipos ?? []).map(t => [t.id, t.categoria]));
  const pseudoG3 = m => ((m.categoria === 'fisico' || m.categoria === 'especial' ? m.categoria : catTipoG3.get(m.tipo)) === 'especial' ? 10 : 0);
  for (const m of editado.movimientos) {
    const o = bMov.get(m.id);
    if (!o) { noAplicados.push(`${m.nombre}: es un movimiento nuevo; todavía no se pueden añadir movimientos a la ROM.`); continue; }
    const n = iMov.get(m.id), d = archivos.mov[n];
    if (n == null || !d) { noAplicados.push(`${m.nombre}: no se encontraron sus datos en la ROM.`); continue; }
    const hechos = [];
    try {
      // Posiciones: 5.ª gen tipo 0, clase 2, potencia 3, precisión 4, PP 5, prioridad 6; 4.ª gen clase 2, potencia 3, tipo 4, precisión 5, PP 6, prioridad 10
      const O = g3 ? { tipo: 2, clase: null, pot: 1, prec: 3, pp: 4, prio: 7 } : g4 ? { tipo: 4, clase: 2, pot: 3, prec: 5, pp: 6, prio: 10 } : { tipo: 0, clase: 2, pot: 3, prec: 4, pp: 5, prio: 6 };
      if (m.tipo !== o.tipo) { d[O.tipo] = idx(iTipo, m.tipo, 'El tipo'); hechos.push('tipo'); }
      if (divisionG3) { const v = pseudoG3(m); if (d[10] !== v) { d[10] = v; if (m.categoria !== o.categoria) hechos.push('categoría'); } }
      else if (m.categoria !== o.categoria && g3) noAplicados.push(`${m.nombre}: en Rojo Fuego y Verde Hoja la categoría (física o especial) depende del tipo; para elegirla, activa Físico/Especial.`);
      else if (m.categoria !== o.categoria) { const k = (g4 ? CLASE4 : CLASE).indexOf(m.categoria); if (k < 0) throw new Error('categoría desconocida'); d[O.clase] = k; hechos.push('categoría'); }
      if (m.potencia !== o.potencia) { if (m.potencia != null && !(m.potencia >= 1 && m.potencia <= 255)) throw new Error('potencia fuera de rango (1-255)'); d[O.pot] = m.potencia ?? 0; hechos.push('potencia'); }
      if (m.precision !== o.precision) { if (m.precision != null && !(m.precision >= 1 && m.precision <= 100)) throw new Error('precisión fuera de rango (1-100)'); d[O.prec] = m.precision ?? (g4 ? 0 : 101); hechos.push('precisión'); }
      if (m.pp !== o.pp) { if (!(m.pp >= 1 && m.pp <= 64)) throw new Error('PP fuera de rango (1-64)'); d[O.pp] = m.pp; hechos.push('PP'); }
      // v1.06: probabilidad del efecto en 3.ª gen (byte 5), solo si la ROM ya tenía una (efectos con probabilidad)
      if (g3 && m.efecto?.probabilidad !== o.efecto?.probabilidad && typeof o.efecto?.probabilidad === 'number' && d[5] > 0) { const pr = m.efecto?.probabilidad; if (!(pr >= 1 && pr <= 100)) throw new Error('probabilidad del efecto fuera de rango (1-100)'); d[5] = pr; hechos.push('probabilidad del efecto'); }
      if (m.prioridad !== o.prioridad) { if (!(m.prioridad >= -7 && m.prioridad <= 7)) throw new Error('prioridad fuera de rango (-7 a 7)'); d[O.prio] = m.prioridad & 255; hechos.push('prioridad'); }
    } catch (err) { noAplicados.push(`${m.nombre}: ${err.message}.`); continue; }
    if (!igual(m.efecto ?? null, o.efecto ?? null) && !(g3 && hechos.includes('probabilidad del efecto') && igual({ ...m.efecto, probabilidad: 0 }, { ...o.efecto, probabilidad: 0 }))) noAplicados.push(`${m.nombre}: el efecto secundario todavía no se escribe en la ROM.`);
    if (g3 && m.nombre !== o.nombre && G3.o.nombresMov >= 0) { try { nombre3(G3.o.nombresMov, 13, idx(iMov, m.id, 'El movimiento'), m.nombre); cambios.push(`${o.nombre} → ${m.nombre}: nombre`); } catch (err) { noAplicados.push(`${m.nombre}: ${err.message}.`); } }
    const nom4 = sinnoh || hgss || bw || b2w2; // v1.58; v1.76
    if (nom4 && m.nombre !== o.nombre) nombresMov4.push({ n: idx(iMov, m.id, 'El movimiento'), antes: o.nombre, nombre: m.nombre });
    if ((!g3 && !nom4 && m.nombre !== o.nombre) || m.descripcion !== o.descripcion) noAplicados.push(`${m.nombre}: ${g3 || nom4 ? 'la descripción todavía no se escribe' : 'el nombre y la descripción todavía no se escriben'} en la ROM.`);
    if (hechos.length) { tocado.add('mov'); cambios.push(`${m.nombre}: ${hechos.join(', ')}`); }
  }

  // v1.85: 5.ª gen. Al cambiar de Pokémon, la habilidad (bits 4-5: 1.ª, 2.ª u oculta) y el sexo (bits 0-1) que pide el entrenador solo se
  // conservan si el nuevo los tiene; si no, su 1.ª habilidad y el sexo que toque
  const extra5 = (x, e) => {
    const h = x >> 4 & 3, l = e.habilidades ?? [], hay = h < 2 || (h === 2 ? l.filter(y => !y.oculta).length > 1 : l.some(y => y.oculta));
    return (hay ? h : 1) << 4 | (x & 0xcc);
  };
  // ---- Entrenadores: tipo de combate
  const COMBATE = ['individual', 'doble', 'triple', 'rotatorio'], MIN = { individual: 1, doble: 2, triple: 3, rotatorio: 3 };
  const bEnt = new Map((base.entrenadores ?? []).map(t => [t.id, t]));
  let datosEnt = null, equipos = null;
  for (const t of editado.entrenadores ?? []) {
    const o = bEnt.get(t.id);
    if (!o) { noAplicados.push(`${t.nombre}: es un entrenador nuevo; todavía no se pueden añadir entrenadores.`); continue; }
    // Equipo
    const eqCambia = t.equipo && o.equipo && (!igual(t.equipo, o.equipo) || t.con_objetos !== o.con_objetos || t.con_movimientos !== o.con_movimientos);
    let nuevoN = o.n_pokemon;
    if (eqCambia) {
      try {
        if (!t.equipo.length || t.equipo.length > 6) throw new Error('el equipo debe tener entre 1 y 6 Pokémon');
        const esp0 = new Map(editado.especies.map(e => [e.id, e]));
        const miembros = t.equipo.map((m, j) => {
          if (!(m.nivel >= 1 && m.nivel <= 100)) throw new Error(`nivel ${m.nivel} fuera de rango (1-100)`);
          const e = esp0.get(m.especie) ?? bEsp.get(m.especie);
          if (!e) throw new Error(`el Pokémon ${m.especie} no existe en el juego`);
          const baseId = e.forma_de ?? e.id;
          const crudo = m.crudo ?? o.equipo[j]?.crudo ?? o.equipo[0]?.crudo ?? {};
          const forma = e.forma_de ? e.indice_forma ?? 0 : (o.equipo[j]?.especie === m.especie ? o.equipo[j].crudo?.forma ?? 0 : 0);
          return {
            esp: idx(iEsp, baseId, 'El Pokémon'), forma, nivel: m.nivel, iv: m.iv ?? o.equipo[0]?.iv ?? 0,
            extra: F.gen === 5 && o.equipo[j]?.especie !== m.especie ? extra5(crudo.extra ?? 0, e) : crudo.extra ?? 0, relleno: crudo.relleno ?? 0, capsula: crudo.capsula ?? 0,
            obj: t.con_objetos && m.objeto ? idx(iObj, m.objeto, 'El objeto') : 0,
            movs: t.con_movimientos ? [0, 1, 2, 3].map(q => (m.movimientos?.[q] ? idx(iMov, m.movimientos[q], 'El movimiento') : 0)) : null,
          };
        });
        if (o.combate !== 'individual' && t.combate !== 'individual' && miembros.length < MIN[t.combate] && miembros.length < o.equipo.length) throw new Error(`un combate ${t.combate} necesita al menos ${MIN[t.combate]} Pokémon`);
        datosEnt ??= { lista: A.lista(rutaEnt) };
        const rec = datosEnt.lista[o.indice];
        const bandVieja = rec[0] & 3, band = (t.con_movimientos ? 1 : 0) | (t.con_objetos ? 2 : 0);
        const bytes = escribirEquipo(miembros, band, F.gen, F.capsula);
        if (g3) {
          const ptr = rec[36] | (rec[37] << 8) | (rec[38] << 16) | (rec[39] * 2 ** 24);
          const p = A.ubicar(ptr, o.n_pokemon * tamMiembro(3, bandVieja), bytes);
          rec[36] = p & 255; rec[37] = (p >>> 8) & 255; rec[38] = (p >>> 16) & 255; rec[39] = p >>> 24;
          rec[F.offNumPoke] = miembros.length;
        } else {
          equipos ??= A.lista(F.trpoke);
          // Se conserva lo que hubiera detrás del equipo original
          const viejo = equipos[o.indice], usado = o.n_pokemon * tamMiembro(F.gen, bandVieja, F.capsula);
          equipos[o.indice] = Uint8Array.from([...bytes, ...viejo.subarray(Math.min(usado, viejo.length))]);
          rec[3] = miembros.length;
        }
        rec[0] = (rec[0] & ~3) | band;
        nuevoN = miembros.length;
        cambios.push(`${t.nombre} (n.º ${o.indice}): equipo`);
      } catch (err) { noAplicados.push(`${t.nombre} (n.º ${o.indice}): ${err.message}.`); }
    }
    const rIA = g3 ? 28 : 12, rCu = g3 ? 16 : 4; // v1.53: también Platino
    if ((g3 || sinnoh || hgss || F.gen === 5) && o.ia != null && (t.ia !== o.ia || !igual(t.curas ?? [], o.curas ?? []))) { // v1.06
      try {
        if ((t.curas ?? []).length > 4) throw new Error('como mucho 4 objetos de curación');
        const its = [0, 1, 2, 3].map(k => (t.curas?.[k] ? idx(iObj, t.curas[k], 'El objeto') : 0));
        datosEnt ??= { lista: A.lista(rutaEnt) };
        const rec = datosEnt.lista[o.indice];
        its.forEach((v, k) => { rec[rCu + 2 * k] = v & 255; rec[rCu + 1 + 2 * k] = v >> 8; });
        const ia = (t.ia ?? o.ia) >>> 0; rec[rIA] = ia & 255; rec[rIA + 1] = (ia >>> 8) & 255; rec[rIA + 2] = (ia >>> 16) & 255; rec[rIA + 3] = ia >>> 24;
        cambios.push(`${t.nombre} (n.º ${o.indice}): ${t.ia !== o.ia ? 'IA' : ''}${t.ia !== o.ia && !igual(t.curas ?? [], o.curas ?? []) ? ' y ' : ''}${!igual(t.curas ?? [], o.curas ?? []) ? 'objetos de curación' : ''}`);
      } catch (err) { noAplicados.push(`${t.nombre} (n.º ${o.indice}): ${err.message}.`); }
    }
    if (t.combate === o.combate) continue;
    let k = COMBATE.indexOf(t.combate);
    if (k < 0) { noAplicados.push(`${t.nombre}: tipo de combate desconocido.`); continue; }
    if (g4) {
      if (k > 1) { noAplicados.push(`${t.nombre}: en la 4.ª generación solo hay combates individuales y dobles.`); continue; }
      k = k ? F.combateDoble : 0;
    }
    if (nuevoN < MIN[t.combate] && nuevoN < (o.equipo?.length ?? 0)) { // (registros sin usar del juego ya vienen así)
      noAplicados.push(`${t.nombre} (n.º ${o.indice}): tiene ${nuevoN} Pokémon; un combate ${t.combate} necesita al menos ${MIN[t.combate]}.`); continue; }
    datosEnt ??= { lista: A.lista(rutaEnt) };
    datosEnt.lista[o.indice][F.offCombate] = k;
    cambios.push(`${t.nombre} (n.º ${o.indice}): combate ${o.combate} → ${t.combate}`);
  }
  if (datosEnt) A.guardar(rutaEnt, datosEnt.lista);
  // v1.89: en Negro y Blanco, un doble, triple o rotatorio con pocos Pokémon es individual (el juego no lo hace con los jefes, y con los demás se niega a
  // luchar con una frase que los entrenadores cambiados no tienen). También en un hack que ya los traiga
  const suyo5 = t => (bw ? combateOriginal5 : combateOriginal5B)(bEnt.get(t.id).indice), partes5 = bw ? OV5 : OV5B; // v1.96: también Negro 2 y Blanco 2
  if ((bw || b2w2) && (editado.entrenadores ?? []).some(t => bEnt.has(t.id) && t.combate !== 'individual' && t.combate !== suyo5(t))) {
    try { if (pocosPokemon5(A.codigo(), partes5)) cambios.push('Combates dobles, triples y rotatorios: con pocos Pokémon, individuales'); } catch (err) { noAplicados.push(`Combates dobles con pocos Pokémon: ${err.message}.`); }
  }
  if ((bw || b2w2) && (editado.entrenadores ?? []).some(t => bEnt.has(t.id) && t.combate !== suyo5(t))) { // v1.90
    try { if (claseCambiada5(A.codigo(), partes5)) cambios.push('Entrenadores con otro tipo de combate: arreglos para que luchen y hablen bien'); } catch (err) { noAplicados.push(`Entrenadores con otro tipo de combate: ${err.message}.`); }
  }
  if (equipos) A.guardar(F.trpoke, equipos);

  // ---- Pokémon salvajes
  const bZon = new Map((base.zonas ?? []).map(z => [z.id, z]));
  let encs = null, z3 = null, sueltos = null, sueltosHG = null, vec5 = null, claros = null;
  const escritos3 = new Map();
  const espDe = new Map(editado.especies.map(e => [e.id, e]));
  for (const z of editado.zonas ?? []) {
    const o = bZon.get(z.id);
    if (!o || igual(z.metodos, o.metodos)) continue;
    try {
      const metodos = z.metodos.map((m, mi) => ({
        ...m,
        ranuras: m.ranuras.map((r, j) => {
          if (!r.especie) return { esp: 0, forma: 0, min: r.nivel_min ?? 0, max: r.nivel_max ?? 0 };
          if (!(r.nivel_min >= 1 && r.nivel_max <= 100 && r.nivel_min <= r.nivel_max)) throw new Error(`${m.nombre}, ranura ${j + 1}: niveles no válidos (1-100, mínimo ≤ máximo)`);
          const e = espDe.get(r.especie) ?? bEsp.get(r.especie);
          if (!e) throw new Error(`${m.nombre}, ranura ${j + 1}: el Pokémon ${r.especie} no existe en el juego`);
          const ro = o.metodos[mi]?.ranuras[j];
          const forma = e.forma_de ? e.indice_forma ?? 0 : (ro?.especie === r.especie ? ro.crudo?.forma ?? 0 : 0);
          return { esp: idx(iEsp, e.forma_de ?? e.id, 'El Pokémon'), forma, min: r.nivel_min, max: r.nivel_max };
        }),
      }));
      if (g3) {
        // v0.79: 3.ª gen, cada forma de encuentro en sus ranuras (la pesca son 3 cañas en la misma lista)
        const ini = base.manifiesto.lectura?.salvajes3;
        if (ini == null) throw new Error('los Pokémon salvajes de esta ROM no se encontraron');
        z3 ??= leerSalvajes3(A.datos, ini);
        const r3 = z3[o.indice];
        if (!r3) throw new Error('no se encontró la zona en la ROM');
        for (const m of metodos) {
          const m3 = r3.metodos.find(x => x.clave === m.clave);
          if (!m3 || m3.ranuras.length !== m.ranuras.length) throw new Error(`${m.nombre}: no coincide con la ROM`);
          const off = m3.mons + m3.desde * 4, bytes = ranurasSalvajes3(m), k = String(off);
          if (escritos3.has(k) && escritos3.get(k).some((x, i) => x !== bytes[i])) throw new Error(`${m.nombre}: estas ranuras las comparte otra zona con valores distintos; pon los mismos en ambas`);
          escritos3.set(k, bytes);
          A.poner(off, bytes);
        }
        cambios.push(`${z.nombre}: Pokémon salvajes`);
        continue;
      }
      if (F.gen < 4 || !F.encuentros) throw new Error('los Pokémon salvajes de este juego todavía no se escriben');
      if (o.indice >= SUELTOS4 && sinnoh) { sueltos ??= A.lista(RUTA_SUELTOS4); escribirSueltos4(sueltos, o.indice, metodos, esPerla(base.manifiesto.codigo_juego)); cambios.push(`${z.nombre}: Pokémon salvajes`); continue; } // v1.56
      if (o.indice >= SUELTOS4 && hgss) { sueltosHG ??= { safari: A.lista(RUTAS_HG.safari), arboles: A.lista(RUTAS_HG.arboles), concurso: A.leer(RUTAS_HG.concurso), tocado: new Set() }; escribirSueltosHG(sueltosHG, o.indice, metodos); cambios.push(`${z.nombre}: Pokémon salvajes`); continue; } // v1.74
      if (o.indice >= SUELTOS4 && base.manifiesto.juego_base === 'bw') { vec5 ??= A.lista(RUTA_VECINOS5); escribirBosque5(vec5, metodos); cambios.push(`${z.nombre}: Pokémon salvajes`); continue; } // v1.95
      if (b2w2 && o.indice >= CLAROS5) { claros ??= A.lista(RUTA_CLAROS5); escribirClaro5(claros, o.indice - CLAROS5, esBlanco2(base.manifiesto.codigo_juego), metodos, k => espDe.get(ij.especies[k])?.ratio_hembra); cambios.push(`${z.nombre}: Pokémon`); continue; } // v1.96
      const ms = metodos.findIndex(m => m.clave === 'masiva'); // v1.85
      if (ms >= 0 && !igual(z.metodos[ms], o.metodos[ms])) { const r = metodos[ms].ranuras[0]; if (!r.esp) throw new Error('la aparición masiva necesita un Pokémon'); escribirMasiva(A.codigo(), A.lista(F.mapas)[0], { ...r, zona: o.indice }, bw ? OV_MAPA5 : OV_MAPA5B); }
      encs ??= A.lista(F.encuentros);
      encs[o.indice] = F.gen === 5 ? escribirZona5(encs[o.indice], metodos) : escribirZona4(encs[o.indice], metodos, base.manifiesto.juego_base);
      cambios.push(`${z.nombre}: Pokémon salvajes`);
    } catch (err) { noAplicados.push(`${z.nombre}: ${err.message}.`); }
  }
  if (vec5) A.guardar(RUTA_VECINOS5, vec5);
  if (claros) A.guardar(RUTA_CLAROS5, claros);
  if (encs) A.guardar(F.encuentros, encs);
  if (sueltos) A.guardar(RUTA_SUELTOS4, sueltos);
  if (sueltosHG) for (const k of sueltosHG.tocado) (k === 'concurso' ? A.escribir : A.guardar)(RUTAS_HG[k], sueltosHG[k]);
  if (sueltos && new Set(editado.zonas.flatMap(z => z.metodos).find(m => m.clave === 'trofeo')?.ranuras.map(r => r.especie) ?? [1, 2, 3]).size < 3) {
    try { sinBucleTrofeo(A.codigo()); } catch (err) { noAplicados.push(`Jardín Trofeo: con menos de tres especies distintas el juego se colgaría y no se ha podido evitar (${err.message}).`); }
  }

  // ---- Iniciales y regalos de Rojo Fuego (v0.99)
  if (g3 && !igual(editado.regalos ?? [], base.regalos ?? [])) {
    if (!['frlg', 'e', 'rs'].includes(base.manifiesto.juego_base)) noAplicados.push('Los iniciales y regalos de este juego todavía no se escriben.');
    else {
      const espN = new Map((editado.especies ?? []).map(e => [e.id, e])), tipN = new Map((editado.tipos ?? base.tipos ?? []).map(t => [t.id, t.nombre]));
      const r = escribirRegalos3(A.datos, A.poner, base.regalos, editado.regalos, {
        ixEsp: id => iEsp.get(id), ixObj: id => iObj.get(id), reservar: A.reservar, codificar: codificarTexto3,
        nombre: id => (espN.get(id)?.nombre ?? id).toUpperCase(), tipo: id => (tipN.get(espN.get(id)?.tipos?.[0]) ?? '').toUpperCase(),
      });
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    }
  }

  if ((sinnoh || hgss) && !igual(editado.regalos ?? [], base.regalos ?? [])) { // v1.53; v1.75: HeartGold y SoulSilver
    try {
      const RS = F.guiones, scr = A.lista(RS), txt = A.lista(F.rutaTextos), letra = A.lista(F.fuente)[1], espN = new Map(editado.especies.map(e => [e.id, e]));
      let txtTocado = false;
      const eB = new Map(base.especies.map(e => [e.id, e])), datosReg = hgss ? { evoluciones: id => { const l = []; for (let k = id; l.length < 2 && (k = espN.get(k)?.evoluciones?.[0]?.a);) l.push(k); return l; }, tipo: (id, antes) => (antes ? eB : espN).get(id)?.tipos?.[0], soul: /^IPG/i.test(base.manifiesto.codigo_juego ?? '') } : null;
      const r = (hgss ? (c, b, e, x) => escribirRegalosHG({ ...c, soul: datosReg.soul }, b, e, { ...x, ...datosReg }) : escribirRegalos4)({ C: A.codigo(), scr, textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; txtTocado = true; }, ancho: c => letra[letra[4] + letra[5] * 256 + letra[6] * 65536 + c - 1] ?? 0 }, nEspecies: F.textos.especies, nCategorias: F.textos.categorias, juego: base.manifiesto.juego_base }, base.regalos, editado.regalos, {
        ixEsp: id => iEsp.get(id), ixObj: id => iObj.get(id), tipo: id => espN.get(id)?.tipos?.[0],
      });
      if (r.guiones) A.guardar(RS, scr);
      if (txtTocado) A.guardar(F.rutaTextos, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Iniciales y regalos: ${err.message}.`); }
  }

  if (bw && !igual(editado.regalos ?? [], base.regalos ?? [])) { // v1.86: Negro y Blanco
    try {
      const scr = A.lista(F.guiones), txt = A.lista(F.historia), sis = narc(A.leer(F.sistema)), espN = new Map(editado.especies.map(e => [e.id, e])), porT = Object.fromEntries([...iTipo].map(([id, k]) => [k, id]));
      let txtTocado = false;
      const linea = id => { const l = [id]; for (let k = 0; k < l.length; k++) for (const v of espN.get(l[k])?.evoluciones ?? []) if (!l.includes(v.a)) l.push(v.a); return l; };
      let arte = null, sprites = null; const dibujar = (k, e) => { arte ??= A.lista(RUTA_ELECCION5); sprites ??= narc(A.leer(RUTA_SPRITES5)); dibujarEleccion5(arte, sprites, k, e); };
      const r = escribirRegalos5({ C: A.codigo(), scr, dibujar, textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; txtTocado = true; }, sistema: n => abrirTextos5(sis[n]), ancho: anchos5(narc(A.leer(F.letra))[0]) } }, base.regalos, editado.regalos, {
        ixEsp: id => iEsp.get(id), tipo: id => iTipo.get(espN.get(id)?.tipos?.[0]),
        eficacia: (t, id) => (espN.get(id)?.tipos ?? []).reduce((x, d) => x * (editado.tabla_tipos?.[porT[t]]?.[d] ?? 1), 1), contra: (t, d) => editado.tabla_tipos?.[porT[t]]?.[porT[d]] ?? 1,
        // el que lleva Cheren en la Ruta 4: el de su equipo o, si no está, la evolución que toca a ese nivel
        evolucionada: id => {
          const l = linea(id), eq = [403, 404, 405].flatMap(k => editado.entrenadores?.find(t => t.indice === k)?.equipo ?? []), suyo = eq.find(m => l.includes(m.especie)); if (suyo) return suyo.especie;
          const nv = Math.max(1, ...eq.map(m => m.nivel)); let e = id;
          for (let k = 0; k < 2; k++) { const v = (espN.get(e)?.evoluciones ?? []).find(x => x.metodo === 'subir_nivel' && x.condiciones?.nivel_minimo <= nv && Object.keys(x.condiciones).length === 1); if (!v) break; e = v.a; }
          return e;
        },
      });
      if (r.guiones) A.guardar(F.guiones, scr);
      if (arte) A.guardar(RUTA_ELECCION5, arte);
      if (txtTocado) A.guardar(F.historia, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Iniciales y regalos: ${err.message}.`); }
  }

  if ((sinnoh || hgss) && !igual(editado.encuentros ?? [], base.encuentros ?? [])) { // v1.56; v1.76: HeartGold y SoulSilver
    try {
      const RS = F.guiones, RT = hgss ? RUTA_TRATOS_HG : RUTA_TRATOS4, scr = A.lista(RS), tratos = A.lista(RT), txt = A.lista(F.rutaTextos), letra = A.lista(F.fuente)[1], espN = new Map(editado.especies.map(e => [e.id, e]));
      let txtTocado = false;
      const r = (hgss ? escribirEncuentrosHG : escribirEncuentros4)({ C: A.codigo(), soul: SOUL, scr, tratos, nEspecies: F.textos.especies, juego: base.manifiesto.juego_base, perla: esPerla(base.manifiesto.codigo_juego), textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; txtTocado = true; }, ancho: c => letra[letra[4] + letra[5] * 256 + letra[6] * 65536 + c - 1] ?? 0 } }, base.encuentros, editado.encuentros, {
        ixEsp: id => iEsp.get(id), hembra: id => (espN.get(id)?.ratio_hembra === 1),
      });
      if (r.tocado.guiones) A.guardar(RS, scr);
      if (r.tocado.tratos) A.guardar(RT, tratos);
      if (txtTocado) A.guardar(F.rutaTextos, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Combates fijos, errantes e intercambios: ${err.message}.`); }
  }
  if ((sinnoh || hgss) && !(igual(editado.encuentros ?? [], base.encuentros ?? []) && igual(editado.zonas ?? [], base.zonas ?? []))) { // v1.56: un errante que también sale salvaje o en un combate fijo
    try {
      const C = A.codigo(), a9 = { d: C.arm9(), ram: C.base9 }, err = new Set(hgss ? especiesErrantesHG(a9, SOUL) : especiesErrantes4(a9, base.manifiesto.juego_base));
      const otros = [...(editado.zonas ?? []).flatMap(z => z.metodos.flatMap(m => m.ranuras.map(r => r.especie))), ...(editado.encuentros ?? []).filter(x => x.tipo === 'fijo' || x.tipo === 'evento').map(x => x.especie)];
      if (otros.some(id => id && err.has(iEsp.get(id)))) hgss ? distinguirErrantesHG(C) : distinguirErrantes4(C, base.manifiesto.juego_base);
    } catch (err) { noAplicados.push(`Errantes: ${err.message}.`); }
  }

  // v1.98: lo que hace falta para cambiar el dibujo de un personaje del mapa en la 5.ª gen.
  const mapa5 = () => {
    const RM = b2w2 ? RUTA_MODELOS5B : RUTA_MODELOS5, ev = A.lista(F.eventos), tabla = A.lista(b2w2 ? RUTA_DIBUJOS5B : RUTA_DIBUJOS5); let modelos = null, iconos = null;
    const icono = n => (iconos ??= narc(A.leer(RUTA_ICONOS5)))[n];
    return { eventos: { cab: narc(A.leer(F.mapas))[0], lista: ev }, dibujos: { tabla: tabla[0], modelo: n => (modelos ??= A.lista(RM))[n], ponerModelo: (n, b) => { modelos[n] = b; }, icono: n => icono((b2w2 ? ICONO5B : 7) + 2 * n), get paletas() { return icono(0); } },
      guardar: t => { if (t.eventos) A.guardar(F.eventos, ev); if (t.dibujos) A.guardar(RM, modelos); } };
  };
  if (b2w2 && !igual(editado.regalos ?? [], base.regalos ?? [])) { // v1.97: Negro 2 y Blanco 2
    try {
      const scr = A.lista(F.guiones), txt = A.lista(F.historia), sis = narc(A.leer(F.sistema)), espN = new Map(editado.especies.map(e => [e.id, e])); let txtTocado = false, arte = null, sprites = null;
      const dibujar = (k, e) => { arte ??= A.lista(RUTA_ELECCION5B); sprites ??= narc(A.leer(RUTA_SPRITES5)); dibujarEleccion5(arte, sprites, k, e); };
      const enMapa = s => { const M = mapa5(), tocado = {}, D = dibujante5({ C: A.codigo(), ...M, tocado }, PROPIOS5B); D.personaje([104, 1], D.dibujo(s, HUECO_ZORUA, true)); M.guardar(tocado); };
      const r = escribirRegalos5B({ C: A.codigo(), scr, dibujar, enMapa, textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; txtTocado = true; }, sistema: n => abrirTextos5(sis[n]), ancho: anchos5(narc(A.leer(F.letra))[0]) } }, base.regalos, editado.regalos, { ixEsp: id => iEsp.get(id), tipo: id => iTipo.get(espN.get(id)?.tipos?.[0]),
        habilidad: id => {
          const hs = espN.get(id)?.habilidades ?? [], oc = hs.find(h => h.oculta), l = (oc ? [oc] : hs).map(h => editado.habilidades.find(y => y.id === h.id)).filter(Boolean);
          if (id === 'deerling' && l[0]?.id === 'serene-grace') return [l[0].nombre, 'Dicen que duplica las posibilidades de que se produzcan efectos secundarios al ejecutar un movimiento.']; // la frase original
          return [l.map(y => y.nombre).join(' o '), l.length === 1 ? (l[0].descripcion || '¡Es muy especial!').replace(/\s*\n\s*/g, ' ') : 'Depende de cada ejemplar.'];
        } });
      if (r.guiones) A.guardar(F.guiones, scr);
      if (arte) A.guardar(RUTA_ELECCION5B, arte);
      if (txtTocado) A.guardar(F.historia, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Iniciales y regalos: ${err.message}.`); }
  }

  if ((bw || b2w2) && !igual(editado.encuentros ?? [], base.encuentros ?? [])) { // v1.87: Negro y Blanco; v1.98: Negro 2 y Blanco 2
    try {
      const RT = b2w2 ? RUTA_TRATOS5B : RUTA_TRATOS5, M = mapa5();
      const scr = A.lista(F.guiones), txt = A.lista(F.historia), tratos = A.lista(RT), sis = A.lista(F.sistema), espN = new Map(editado.especies.map(e => [e.id, e]));
      let txtTocado = false, sisTocado = false;
      const r = (b2w2 ? escribirEncuentros5B : escribirEncuentros5)({ C: A.codigo(), blanco: (b2w2 ? esBlanco2 : esBlanco)(base.manifiesto.codigo_juego), scr, tratos, eventos: M.eventos, dibujos: M.dibujos,
        textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; txtTocado = true; }, sistema: n => abrirTextos5(sis[n]), ponerSistema: (n, b) => { sis[n] = b; sisTocado = true; }, ancho: anchos5(narc(A.leer(F.letra))[0]) } }, base.encuentros, editado.encuentros, {
        ixEsp: id => iEsp.get(id), sexo: id => { const g = espN.get(id)?.ratio_hembra; return g == null ? 2 : g === 0 ? 0 : g === 1 ? 1 : null; }, dosHab: id => !!espN.get(id)?.habilidades?.[1], oculta: id => !!espN.get(id)?.habilidades?.some(h => h.oculta),
      });
      if (r.tocado.guiones) A.guardar(F.guiones, scr);
      if (r.tocado.tratos) A.guardar(RT, tratos);
      M.guardar(r.tocado);
      if (sisTocado) A.guardar(F.sistema, sis);
      if (txtTocado) A.guardar(F.historia, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Combates fijos${b2w2 ? '' : ', errante'} e intercambios: ${err.message}.`); }
  }
  if (bw && !(igual(editado.encuentros ?? [], base.encuentros ?? []) && igual(editado.zonas ?? [], base.zonas ?? []))) { // un errante que también sale salvaje o en un combate fijo
    try {
      const C = A.codigo(), err = new Set(especiesErrantes5(C.overlay(OV_CAMPO5), esBlanco(base.manifiesto.codigo_juego)));
      const otros = [...(editado.zonas ?? []).flatMap(z => z.metodos.flatMap(m => m.ranuras.map(r => r.especie))), ...(editado.encuentros ?? []).filter(x => x.tipo === 'fijo' || x.tipo === 'evento').map(x => x.especie)];
      if (otros.some(id => id && err.has(iEsp.get(id)))) distinguirErrantes5(C);
    } catch (err) { noAplicados.push(`Errante: ${err.message}.`); }
  }

  // ---- División física/especial de Rojo Fuego / Verde Hoja (v1.24): el código de combate (los bytes 10 ya van arriba)
  if (divisionG3) {
    try {
      const porK = new Map(editado.movimientos.map(m => [iMov.get(m.id), m]));
      const nM = archivos.mov.length, M = G3.o.movs;
      const antes = leerCategorias3(A.datos, M, nM);
      const ps = k => { const m = porK.get(k); return m ? pseudoG3(m) : (A.datos[M + k * 12 + 2] <= 8 ? 0 : 10); };
      archivos.mov.forEach((x, k) => { if (x && x.length > 10) x[10] = ps(k); }); // por si los registros se vuelven a escribir después
      escribirCategorias3(A.datos, A.poner, A.reservar, M, nM, ps);
      if (!antes) cambios.push(`División física/especial: ${editado.movimientos.filter(m => m.categoria !== 'estado' && pseudoG3(m) === 10).length} movimientos especiales, el resto físicos (cálculo de daño, objetos que potencian un tipo, Contraataque y Manto Espejo)`);
    } catch (err) { noAplicados.push(`División física/especial: ${err.message}.`); }
  } else if (g3 && editado.reglas?.categoria_dano === 'por_movimiento' && base.reglas?.categoria_dano !== 'por_movimiento') noAplicados.push('División física/especial: en la 3.ª generación solo se puede añadir en Rojo Fuego, Verde Hoja y Esmeralda.');

  // ---- Mejoras del juego de Rojo Fuego / Verde Hoja (v1.14)
  // v1.23: el límite de nivel va aparte (sus topes dependen de los equipos y se reescriben siempre que esté activo)
  const sinLimite = r => { if (!r) return null; const { limite, topes, final, ...x } = r; return Object.keys(x).length ? x : null; };
  const jg3 = base.manifiesto.juego_base, conMejoras3 = jg3 === 'frlg' || jg3 === 'e' || jg3 === 'rs'; // v1.33: también Esmeralda; v1.37: Rubí/Zafiro
  // v1.33: el parche de dobles de v1.22 tapaba código al que el juego puede saltar: se arregla en cualquier hack que lo lleve
  if (g3 && conMejoras3) { try { if (localizarDobles3(A.datos)?.antigua) { escribirDobles3(A.datos, A.poner, A.reservar); cambios.push('Combates dobles solo con 2 Pokémon: arreglado el parche de versiones anteriores de Fragua'); } } catch (err) { noAplicados.push(`Combates dobles: ${err.message}.`); } }
  // v1.41: la mochila al empezar de Esmeralda (v1.33-v1.37) vaciaba el PC sin argumentos: se arregla en cualquier hack que la lleve
  if (g3 && conMejoras3) { try { const m = localizarMochila3(A.datos); if (m?.reparar) { escribirMochila3(A.datos, A.poner, A.reservar, m.objetos, m.banderas); cambios.push('Objetos al empezar: arreglado el parche de versiones anteriores de Fragua (la Poción del PC)'); } } catch (err) { noAplicados.push(`Objetos al empezar: ${err.message}.`); } }
  // v2.02: Mew y Deoxys fuera de su evento desobedecerían (en Rubí y Zafiro el juego no lo mira)
  if (g3 && ['frlg', 'e'].includes(jg3)) {
    const raro = x => x === 'mew' || x === 'deoxys';
    if ((editado.zonas ?? []).some(z => z.metodos.some(m => m.ranuras.some(r => raro(r.especie)))) || (editado.regalos ?? []).some(x => raro(x.especie)) || (editado.encuentros ?? []).some(x => x.tipo !== 'evento' && raro(x.especie)))
      if (obedecenSinEvento3(A.datos, A.poner)) cambios.push('Mew y Deoxys obedecen aunque no vengan de su evento');
  }
  if (g3 && conMejoras3 && !igual(sinLimite(editado.reglas?.parches_gba), sinLimite(base.reglas?.parches_gba))) {
    try { cambios.push(...escribirParches3(A.datos, A.poner, A.reservar, sinLimite(editado.reglas?.parches_gba), sinLimite(base.reglas?.parches_gba), G3.o.objetos, id => iObj.get(id) ?? null)); }
    catch (err) { noAplicados.push(`Mejoras del juego: ${err.message}.`); }
  }
  if (g3 && conMejoras3 && (editado.reglas?.parches_gba?.limite || base.reglas?.parches_gba?.limite)) {
    const pg = editado.reglas?.parches_gba ?? {};
    if (base.reglas?.parches_gba?.limite && !pg.limite) noAplicados.push('Límite de nivel: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
    try {
      const r = calcularHitos({ ...editado, manifiesto: { ...editado.manifiesto, codigo_juego: base.manifiesto.codigo_juego } }, pg, jg3);
      const hitos = hitosParaRom(r.hitos, r.final.tope);
      const antes = base.reglas?.parches_gba?.limite ? JSON.stringify(leerNivel3(A.datos)) : null;
      escribirNivel3(A.datos, A.poner, A.reservar, hitos, r.final.tope, jg3 === 'e' ? 0x867 : jg3 === 'rs' ? 0x807 : 0x820);
      if (escribirGuarderia3(A.datos, A.poner, A.reservar, G3.o.stats) && antes) cambios.push('Límite de nivel: la Guardería ya no lo pasa'); // v1.63
      const ahora = JSON.stringify({ caps: hitos.map(h => h.tope), final: r.final.tope });
      if (antes !== ahora) cambios.push(`Límite de nivel: ${r.hitos.length} hitos (de nivel ${r.hitos[0].tope} a ${r.hitos.at(-1).tope}; después, ${r.final.tope})`);
    } catch (err) { noAplicados.push(`Límite de nivel: ${err.message}.`); }
  }

  // ---- Tutores de Rojo Fuego / Verde Hoja (v1.12)
  if (g3 && ['frlg', 'e'].includes(base.manifiesto.juego_base) && (base.tutores ?? []).length) { // v1.32: Esmeralda
    const tut = e => (e.aprendizaje?.tutor ?? []).join();
    const bE = new Map(base.especies.map(e => [e.id, e]));
    if (!igual(editado.tutores ?? [], base.tutores) || editado.especies.some(e => bE.has(e.id) && tut(e) !== tut(bE.get(e.id)))) {
      const o = localizarTutores3(A.datos, base.manifiesto.codigo_juego, base.manifiesto.lectura?.tutores3 ?? -1);
      if (o < 0) noAplicados.push('Tutores: no se encontró su tabla en la ROM.');
      else { const r = escribirTutores3(A.datos, A.poner, o, base, editado, { idxMov: id => iMov.get(id), idxEsp: id => iEsp.get(id), codigo: base.manifiesto.codigo_juego }); cambios.push(...r.cambios); noAplicados.push(...r.noAplicados); }
    }
  }

  // ---- Combates fijos de Rojo Fuego / Verde Hoja (v1.10)
  if (g3 && ['frlg', 'e', 'rs'].includes(base.manifiesto.juego_base) && !igual(editado.encuentros ?? [], base.encuentros ?? [])) { // v1.32: Esmeralda; v1.37: R/Z
    const r = escribirEncuentros3(A.datos, base.encuentros, editado.encuentros, id => iEsp.get(id), A.poner);
    cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    const espN = new Map((editado.especies ?? []).map(e => [e.id, e]));
    const c = escribirCasino3(A.datos, A.poner, base.encuentros, editado.encuentros, {
      idx: id => iEsp.get(id), nombreDe: nombre3De, reservar: A.reservar,
      // el nombre tal como quedará en la ROM: el nuevo si se cambió (se escribe tal cual), si no el de la ROM
      nombreNuevo: id => { const e = espN.get(id), o = (base.especies ?? []).find(x => x.id === id); return e && o && e.nombre !== o.nombre ? codificarTexto3(e.nombre) : nombre3De(iEsp.get(id)) ?? codificarTexto3(id.toUpperCase()); },
    });
    cambios.push(...c.cambios); noAplicados.push(...c.noAplicados);
    const t = escribirIntercambios3(A.datos, A.poner, base.encuentros, editado.encuentros, {
      idx: id => iEsp.get(id), juego: base.manifiesto.juego_base,
      nombreNuevo: id => { const e = espN.get(id), o = (base.especies ?? []).find(x => x.id === id); return e && o && e.nombre !== o.nombre ? codificarTexto3(e.nombre) : nombre3De(iEsp.get(id)) ?? codificarTexto3(id.toUpperCase()); },
    });
    cambios.push(...t.cambios); noAplicados.push(...t.noAplicados);
  }

  // ---- Frente Batalla de Esmeralda (v1.35)
  if (g3 && editado.frente && !igual(editado.frente, base.frente ?? [])) {
    if (base.manifiesto.juego_base === 'rs') { // v1.40: Torre Batalla
      const r = escribirTorre3(A.datos, A.poner, base.frente, editado.frente, { esp: id => iEsp.get(id), mov: id => iMov.get(id), obj: id => iObj.get(id) }, tope(ij.especies, 412), tope(ij.movimientos, 355), base.manifiesto.lectura?.torreEquipos);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } else if (base.manifiesto.juego_base !== 'e') noAplicados.push('Los cambios del Frente Batalla solo se escriben en Esmeralda.');
    else {
      const r = escribirFrente3(A.datos, A.poner, base.frente, editado.frente, { esp: id => iEsp.get(id), mov: id => iMov.get(id), obj: id => iObj.get(id) }, tope(ij.especies, 412), tope(ij.movimientos, 355));
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    }
  }

  // ---- Frente Batalla de Platino (v1.62), HeartGold y SoulSilver (v1.83)
  if ((sinnoh || hgss || bw || b2w2) && (base.frente ?? []).length && (!igual(editado.frente, base.frente) || editado.especies.some(e => bEsp.has(e.id) && !igual(e.tipos, bEsp.get(e.id).tipos)))) {
    try {
      const R4 = { ...RUTAS_FRENTE4[base.manifiesto.juego_base], ...(b2w2 ? RUTAS_PWT5 : {}) }, ar = Object.fromEntries(Object.entries(R4).map(([k, r]) => [k, A.lista(r)]));
      const r = escribirFrente4(ar, () => A.codigo(), base, editado, { esp: id => iEsp.get(id), mov: id => iMov.get(id), obj: id => iObj.get(id), tipo: id => iTipo.get(id) });
      for (const k of Object.keys(ar)) if (r.toca[k]) A.guardar(R4[k], ar[k]);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`${conMetro(base.manifiesto.juego_base) ? 'Metro' : 'Frente'} Batalla: ${err.message}.`); }
  }

  // ---- Objetos del suelo, tiendas y MT de Negro y Blanco (v1.86)
  if (bw && !(igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []) && igual(editado.tiendas ?? [], base.tiendas ?? []))) {
    try {
      const scr = A.lista(F.guiones), vec = A.lista(RUTA_VECINOS5), r = escribirObjetos5({ C: A.codigo(), scr, vec, ev: narc(A.leer(F.eventos)), cab: narc(A.leer(F.mapas))[0] }, base, editado, { ixObj: id => iObj.get(id) });
      if (r.guiones) A.guardar(F.guiones, scr);
      if (r.vecinos) A.guardar(RUTA_VECINOS5, vec);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Objetos y tiendas: ${err.message}.`); }
  }
  if (bw || b2w2) {
    try {
      const mE = new Map(editado.movimientos.map(m => [m.id, m.tipo])); let tocado = false;
      if (mtsCambian || (editado.maquinas ?? []).some(m => mE.get(m.movimiento) !== bMov.get(m.movimiento)?.tipo)) {
        const sis = A.lista(F.sistema), r = escribirMT5(A.codigo(), { banco: n => sis[n], poner: (n, b) => { sis[n] = b; tocado = true; } }, base, editado, { textos: F.textos, ixMov: id => iMov.get(id), tipoDe: id => mE.get(id), tipoBase: id => bMov.get(id)?.tipo });
        if (tocado) A.guardar(F.sistema, sis);
        cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
      }
    } catch (err) { noAplicados.push(`MT: ${err.message}.`); }
  }

  if (b2w2) { // v1.97: objetos, tiendas y tutores de Negro 2 y Blanco 2
    if (!(igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []) && igual(editado.tiendas ?? [], base.tiendas ?? []))) try {
      const scr = A.lista(F.guiones), b2 = { listas: A.lista(RUTA_TIENDAS2), cuentas: A.lista(RUTA_CUENTAS2) }, r = escribirObjetos5({ scr, b2, ev: narc(A.leer(F.eventos)), cab: narc(A.leer(F.mapas))[0] }, base, editado, { ixObj: id => iObj.get(id) });
      if (r.guiones) A.guardar(F.guiones, scr);
      if (r.tocaTiendas) { A.guardar(RUTA_TIENDAS2, b2.listas); A.guardar(RUTA_CUENTAS2, b2.cuentas); }
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Objetos y tiendas: ${err.message}.`); }
    try {
      const tut = e => (e.aprendizaje?.tutor ?? []).join();
      if ((base.tutores ?? []).length && (!igual(editado.tutores ?? [], base.tutores) || editado.especies.some(e => bEsp.has(e.id) && tut(e) !== tut(bEsp.get(e.id))))) {
        const r = escribirTutores5(A.codigo(), archivos.personal, base, editado, { ixMov: id => iMov.get(id) });
        if (r.tocado) A.guardar(F.personal, archivos.personal);
        cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
      }
    } catch (err) { noAplicados.push(`Tutores: ${err.message}.`); }
  }

  // ---- MT y tutores de Platino (v1.55); v1.66: MT de Diamante y Perla, que no tienen tutores de los que se pagan con partes
  if (sinnoh || hgss) {
    try {
      const txt = A.lista(F.rutaTextos), letra = A.lista(F.fuente)[1], mE = new Map(editado.movimientos.map(m => [m.id, m.tipo])); let tocado = false;
      if (mtsCambian || (editado.maquinas ?? []).some(m => mE.get(m.movimiento) !== bMov.get(m.movimiento)?.tipo)) {
        const r = escribirMT4(A.codigo(), { banco: n => txt[n], poner: (n, b) => { txt[n] = b; tocado = true; }, ancho: c => letra[letra[4] + letra[5] * 256 + letra[6] * 65536 + c - 1] ?? 0 }, base, editado, { ixMov: id => iMov.get(id), tipoDe: id => mE.get(id), tipoBase: id => bMov.get(id)?.tipo, objetos: F.textos.descObj, desc: F.textos.descMov });
        if (tocado) A.guardar(F.rutaTextos, txt);
        cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
      }
      const tut = e => (e.aprendizaje?.tutor ?? []).join();
      if ((base.tutores ?? []).length && (!igual(editado.tutores ?? [], base.tutores) || editado.especies.some(e => bEsp.has(e.id) && tut(e) !== tut(bEsp.get(e.id))))) {
        const r = hgss ? escribirTutoresHG(A.codigo(), A.leer(RUTA_TUTORES_HG), base, editado, { ixMov: id => iMov.get(id) }) : escribirTutores4(A.codigo(), base, editado, { ixMov: id => iMov.get(id) });
        if (r.comp) A.escribir(RUTA_TUTORES_HG, r.comp);
        cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
      }
    } catch (err) { noAplicados.push(`MT y tutores: ${err.message}.`); }
  }

  // ---- Objetos del suelo y tiendas (v1.03)
  if (g3 && (!igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []) || !igual(editado.tiendas ?? [], base.tiendas ?? []))) {
    if (!['frlg', 'e', 'rs'].includes(base.manifiesto.juego_base)) noAplicados.push('Los objetos del suelo y las tiendas de este juego todavía no se escriben.');
    else { const r = escribirObjetos3(A.datos, A.poner, base, editado, { ixObj: id => iObj.get(id), reservar: A.reservar }); cambios.push(...r.cambios); noAplicados.push(...r.noAplicados); }
  }

  if ((sinnoh || hgss) && (!igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []) || !igual(editado.tiendas ?? [], base.tiendas ?? []))) { // v1.54
    try {
      const RS = F.guiones, scr = A.lista(RS);
      const r = escribirObjetos4({ C: A.codigo(), scr, ev: A.lista(F.eventos), nEnc: A.lista(F.encuentros).length, nLug: F.lugares, juego: base.manifiesto.juego_base }, base, editado, { ixObj: id => iObj.get(id) });
      if (r.guiones) A.guardar(RS, scr);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Objetos y tiendas: ${err.message}.`); }
  }

  // ---- Mejoras del juego de Platino (v1.59) y de Diamante y Perla (v1.69)
  const con4 = sinnoh || base.manifiesto.juego_base === 'hgss'; // v1.77
  if (con4 && !igual(editado.reglas?.parches_gba ?? {}, base.reglas?.parches_gba ?? {})) {
    try {
      const { objetos: RO, guion: GUION_PROPIO } = JUEGO4[base.manifiesto.juego_base], RS = F.guiones, scr = A.lista(RS), txt = A.lista(F.rutaTextos), datos = A.lista(RO), C = A.codigo();
      const r = escribirParches4({ C, textos: { banco: n => txt[n], poner: (n, b) => { txt[n] = b; } }, datos, guion: { leer: () => scr[GUION_PROPIO], poner: g => { scr[GUION_PROPIO] = g; } }, ixDe: id => iObj.get(id), nombreDe: id => base.objetos.find(o => o.id === id)?.nombre ?? id }, editado.reglas?.parches_gba, base.reglas?.parches_gba);
      const pg = editado.reglas?.parches_gba ?? {}, pb = base.reglas?.parches_gba ?? {};
      if (pb.limite && !pg.limite) r.noAplicados.push('Límite de nivel: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
      if (r.tocaTextos) A.guardar(F.rutaTextos, txt);
      if (r.objetos) A.guardar(RO, datos);
      if (r.tocaGuion) A.guardar(RS, scr);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Mejoras del juego: ${err.message}.`); }
  }

  if (bw && base.reglas?.parches_gba?.sinDobles && base.reglas.parches_gba.sinTriples) { // v1.91
    try { if (hierbaOscura5(A.codigo())) cambios.push('Hierba oscura: vuelve a sacar dos salvajes, como en el original'); } catch (err) { noAplicados.push(`Hierba oscura: ${err.message}.`); }
  }
  // ---- Mejoras del juego de Negro y Blanco (v1.88) y de Negro 2 y Blanco 2 (v1.99)
  if ((bw || b2w2) && !igual(editado.reglas?.parches_gba ?? {}, base.reglas?.parches_gba ?? {})) {
    try {
      const sis = A.lista(F.sistema), datos = A.lista(RUTA_OBJETOS5); let scr5 = null, his5 = null;
      const r = escribirParches5({ C: A.codigo(), textos: { banco: n => sis[n], poner: (n, b) => { sis[n] = b; } }, datos, ixDe: id => iObj.get(id), nombreDe: id => base.objetos.find(o => o.id === id)?.nombre ?? id, guiones: { lista: () => scr5 ?? A.lista(F.guiones), poner: l => { scr5 = l; } }, historia: { banco: n => (his5 ?? A.lista(F.historia))[n], poner: (n, b) => { his5 ??= A.lista(F.historia); his5[n] = b; } } }, editado.reglas?.parches_gba, base.reglas?.parches_gba, bw ? BW : B2);
      if (scr5) A.guardar(F.guiones, scr5);
      if (his5) A.guardar(F.historia, his5);
      if (r.tocaTextos) A.guardar(F.sistema, sis);
      if (r.objetos) A.guardar(RUTA_OBJETOS5, datos);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Mejoras del juego: ${err.message}.`); }
  }

  if ((bw || b2w2) && (editado.reglas?.parches_gba?.limite || base.reglas?.parches_gba?.limite)) { // v1.89; siempre que esté activo: sus topes dependen de los equipos
    if (base.reglas?.parches_gba?.limite && !editado.reglas?.parches_gba?.limite) noAplicados.push('Límite de nivel: la ROM base ya lo lleva y no se puede quitar; se mantiene.');
    else try {
      const r = calcularHitos(editado, editado.reglas?.parches_gba ?? {}, base.manifiesto.juego_base);
      if (escribirNivel5(A.codigo(), hitosParaRom(r.hitos, r.final.tope), r.final.tope, bw ? BW : B2)) cambios.push(`Límite de nivel: ${r.hitos.length} hitos (de nivel ${r.hitos[0].tope} a ${r.hitos.at(-1).tope}; después, ${r.final.tope})`);
    } catch (err) { noAplicados.push(`Límite de nivel: ${err.message}.`); }
  }

  // v1.81: con los objetos de evento, a Rayquaza se llega con el Pokémon de la Torre Oculta, sea el que sea
  if (hgss && (editado.reglas?.parches_gba?.tickets || base.reglas?.parches_gba?.tickets)) {
    try {
      const x = editado.encuentros?.find(e => e.id === `hgss-fijo-${SOUL ? 'groudon' : 'kyogre'}`), s = x && iEsp.get(x.especie);
      if (s && torreHG(A.codigo(), s, SOUL) && s !== (SOUL ? 383 : 382)) cambios.push(`Rayquaza: se llega a él llevando a ${editado.especies.find(e => e.id === x.especie)?.nombre ?? x.especie}, el de la Torre Oculta`);
    } catch (err) { noAplicados.push(`Rayquaza (Torre Oculta): ${err.message}.`); }
  }

  // v1.68: usar un objeto sobre un Pokémon sin tener ninguno colgaba el juego
  if (con4 && (editado.reglas?.parches_gba || base.reglas?.parches_gba || !igual(editado.objetos_mapa ?? [], base.objetos_mapa ?? []))) {
    try { if (sinEquipo4(A.codigo()) && base.reglas?.parches_gba) cambios.push('Los objetos que se usan sobre un Pokémon ya no cuelgan el juego si aún no tienes ninguno'); }
    catch (err) { noAplicados.push(`Objetos sin tener ningún Pokémon: ${err.message}.`); }
  }

  // el límite de nivel se escribe siempre que esté activo: sus topes dependen de los equipos (v1.61)
  if (con4 && (editado.reglas?.parches_gba?.limite || base.reglas?.parches_gba?.limite)) {
    try {
      const r = calcularHitos(editado, editado.reglas?.parches_gba ?? {}, base.manifiesto.juego_base);
      if (escribirNivel4(A.codigo(), hitosParaRom(r.hitos, r.final.tope), r.final.tope)) cambios.push(`Límite de nivel: ${r.hitos.length} hitos (de nivel ${r.hitos[0].tope} a ${r.hitos.at(-1).tope}; después, ${r.final.tope})`);
      if (taparExperiencia4(A.codigo()) && base.reglas?.parches_gba?.limite) cambios.push('Límite de nivel: un combate o la Guardería ya no lo pasan'); // v1.63
    } catch (err) { noAplicados.push(`Límite de nivel: ${err.message}.`); }
  }

  if ((bw || b2w2) && (nombresEsp4.length || nombresMov4.length)) { // v1.87: Negro y Blanco; v1.98: Negro 2 y Blanco 2
    try {
      const sis = A.lista(F.sistema), his = A.lista(F.historia), ancho = anchos5(narc(A.leer(F.letra))[0]); let hayHis = false;
      const r = escribirNombres5({ ancho, vale: ancho.tiene, sis: { banco: n => sis[n], poner: (n, b) => { sis[n] = b; } }, his: { n: his.length, banco: n => his[n], poner: (n, b) => { his[n] = b; hayHis = true; } } }, nombresEsp4, nombresMov4, b2w2 ? BANCOS_B2 : undefined);
      if (r.cambios.length) A.guardar(F.sistema, sis);
      if (hayHis) A.guardar(F.historia, his);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Nombres: ${err.message}.`); }
  } else if (nombresEsp4.length || nombresMov4.length) { // v1.58: al final, para que los demás cambios encuentren los nombres de la ROM
    try {
      const txt = A.lista(F.rutaTextos), letra = A.lista(F.fuente)[1];
      const r = escribirNombres4({ banco: n => txt[n], poner: (n, b) => { txt[n] = b; }, ancho: c => letra[letra[4] + letra[5] * 256 + letra[6] * 65536 + c - 1] ?? 0 }, nombresEsp4, nombresMov4, base.manifiesto.juego_base);
      if (r.cambios.length) A.guardar(F.rutaTextos, txt);
      cambios.push(...r.cambios); noAplicados.push(...r.noAplicados);
    } catch (err) { noAplicados.push(`Nombres: ${err.message}.`); }
  }

  // ---- Otras secciones que aún no se escriben
  const otras = [['habilidades', 'habilidades'], ['objetos', 'objetos'], ['tipos', 'tipos']];
  for (const [k, txt] of otras) if (!igual(editado[k], base[k])) noAplicados.push(`Los cambios en ${txt} todavía no se escriben en la ROM.`);
  if (!igual(editado.tabla_tipos, base.tabla_tipos)) noAplicados.push('Los cambios en la tabla de tipos todavía no se escriben en la ROM.');

  for (const k of tocado) A.guardar(rutas[k], archivos[k]);
  if (!g3) A.cerrarCodigo();
  return { ...A.resultado(), cambios, noAplicados };
}

function codificarEvo(v, idx, gen) {
  const d = codificarEvo5(v, idx);
  if (gen <= 4) {
    const met = u16(d, 0);
    if (met === 7) throw new Error('evolucionar por intercambio con otro Pokémon no existe en la 4.ª generación');
    if (met > 7) w16(d, 0, met - 1);
    if (gen === 3 && u16(d, 0) > 15) throw new Error('esta forma de evolucionar no existe en la 3.ª generación');
  }
  return d;
}

function codificarEvo5(v, { iEsp, iObj, iMov }) {
  const c = v.condiciones ?? {};
  const dest = iEsp.get(v.a);
  if (dest == null) throw new Error(`la evolución a «${v.a}» apunta a un Pokémon que no está en la ROM`);
  const ob = id => { const i = iObj.get(id); if (i == null) throw new Error(`el objeto «${id}» no existe en la ROM`); return i; };
  let met, param = 0;
  if (v.metodo === 'subir_nivel') {
    if (c.amistad_minima) met = c.momento === 'dia' ? 2 : c.momento === 'noche' ? 3 : 1;
    else if (c.ataque_vs_defensa) { met = { mayor: 9, igual: 10, menor: 11 }[c.ataque_vs_defensa]; param = c.nivel_minimo ?? 1; }
    else if (c.objeto_equipado) { met = c.momento === 'noche' ? 20 : 19; param = ob(c.objeto_equipado); }
    else if (c.movimiento) { met = 21; param = iMov.get(c.movimiento); if (param == null) throw new Error(`el movimiento «${c.movimiento}» no existe en la ROM`); }
    else if (c.especie_en_equipo) { met = 22; param = iEsp.get(c.especie_en_equipo); if (param == null) throw new Error('el Pokémon necesario en el equipo no está en la ROM'); }
    else if (c.genero && c.nivel_minimo) { met = c.genero === 'macho' ? 23 : 24; param = c.nivel_minimo; }
    else if (c.belleza_minima) { met = 16; param = c.belleza_minima; }
    else if (c.detalle === 'roca musgo') met = 26;
    else if (c.detalle === 'roca hielo') met = 27;
    else if (/campo magn/.test(c.detalle ?? '')) met = 25;
    else if (c.nivel_minimo) { met = 4; param = c.nivel_minimo; }
  } else if (v.metodo === 'intercambio') {
    if (c.objeto_equipado) { met = 6; param = ob(c.objeto_equipado); }
    else if (c.intercambio_por) { met = 7; param = (v.a === 'escavalier' && c.intercambio_por === 'shelmet') || (v.a === 'accelgor' && c.intercambio_por === 'karrablast') ? 0 : iEsp.get(c.intercambio_por); } // v2.01
    else met = 5;
  } else if (v.metodo === 'usar_objeto') { met = c.genero === 'macho' ? 17 : c.genero === 'hembra' ? 18 : 8; param = ob(c.objeto); }
  else if (v.metodo === 'muda') { met = 15; param = c.nivel_minimo ?? 20; }
  else if (v.metodo === 'otro') { const m = /método (\d+) del hack \(parámetro (\d+)\)/.exec(c.detalle ?? ''); if (m) { met = +m[1]; param = +m[2]; } }
  if (met == null || param == null) throw new Error('esta forma de evolucionar no existe en este juego');
  const d = new Uint8Array(6);
  w16(d, 0, met); w16(d, 2, param); w16(d, 4, dest);
  return d;
}
