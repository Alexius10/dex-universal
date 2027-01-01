// Hack rápido (v0.62): todo en una pantalla, para quien quiere jugar ya. Parte del juego original en las secciones que
// toca y lo calcula todo junto (un solo paso de deshacer):
//  1 Regulación actual (movimientos y/o Pokémon)
//  2 Aleatorio (salvajes, entrenadores, iniciales y regalos, movimientos que aprenden) y evolución sin intercambio (v0.75)
//  3 Dificultad (perfil), sobre los equipos del paso 2 o los del original
//  4 Mejoras del juego (Cristal) y su colocación del Repelente
import { textoVario } from './rom/variocolor.js';
import { proponerMovimientos, aplicarMovimiento, proponerEspecies, aplicarEspecie, CAMPOS_MOV, CAMPOS_ESP } from './actualizar.js';
import { generador, azarSalvajes, azarEntrenadores, azarRegalos, rivalConIniciales, azarHabilidades } from './aleatorio.js';
import { azarAprendizaje } from './aleatorioMovs.js';
import { GRUPOS_LEG, aplicarDificultad, PERFILES, hashTexto } from './dificultad.js';
import { datosRepelente, datosBotiquin, datosRepelente3, MEJORAS_PT, MEJORAS_HG, MEJORAS_BW, MEJORAS_B2, OBJ_EVENTO, CON_IVEV } from './mejoras.js';
import { sinIntercambio } from './evoluciones.js';

/**
 * p: paquete actual del hack (resuelto); base: juego base; fuentes: datos recientes (o null si no se actualiza);
 * o: { regMov, regEsp, salv, ent, reg, movs, evo, perfil, semilla, mejoras: { limite, caramelo, repelente, correr, mt, texto, obediencia, botiquin, mo, recordador } }
 * Devuelve { porSeccion, reglas, fragua, resumen }
 */
export function calcularHackRapido(p0, base, fuentes, o) {
  const p = structuredClone(p0);
  const resumen = [];
  const original = (s, id) => (base[s] ?? []).find(x => x.id === id);
  const toca = new Set();
  // v0.75: los Pokémon también parten del original si se tocan (antes el aleatorio de movimientos partía de los actuales),
  // para que las mismas opciones den siempre el mismo hack
  if (o.regEsp || o.movs || o.evo || o.hab) { p.especies = structuredClone(base.especies); toca.add('especies'); }
  // 1 Regulación actual: desde el original
  if (fuentes && (o.regMov || o.regEsp)) {
    if (o.regMov) {
      p.movimientos = structuredClone(base.movimientos);
      const porMovimiento = (p.reglas?.categoria_dano ?? 'por_tipo') !== 'por_tipo';
      const prop = new Map(proponerMovimientos(p, fuentes, { porMovimiento }).map(x => [x.id, x]));
      const todos = new Set(Object.keys(CAMPOS_MOV));
      p.movimientos = p.movimientos.map(m => (prop.has(m.id) ? aplicarMovimiento(m, prop.get(m.id).cambios, todos) : m));
      resumen.push(`Regulación actual: ${prop.size} movimientos actualizados`);
      toca.add('movimientos');
    }
    if (o.regEsp) {
      const prop = new Map(proponerEspecies(p, fuentes).map(x => [x.id, x]));
      const todos = new Set(Object.keys(CAMPOS_ESP));
      p.especies = p.especies.map(e => (prop.has(e.id) ? aplicarEspecie(e, prop.get(e.id).cambios, todos) : e));
      resumen.push(`Regulación actual: ${prop.size} Pokémon actualizados`);
      toca.add('especies');
    }
  }
  // 2 Aleatorio (misma semilla y mismo orden que la herramienta Aleatorio)
  const rnd = generador(o.semilla), leg = legDeRapido(o);
  let entrenadores = structuredClone(base.entrenadores ?? []);
  if (o.reg && (base.regalos ?? []).length) {
    const r = azarRegalos(p, base.regalos, rnd, { leg });
    const iniciales = new Map(base.regalos.map((x, i) => [x, r[i]]).filter(([x]) => x.inicial).map(([x, n]) => [x.especie, n.especie]));
    p.regalos = r; toca.add('regalos');
    if (!o.ent) { entrenadores = entrenadores.map(t => rivalConIniciales(p, [t], iniciales)[0] ?? t); }
    o._iniciales = iniciales;
    resumen.push('Aleatorio: iniciales y regalos');
  }
  if (o.salv && (base.zonas ?? []).length) { p.zonas = azarSalvajes(p, base.zonas, rnd, { variedad: !!o.variedad, leg }); toca.add('zonas'); resumen.push('Aleatorio: Pokémon salvajes'); }
  if (o.ent && entrenadores.length) { entrenadores = azarEntrenadores(p, base.entrenadores, rnd, { iniciales: o._iniciales ?? null, libre: !!o.libre, leg }); resumen.push(o.libre ? 'Aleatorio: entrenadores (todo al azar)' : 'Aleatorio: entrenadores'); }
  if (o.hab && (base.habilidades ?? []).length) { // v1.06
    const r = azarHabilidades(p, generador((o.semilla ^ 0x4ab1) >>> 0), { fijas: !!o.habFijas, cada: !!o.habCada });
    p.especies = r.especies; toca.add('especies'); resumen.push(o.habCada ? 'Aleatorio: habilidades (cambian al evolucionar)' : 'Aleatorio: habilidades');
  }
  if (o.suelo && (base.objetos_mapa ?? []).length) resumen.push(`Aleatorio: objetos del suelo${o.sueloLibre ? ' (cualquiera)' : ''}`); // v1.80: los pone la receta
  if (o.tiendas && (base.tiendas ?? []).length) resumen.push(`Aleatorio: tiendas${o.tiendasLibre ? ' (cualquiera)' : ''}`); // v2.02: las pone la receta, como las MT
  if (o.mts && (base.maquinas ?? []).length) resumen.push(`Aleatorio: qué enseña cada MT${o.mtsLibre ? ' (cualquier movimiento)' : ''}`);
  if (leg) resumen.push(`Legendarios al azar: ${leg.map(k => GRUPOS_LEG[k].nombre.toLowerCase()).join(', ')}`);
  if (o.movs) {
    const r = azarAprendizaje(p, { modo: 'estadisticas' }, generador(o.semilla ^ 0x5eed));
    const m = new Map(r.map(e => [e.id, e]));
    p.especies = p.especies.map(e => m.get(e.id) ?? e);
    toca.add('especies');
    resumen.push('Aleatorio: movimientos que aprenden (según sus estadísticas)');
  }
  // Evolución sin intercambio (propuesta de lib/evoluciones.js: nivel o piedra). Antes de la dificultad, que evoluciona por nivel
  if (o.evo) {
    const cambiadas = new Map(sinIntercambio(p).map(e => [e.id, e]));
    if (cambiadas.size) { p.especies = p.especies.map(e => cambiadas.get(e.id) ?? e); resumen.push(`Evolución sin intercambio: ${cambiadas.size} Pokémon`); }
  }
  // 3 Dificultad
  // v0.76: perfil propio → o.perfilCfg = { nombre, cfg: { porcentaje, evolucionar, modo, jefes } }
  const pr = o.perfil?.startsWith('propio:') ? o.perfilCfg : null;
  const pf = pr ? { nombre: pr.nombre, porcentaje: pr.cfg.porcentaje, evolucionar: pr.cfg.evolucionar, modo: pr.cfg.modo, jefes: pr.cfg.modo === 'tramos' ? pr.cfg.jefes : pr.cfg.modo === 'sencillo' } : PERFILES[o.perfil];
  let reglaJefes;
  // Memoria de la dificultad (como la herramienta Dificultad): el equipo de partida y la huella del resultado, para que al
  // volver a aplicar la dificultad se parta de antes de ella y no se acumule
  let memoria = null;
  if (pf && entrenadores.length) {
    const antes = entrenadores;
    entrenadores = aplicarDificultad(p, entrenadores, { porcentaje: pf.porcentaje, evolucionar: pf.evolucionar ?? true, jefes: pf.jefes, semilla: o.semilla, libre: !!(o.ent && o.libre) });
    memoria = Object.fromEntries(entrenadores.map((t, i) => [t.id, { h: hashTexto(JSON.stringify(t)), o: antes[i] }]));
    reglaJefes = pf.jefes?.ia || pf.jefes?.curas ? { ia: !!pf.jefes.ia, curas: !!pf.jefes.curas } : null;
    resumen.push(`Dificultad: ${pf.nombre}`);
  }
  if (o.ent || o.reg || pf) { p.entrenadores = entrenadores; toca.add('entrenadores'); }
  // 4 Mejoras del juego
  const reglas = {};
  if (reglaJefes !== undefined) reglas.jefes_cristal = reglaJefes;
  const mj = o.mejoras ?? {};
  // v1.25: Rojo Fuego / Verde Hoja: las mejoras van en reglas.parches_gba
  const jb = base.manifiesto?.juego_base;
  if (['frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(jb)) { // v1.94: Negro y Blanco; v1.33: también Esmeralda; v1.37: Rubí/Zafiro; v1.59: Platino; v1.81: HeartGold y SoulSilver
    const pgAntes = p0.reglas?.parches_gba, pgBase = base.reglas?.parches_gba;
    if (!mj.repelente && pgAntes?.repelente && !pgBase?.repelente) {
      const dr = datosRepelente3(structuredClone(base));
      if (dr) {
        const ids = s => new Set(dr[s].map(x => x.id));
        for (const s of ['objetos_mapa', 'tiendas']) { const i = ids(s); p[s] = (p[s] ?? structuredClone(p0[s] ?? [])).map(x => (i.has(x.id) ? structuredClone(original(s, x.id)) : x)); toca.add(s); }
      }
    }
    const CLAVES = ['limite', 'caramelo', 'repelente', 'correr', 'mt', 'texto', 'obediencia', 'botiquin', 'mo', 'recordador', 'tickets', 'dobles', 'evonac', 'vida', 'miel', 'feebas', 'ivev', 'sinTriples', 'sinDobles', 'reto', 'claves'].filter(k => (jb === 'bw' ? MEJORAS_BW.includes(k) : jb === 'b2w2' ? MEJORAS_B2.includes(k) : /^sin|^reto$|^claves$/.test(k) ? false : jb === 'hgss' ? MEJORAS_HG.includes(k) : ['pt', 'dp'].includes(jb) ? MEJORAS_PT.includes(k) : k === 'evonac' ? jb === 'frlg' : k === 'ivev' ? CON_IVEV.includes(jb) : !['vida', 'miel', 'feebas'].includes(k)));
    if (CLAVES.some(k => mj[k]) || o.variocolor) {
      const pg = {};
      if (o.variocolor) pg.variocolor = o.variocolor; // v2.03
      for (const k of CLAVES) if (mj[k] && k !== 'repelente') pg[k] = true;
      if (mj.recordador) pg.recordador = typeof pgAntes?.recordador === 'object' ? structuredClone(pgAntes.recordador) : { tipo: 'gratis' }; // v1.29: se conserva el coste
      if (mj.limite) pg.topes = {};
      if (pgAntes?.mochila) pg.mochila = structuredClone(pgAntes.mochila); // v1.61: los objetos elegidos a mano se conservan
      if (pgAntes?.salvo && (pg.sinTriples || pg.sinDobles)) pg.salvo = structuredClone(pgAntes.salvo); // v1.94: los combates que se dejaron como en el original
      if (mj.repelente) {
        p.objetos_mapa = structuredClone(base.objetos_mapa ?? []); p.tiendas = structuredClone(base.tiendas ?? []);
        const dr = datosRepelente3(p);
        if (dr) {
          pg.repelente = true;
          const om = new Map(dr.objetos_mapa.map(x => [x.id, x])), tm = new Map(dr.tiendas.map(x => [x.id, x]));
          p.objetos_mapa = p.objetos_mapa.map(x => om.get(x.id) ?? x); p.tiendas = p.tiendas.map(x => tm.get(x.id) ?? x);
          toca.add('objetos_mapa'); toca.add('tiendas');
        }
      }
      // lo que la ROM base ya lleva no se puede quitar: se conserva
      for (const [k, v] of Object.entries(pgBase ?? {})) if (v && pg[k] == null) pg[k] = structuredClone(v);
      reglas.parches_gba = pg;
      resumen.push(`Mejoras del juego: ${[mj.limite && 'límite de nivel', pg.reto && 'modo Reto desde el principio', pg.claves && 'Sistema Clave abierto', mj.caramelo && 'Caramelo Raro infinito', mj.repelente && 'Repelente infinito', mj.correr && 'correr en interiores', mj.mt && 'MT reutilizables', mj.texto && 'texto rápido', mj.obediencia && 'obediencia total', mj.botiquin && 'Botiquín', mj.mo && 'MO sin enseñarlas', mj.recordador && 'recordador de movimientos', mj.tickets && (OBJ_EVENTO.includes(jb) ? 'objetos de evento' : 'tickets de evento'), mj.dobles && 'dobles solo con 2 Pokémon', pg.evonac && 'evolucionar sin la Pokédex Nacional', pg.vida && 'barra de vida rápida', pg.miel && 'árboles de miel sin espera', pg.feebas && 'Feebas en todo su lago', pg.ivev && (['bw', 'b2w2'].includes(jb) ? 'IV y EV a la vista' : 'naturaleza, IV y EV a la vista'), pg.sinTriples && 'triples y rotatorios a individuales', pg.sinDobles && 'dobles a individuales', o.variocolor && `variocolor, ${textoVario(o.variocolor)}`].filter(Boolean).join(', ')}`);
    } else if (pgAntes && !pgBase) reglas.parches_gba = pgAntes.mochila ? { mochila: structuredClone(pgAntes.mochila) } : null;
    else if (pgBase) reglas.parches_gba = structuredClone(pgBase);
    const porSeccion = Object.fromEntries([...toca].map(s => [s, p[s]]));
    return { porSeccion, reglas, fragua: { dificultad: toca.has('entrenadores') ? memoria ?? {} : undefined, difCfg: pf && (pf.porcentaje || pf.jefes) ? { porcentaje: pf.porcentaje, evolucionar: pf.evolucionar ?? true, modo: pf.modo ?? 'tramos', perfil: o.perfil, nombre: pr?.nombre, semilla: o.semilla, jefes: typeof pf.jefes === 'object' ? pf.jefes : null } : undefined }, resumen };
  }
  // Lo que marca el hack rápido es lo que queda: si antes había Repelente infinito y ahora no, los objetos y tiendas que
  // tocó vuelven a como en el original
  if (!mj.repelente && p0.reglas?.parches_cristal?.repelente && !base.reglas?.parches_cristal?.repelente) {
    const dr = datosRepelente(structuredClone(base), original);
    if (dr) {
      const ids = s => new Set(dr[s].map(x => x.id));
      for (const s of ['objetos_mapa', 'tiendas']) { const i = ids(s); p[s] = (p[s] ?? []).map(x => (i.has(x.id) ? structuredClone(original(s, x.id)) : x)); toca.add(s); }
    }
  }
  if (!mj.botiquin && p0.reglas?.parches_cristal?.botiquin && !base.reglas?.parches_cristal?.botiquin) {
    const db = datosBotiquin(structuredClone(base), original);
    if (db) {
      const ids = new Set(db.objetos_mapa.map(x => x.id));
      if (!toca.has('objetos_mapa')) p.objetos_mapa = structuredClone(p0.objetos_mapa ?? []);
      p.objetos_mapa = p.objetos_mapa.map(x => (ids.has(x.id) ? structuredClone(original('objetos_mapa', x.id)) : x));
      p.objetos = (p.objetos ?? []).map(x => (x.id === db.bot ? structuredClone(original('objetos', x.id)) ?? x : x));
      toca.add('objetos_mapa'); toca.add('objetos');
    }
  }
  const quitarMejoras = !Object.values(mj).some(Boolean) && !o.variocolor && !!p0.reglas?.parches_cristal && !base.reglas?.parches_cristal;
  if (Object.values(mj).some(Boolean) || o.variocolor) {
    const pc = { limite: !!mj.limite, caramelo: !!mj.caramelo, topes: {} };
    if (mj.repelente) {
      p.objetos_mapa = structuredClone(base.objetos_mapa ?? []); p.tiendas = structuredClone(base.tiendas ?? []);
      const dr = datosRepelente(p, original);
      if (dr) {
        pc.repelente = true;
        const om = new Map(dr.objetos_mapa.map(x => [x.id, x])), tm = new Map(dr.tiendas.map(x => [x.id, x]));
        p.objetos_mapa = p.objetos_mapa.map(x => om.get(x.id) ?? x); p.tiendas = p.tiendas.map(x => tm.get(x.id) ?? x);
        toca.add('objetos_mapa'); toca.add('tiendas');
      }
    }
    if (mj.correr) pc.correr = true;
    if (mj.mt) pc.mt = true;
    if (mj.texto) pc.texto = true;
    if (mj.obediencia) pc.obediencia = true;
    if (mj.mo) pc.mo = true;
    if (mj.recordador) pc.recordador = p0.reglas?.parches_cristal?.recordador ?? { tipo: 'gratis' }; // v0.97
    if (mj.botiquin) {
      p.objetos_mapa = p.objetos_mapa ?? structuredClone(base.objetos_mapa ?? []);
      if (!toca.has('objetos_mapa')) p.objetos_mapa = structuredClone(base.objetos_mapa ?? []);
      const db = datosBotiquin(p, original);
      if (db) {
        pc.botiquin = true;
        const om = new Map(db.objetos_mapa.map(x => [x.id, x]));
        p.objetos_mapa = p.objetos_mapa.map(x => om.get(x.id) ?? x);
        p.objetos = (p.objetos ?? []).map(x => db.objetos.find(y => y.id === x.id) ?? x);
        toca.add('objetos_mapa'); toca.add('objetos');
      }
    }
    if (o.variocolor) pc.variocolor = o.variocolor; // v2.03
    if (p0.reglas?.parches_cristal?.gsball) pc.gsball = true; // no es opción del Hack rápido: se conserva
    reglas.parches_cristal = pc;
    resumen.push(`Mejoras del juego: ${[mj.limite && 'límite de nivel', mj.caramelo && 'Caramelo Raro infinito', mj.repelente && 'Repelente infinito', mj.correr && 'correr con B', mj.mt && 'MT reutilizables', mj.texto && 'texto rápido', mj.obediencia && 'obediencia total', mj.botiquin && 'Centro Pokémon portátil', mj.mo && 'MO sin enseñarlas', mj.recordador && 'recordador de movimientos', o.variocolor && `variocolor, ${textoVario(o.variocolor)}`].filter(Boolean).join(', ')}`);
  }
  if (quitarMejoras) reglas.parches_cristal = null;
  const porSeccion = Object.fromEntries([...toca].map(s => [s, p[s]]));
  return { porSeccion, reglas, fragua: { dificultad: toca.has('entrenadores') ? memoria ?? {} : undefined, difCfg: pf && (pf.porcentaje || pf.jefes) ? { porcentaje: pf.porcentaje, evolucionar: pf.evolucionar ?? true, modo: pf.modo ?? 'tramos', perfil: o.perfil, nombre: pr?.nombre, semilla: o.semilla, jefes: typeof pf.jefes === 'object' ? pf.jefes : null } : undefined }, resumen };
}

/** v2.02: grupos de legendarios marcados (o null) */
export function legDeRapido(o) { const l = [['men', o.legMen], ['may', o.legMay], ['sin', o.legSin]].filter(x => x[1]).map(x => x[0]); return l.length && (o.salv || o.ent || o.reg) ? l : null; }

/** v0.83: las opciones del Hack rápido como receta completa (lo que no se marca queda fuera de la receta). */
export function recetaDeRapido(o) {
  const pr = o.perfil?.startsWith('propio:') ? o.perfilCfg : null;
  const pf = pr ? { nombre: pr.nombre, porcentaje: pr.cfg.porcentaje, evolucionar: pr.cfg.evolucionar, modo: pr.cfg.modo, jefes: pr.cfg.modo === 'tramos' ? pr.cfg.jefes : null } : PERFILES[o.perfil];
  const r = {
    regulacion: o.regMov || o.regEsp ? { movs: o.regMov ? { campos: null } : null, esp: o.regEsp ? { campos: null } : null } : null,
    aleatorio: o.salv || o.ent || o.reg || o.movs || o.hab || o.suelo || o.tiendas || o.mts ? { salv: !!o.salv, ...(o.salv && o.variedad ? { variedad: true } : {}), ent: !!o.ent, ...(o.ent && o.libre ? { libre: true } : {}), reg: !!o.reg, movs: !!o.movs, ...(o.hab ? { hab: true, ...(o.habFijas ? { habFijas: true } : {}), ...(o.habCada ? { habCada: true } : {}) } : {}), ...(o.suelo ? { suelo: o.sueloLibre ? 'libre' : 'parecido' } : {}), ...(o.tiendas ? { tiendas: o.tiendasLibre ? 'libre' : 'parecido', ...(o.tiendasTodo ? { tiendasTodo: true } : {}) } : {}), ...(o.mts ? { mts: o.mtsLibre ? 'libre' : true } : {}), ...(legDeRapido(o) ? { leg: legDeRapido(o) } : {}), mo: { modo: 'estadisticas' }, semilla: o.semilla } : null,
    evo: o.evo ? true : null,
    dificultad: null,
  };
  if (pf) { // v0.87: también Normal (mismos niveles, sin repetidos)
    const modo = pr ? pf.modo : pf.jefes ? (typeof pf.jefes === 'object' ? 'tramos' : 'sencillo') : 'no';
    r.dificultad = { porcentaje: pf.porcentaje, evolucionar: pf.evolucionar ?? true, modo, perfil: o.perfil, nombre: pr?.nombre, semilla: o.semilla, jefes: typeof pf.jefes === 'object' ? pf.jefes : null };
  }
  return r;
}
