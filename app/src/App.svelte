<script>
  import { soloSuyas } from './lib/mejoras.js';
  import Avisos from './components/Avisos.svelte'; // v1.45
  import { grupo } from './lib/autoguardar.svelte.js'; // v1.47
  import { contexto, fallo } from './lib/informe.js';
  import { avisar, ui, cerrarDialogo } from './lib/dialogo.svelte.js';
  import { alCambiarEnOtraPestana, hayAlmacen } from './lib/datos.js';
  import Icono from './components/Icono.svelte';
  import { cargarSprites, borrarSprites, sprites } from './lib/sprites.svelte.js';
  import { juegoSprites } from './lib/sprites-web.js';
  import { COLOR_JUEGO } from './lib/juegos-color.js';
  import AvisoSprites from './components/AvisoSprites.svelte';
  import { onMount } from 'svelte';
  import { difEspecie, difMovimiento } from './lib/diferencias.js';
  import { esLimpia } from './lib/resumenHack.js';
  import { capaDe, resumenReceta, cargarResuelto, validar, indexar, listarImportados, guardarImportado, borrarImportado, olvidarCrudo, resolver, fijarEntidad, restaurarEntidad, fijarCelda, nuevoHijo, eliminarEntidad, restaurarEliminado, idLibre, aprendizajeDe, listarCopias, guardarCopia, borrarCopias } from './lib/datos.js';
  import Pokedex from './components/Pokedex.svelte';
  import Especie from './components/Especie.svelte';
  import Movimientos from './components/Movimientos.svelte';
  import Movimiento from './components/Movimiento.svelte';
  import Tipos from './components/Tipos.svelte';
  import Paquetes from './components/Paquetes.svelte';
  import Partida from './components/Partida.svelte';
  import PokemonPartida from './components/PokemonPartida.svelte';
  import { leerPartida, pkDe, escribirPokemon, plano, escribirMochila, escribirDinero, huecosCaja, anadirAlEquipo, cajasVacias, datosEntrenador, escribirCajas, vaciarCajaHuevos, moverPk, soltarPk, dejarPk, nombrarCaja, FORMATOS } from './lib/sav/partida.js'; // v2.07: todas las generaciones
  import { sortearHuevos } from './lib/sav/huevos.js';
  import Mochila from './components/Mochila.svelte';
  import CrearHack from './components/CrearHack.svelte';
  import Dialogos from './components/Dialogos.svelte';
  import Ajustes from './components/Ajustes.svelte';
  import { pantalla } from './lib/pantalla.svelte.js';
  import { confirmar } from './lib/dialogo.svelte.js';
  import { choquesConReceta, quitarChoques } from './lib/receta.js';
  import { tiendasConRepelente } from './lib/objetosAzar.js';
  import { expParaNivel, nivelDeExp, calcularStats, umbralGenero, generoDePID, indiceForma, FORMAS_LIBRES } from './lib/sav/pk5.js';
  import { numEn, dosHabs, generoDe } from './lib/sav/pk3.js'; // v2.10

  // v0.73: 5 pestañas; «Datos» agrupa Movimientos y Tipos. Ajustes se abre desde la cabecera
  const VISTAS = [['hack', 'Hack'], ['partida', 'Partida'], ['pokedex', 'Pokédex'], ['datos', 'Datos'], ['juegos', 'Juegos']];
  const VALIDAS = ['hack', 'partida', 'pokedex', 'movimientos', 'tipos', 'juegos', 'ajustes'];
  const DATOS = [['movimientos', 'Movimientos'], ['tipos', 'Tipos']];
  let ultimaDatos = $state('movimientos');
  // Cabecera de cada pantalla principal (v0.44); {j} = juego activo
  const CABECERAS = {
    pokedex: ['Pokédex', 'Pokémon de {j}. Toca uno para ver o editar su ficha.'],
    movimientos: ['Movimientos', 'Movimientos de {j}. Toca uno para ver o editar su ficha.'],
    tipos: ['Tipos', 'Tabla de tipos de {j} y calculadora de debilidades.'],
    partida: ['Partida', 'Abre tu archivo de guardado (.sav) para ver y editar tu equipo y tus cajas.'],
    juegos: ['Juegos', 'El juego activo decide qué datos ves en Pokédex, Movimientos y Tipos, y con qué datos se valida tu partida.'],
    ajustes: ['Ajustes', 'Apariencia, novedades y acerca de Fragua.'],
  };
  let indice = $state.raw([]), importados = $state.raw([]);
  let actual = $state(''), ix = $state.raw(null), validacion = $state.raw(null);
  // edCapa (v0.83): el juego base con la receta del hack aplicada; los cambios a mano se guardan como diferencias sobre ella
  let edHijo = $state.raw(null), edBase = $state.raw(null), edCapa = $state.raw(null);
  let cargando = $state(true), error = $state(''), mensaje = $state('');
  let vista = $state('hack'), pila = $state([]);
  let mapa = $state.raw(null), sav = $state.raw(null);
  let fPoke = $state({ texto: '', tipo: '', formas: true, mod: false }), fMov = $state({ texto: '', tipo: '', cat: '' }), selTipos = $state(['', '']);

  const leerHash = () => { let h = location.hash.slice(1); if (h === 'paquetes') h = 'juegos'; if (h === 'datos') h = 'movimientos'; if (VALIDAS.includes(h)) { vista = h; pila = []; if (h === 'movimientos' || h === 'tipos') ultimaDatos = h; } };
  // v1.45: cada pestaña se apila en el historial: «atrás» vuelve a la anterior en vez de salir de la app
  function irVista(v) {
    if (v === 'hack' && vista === 'hack' && history.state?.sec) { history.back(); return; } // la pestaña Hack, desde una sección, vuelve al inicio del hack
    if (v === 'datos') v = ultimaDatos; if (v === 'movimientos' || v === 'tipos') ultimaDatos = v; const otra = v !== vista; vista = v; pila = []; try { history[otra ? 'pushState' : 'replaceState'](null, '', '#' + v); } catch { location.hash = v; } scrollTo(0, 0); }
  // Las fichas abiertas se apilan también en el historial: el botón «atrás» del móvil vuelve a la anterior
  function apilar(x) { pila = [...pila, x]; try { history.pushState({ ficha: pila.length }, ''); } catch { /* sin historial */ } scrollTo(0, 0); }
  function abrir(tipo, id) {
    // v0.73: en PC ancho, con la lista al lado, elegir otro de la lista sustituye la ficha en vez de apilarla
    const top = pila.at(-1);
    if (enDosColumnas && pila.length === 1 && top?.tipo === tipo) { pila = [{ tipo, id }]; return; }
    apilar({ tipo, id });
  }
  function volver() { if (history.state?.ficha) history.back(); else pila = pila.slice(0, -1); }
  function alVolverAtras() {
    if (ui.dialogo) cerrarDialogo(false);
    if (pila.length) pila = pila.slice(0, -1);
    else if (history.state?.ficha) history.back(); // ficha que ya no está abierta: se salta
  }

  async function elegir(id) {
    cargando = true; error = '';
    try {
      const p = await cargarResuelto(id, importados);
      validacion = validar(p);
      if (validacion.errores.length) { error = `El paquete tiene ${validacion.errores.length} errores; revisa Paquetes.`; }
      ix = await conReferencia(conJuegos(indexar(p))); actual = id; pila = []; revision++;
      pasado = []; futuro = [];
      const imp = importados.find(x => x.manifiesto.id === id);
      if (imp?.manifiesto.extiende) { const b = await cargarResuelto(imp.manifiesto.extiende, importados), h = soloSuyas(imp, b.manifiesto.juego_base); edHijo = h; edBase = b; edCapa = await capaDe(b, h, importados); } // v2.04: sin mejoras de otro juego
      else { edHijo = null; edBase = null; edCapa = null; }
      // Sprites: los del juego leído de una ROM (también para sus copias editables)
      let sid = id;
      for (let x = imp; x?.manifiesto.extiende; x = importados.find(y => y.manifiesto.id === x.manifiesto.extiende)) sid = x.manifiesto.extiende;
      await cargarSprites(importados.some(x => x.manifiesto.id === sid) ? sid : null);
      // Sprites por defecto (internet) del juego oficial correspondiente
      let of = id;
      for (let k = 0, x = imp; x && k < 10; k++) { of = x.manifiesto.comparar_con ?? x.manifiesto.extiende; x = importados.find(y => y.manifiesto.id === of); }
      sprites.web = juegoSprites(of);
      document.documentElement.style.setProperty('--juego', COLOR_JUEGO[of] ?? '#d42a3c');
      try { localStorage.setItem('dex-paquete', id); } catch {}
    } catch (e) { error = e.message; }
    cargando = false;
  }

  async function importar(file) {
    mensaje = '';
    if (!file) return;
    try {
      const p = JSON.parse(await file.text(), (k, v) => (k === '__proto__' ? undefined : v));
      if (typeof p?.manifiesto?.id !== 'string' || !p.manifiesto.id) throw new Error('Falta manifiesto.id');
      if (indice.some(i => i.id === p.manifiesto.id)) throw new Error(`El id "${p.manifiesto.id}" coincide con un paquete oficial; usa otro`);
      olvidarCrudo(p.manifiesto.id);
      importados = [...importados.filter(x => x.manifiesto.id !== p.manifiesto.id), p];
      try { await guardarImportado(p); } catch { mensaje = 'Importado solo para esta sesión (el navegador no permite guardarlo). '; }
      await elegir(p.manifiesto.id);
      mensaje += error ? '' : `Paquete "${p.manifiesto.nombre ?? p.manifiesto.id}" cargado.`;
    } catch (e) { mensaje = 'No se pudo importar: ' + e.message; }
  }
  function conJuegos(x) {
    const m = new Map([...indice.map(i => [i.id, i.nombre.replace(/^Pokémon:? /, '')]), ...importados.map(p => [p.manifiesto.id, p.manifiesto.nombre])]);
    x.nombreJuego = id => m.get(id) ?? id;
    return x;
  }
  // Juego oficial de referencia para marcar los cambios de un hack (paquetes leídos de ROM)
  const cacheRef = new Map();
  async function conReferencia(x) {
    const m = x.p.manifiesto;
    // v1.34: un hack hecho con Fragua sobre una ROM se compara con esa ROM (lo ámbar = lo que cambia tu hack); una ROM
    // limpia verificada no se compara con nada (sus diferencias con los datos de referencia no son cambios); el resto
    // (ROM de un hack ajeno, juegos sin ROM) sigue comparándose con el juego oficial.
    const imp = importados.find(y => y.manifiesto.id === m.id);
    const baseRom = imp?.manifiesto.extiende ? importados.find(y => y.manifiesto.id === imp.manifiesto.extiende && y.manifiesto.lectura) : null;
    const leida = m.autor === 'Extraído de la ROM del usuario' && !imp?.manifiesto.extiende;
    let refId = baseRom ? baseRom.manifiesto.id : m.comparar_con ?? (leida ? 'negro-blanco' : null);
    if (leida && esLimpia(m.lectura?.crc32)) refId = null;
    x.ref = null; x.difEsp = new Map(); x.difMov = new Map(); x.refEtiqueta = baseRom ? 'original' : 'oficial';
    if (!refId || refId === m.id) return x;
    try {
      const clave = baseRom ? `${refId}@${baseRom.manifiesto.lectura?.lector ?? 0}` : refId;
      if (!cacheRef.has(clave)) cacheRef.set(clave, indexar(await cargarResuelto(refId, importados)));
      const ref = cacheRef.get(clave);
      x.ref = ref; x.refNombre = baseRom ? 'tu ROM original' : x.nombreJuego(refId);
      // Lo que no existe en el juego de referencia (p. ej. Pokémon de generaciones posteriores en un hack)
      // se compara con el juego oficial más reciente que lo tenga
      const extra = [];
      const sinRef = x.p.especies.some(e => !ref.especies.has(e.id) && !e.nuevo_hack);
      if (sinRef) for (const id of ['escarlata-purpura', 'espada-escudo', 'ultrasol-ultraluna']) {
        try {
          if (!cacheRef.has(id)) cacheRef.set(id, indexar(await cargarResuelto(id, importados)));
          extra.push([id, cacheRef.get(id)]);
        } catch { /* juego no disponible */ }
      }
      const opc = { sinHabilidades: !!m.lectura?.habilidades_dudosas };
      for (const e of x.p.especies) {
        let r = ref, rid = null;
        if (!r.especies.has(e.id)) { const f = extra.find(([, ix2]) => ix2.especies.has(e.id)); if (!f) continue; [rid, r] = f; }
        const d = difEspecie(e, r.especies.get(e.id), rid ? { ...opc, soloBasicos: true } : opc);
        if (d?.hay) { if (rid) d.refNombre = x.nombreJuego(rid); x.difEsp.set(e.id, d); }
      }
      for (const mv of x.p.movimientos) {
        let o = ref.movimientos.get(mv.id), rid = null;
        if (!o) { const f = extra.find(([, ix2]) => ix2.movimientos.has(mv.id)); if (f) { o = f[1].movimientos.get(mv.id); rid = f[0]; } }
        const d = difMovimiento(mv, o);
        if (d?.hay) { if (rid) d.refNombre = x.nombreJuego(rid); x.difMov.set(mv.id, d); }
      }
    } catch { x.ref = null; }
    return x;
  }
  // ---- edición
  // Historial para deshacer y rehacer (v0.48): estados anteriores del hack activo, solo en esta sesión
  let pasado = $state.raw([]), futuro = $state.raw([]);
  // v1.47: revision cambia cuando los datos cambian por fuera de un editor (deshacer, receta, otra pestaña…): los editores abiertos se
  // vuelven a crear con lo nuevo. Los guardados automáticos de un mismo editor se juntan en un paso de deshacer (grupo.clave).
  let revision = $state(0), ultClave = null, porFuera = false;
  async function aplicar(nuevo, { historial = true } = {}) {
    nuevo = soloSuyas(nuevo, edBase?.manifiesto.juego_base);
    const id = nuevo.manifiesto.id, clave = historial ? grupo.clave : null, previo = edHijo;
    if (historial && edHijo && edHijo.manifiesto.id === id) { if (!clave || clave !== ultClave) pasado = [...pasado.slice(-39), edHijo]; futuro = []; }
    ultClave = clave; if (!clave) porFuera = true;
    // Desde aquí el siguiente cambio ya parte de este, aunque el cálculo de abajo no haya terminado (antes, dos seguidos podían pisarse)
    edHijo = nuevo; olvidarCrudo(id);
    let capa;
    try { capa = await capaDe(edBase, nuevo, importados); } catch (e) { if (edHijo === nuevo) edHijo = previo; throw e; }
    if (edHijo !== nuevo) return; // ya hay otro cambio más nuevo, que incluye este
    importados = importados.map(p => (p.manifiesto.id === id ? nuevo : p));
    edCapa = capa;
    const p = resolver(capa, nuevo);
    validacion = validar(p); ix = await conReferencia(conJuegos(indexar(p)));
    if (porFuera) { porFuera = false; revision++; }
    try { await guardarImportado(nuevo); } catch { error = 'No se pudo guardar en este navegador; exporta el .json para no perder los cambios.'; }
  }
  const ed = $derived({
    revision,
    activo: !!edHijo,
    // Hack sobre una ROM leída: no se pueden añadir Pokémon ni movimientos (solo sustituir los que hay)
    deRom: !!edHijo && edBase?.manifiesto?.lectura != null,
    modificado: (s, id) => !!edHijo?.[s]?.some(e => e.id === id),
    nuevo: (s, id) => !!edHijo && !edBase?.[s]?.some(e => e.id === id) && !!edHijo[s]?.some(e => e.id === id),
    guardar: (s, ent) => aplicar(fijarEntidad(edHijo, edCapa, s, ent)),
    guardarVarios: (s, lista, fragua = null) => { let h = edHijo; for (const ent of lista) h = fijarEntidad(h, edCapa, s, ent); if (fragua) h = { ...h, fragua: { ...(h.fragua ?? {}), ...fragua } }; return aplicar(h); },
    restaurar: (s, id) => aplicar(restaurarEntidad(edHijo, s, id)),
    // Guarda listas de varias secciones de una vez: { especies: [...], tiendas: [...] }
    guardarMuchos: porSeccion => { let h = edHijo; for (const [s, lista] of Object.entries(porSeccion)) for (const ent of lista) h = fijarEntidad(h, edCapa, s, ent); return aplicar(h); },
    // División física/especial (Cristal): activa la regla y guarda las categorías dadas; al desactivar, quita también las categorías de los movimientos
    // Reglas propias del hack (v0.51: parches_cristal); valor null la quita
    fijarRegla: (clave, valor) => {
      const h = structuredClone(edHijo);
      if (valor == null) { if (h.reglas) { delete h.reglas[clave]; if (!Object.keys(h.reglas).length) delete h.reglas; } }
      else h.reglas = { ...(h.reglas ?? {}), [clave]: valor };
      return aplicar(h);
    },
    // Valor actual de una regla (del hack o, si no la cambia, del juego base), leído en el momento: no espera a que se recalcule ix
    regla: clave => structuredClone($state.snapshot(edHijo?.reglas?.[clave] ?? edBase?.reglas?.[clave] ?? null)),
    // Receta por capas (v0.83). receta(): la actual. fijarReceta(cambios, extra): cambia capas (valor null la quita) y,
    // en el mismo paso de deshacer, reglas y datos de Fragua. Si hay cambios a mano en campos que la nueva receta cambia,
    // pregunta si quitarlos (si se dejan, siguen mandando y taparían la receta en esos campos).
    receta: () => structuredClone($state.snapshot(edHijo?.receta ?? {})),
    capa: (s, id) => edCapa?.[s]?.find(e => e.id === id) ?? null,
    resumenReceta: () => resumenReceta(edBase, edHijo),
    fijarReceta: async (cambios, { reglas = {}, fragua = null, datos = {}, preguntar = true } = {}) => {
      let h = structuredClone($state.snapshot(edHijo));
      const r = { ...(h.receta ?? {}) };
      for (const [k, v] of Object.entries(cambios)) { if (v == null || v === false) delete r[k]; else r[k] = v; }
      if (Object.keys(r).length) h.receta = r; else delete h.receta;
      for (const [k, v] of Object.entries(reglas)) {
        if (v == null) { if (h.reglas) { delete h.reglas[k]; if (!Object.keys(h.reglas).length) delete h.reglas; } }
        else h.reglas = { ...(h.reglas ?? {}), [k]: v };
      }
      if (fragua) { h.fragua = { ...(h.fragua ?? {}) }; for (const [k, v] of Object.entries(fragua)) { if (v == null) delete h.fragua[k]; else h.fragua[k] = v; } if (!Object.keys(h.fragua).length) delete h.fragua; }
      const nueva = await capaDe(edBase, h, importados);
      for (const [s, lista] of Object.entries(datos)) for (const ent of lista) h = fijarEntidad(h, nueva, s, ent);
      // v2.02: tiendas al azar con el Repelente infinito: las listas que puso la mejora se quitan antes de buscar choques y, si hacen falta, vuelven después
      const tr = Object.hasOwn(cambios, 'aleatorio') && ((h.reglas?.parches_gba?.repelente && !edBase.reglas?.parches_gba?.repelente) || (h.reglas?.parches_cristal?.repelente && !edBase.reglas?.parches_cristal?.repelente)) ? tiendasConRepelente(edBase, nueva, h, !!h.receta?.aleatorio?.tiendas) : null;
      for (const id of tr?.quitar ?? []) h = restaurarEntidad(h, 'tiendas', id);
      const choques = choquesConReceta(h, edCapa, nueva);
      h = quitarChoques(h, choques, 'sobran');
      if (choques.n && preguntar && await confirmar({ titulo: '¿Quitar los cambios a mano que tapan la receta?', texto: `Hay ${choques.n === 1 ? 'un cambio a mano' : `${choques.n} cambios a mano`} en lo mismo que cambia ahora la receta. Los cambios a mano mandan siempre: si los dejas, ahí no se verá la receta.`, lista: choques.lista, si: 'Quitarlos', no: 'Dejarlos' })) h = quitarChoques(h, choques);
      for (const t of tr ? tiendasConRepelente(edBase, nueva, h, !!h.receta?.aleatorio?.tiendas).poner : []) h = fijarEntidad(h, nueva, 'tiendas', t);
      return aplicar(h);
    },
    // Regla + cambios de datos en un solo paso de deshacer (v0.52: Repelente infinito coloca y retira objetos)
    reglaYDatos: (clave, valor, porSeccion = {}, restaurar = [], fragua = null) => {
      let h = structuredClone(edHijo);
      if (valor == null) { if (h.reglas) { delete h.reglas[clave]; if (!Object.keys(h.reglas).length) delete h.reglas; } }
      else h.reglas = { ...(h.reglas ?? {}), [clave]: valor };
      for (const [s, lista] of Object.entries(porSeccion)) for (const ent of lista) h = fijarEntidad(h, edCapa, s, ent);
      for (const [s, id] of restaurar) h = restaurarEntidad(h, s, id);
      if (fragua) h = { ...h, fragua: { ...(h.fragua ?? {}), ...fragua } };
      return aplicar(h);
    },
    division: (activar, lista = []) => {
      let h = structuredClone(edHijo);
      if (activar) h.reglas = { ...(h.reglas ?? {}), categoria_dano: 'por_movimiento' };
      else {
        if (h.reglas) { delete h.reglas.categoria_dano; if (!Object.keys(h.reglas).length) delete h.reglas; }
        h.movimientos = (h.movimientos ?? []).map(({ categoria, ...r }) => r).filter(m => Object.keys(m).length > 1);
        if (!h.movimientos.length) delete h.movimientos;
      }
      for (const ent of lista) h = fijarEntidad(h, edCapa, 'movimientos', ent);
      return aplicar(h);
    },
    restaurarSeccion: s => ed.restaurarSecciones([s]),
    // Vuelve al original varias secciones (con copia de seguridad antes)
    restaurarSecciones: async (ss, motivo = 'Antes de volver una sección al original') => {
      await copiaSegura(motivo);
      const h = structuredClone(edHijo);
      for (const s of ss) { delete h[s]; if (h.eliminar) delete h.eliminar[s]; }
      // Si se vuelven al original los entrenadores, se olvida también la memoria de la dificultad
      if (ss.includes('entrenadores') && h.fragua) { delete h.fragua.dificultad; if (!Object.keys(h.fragua).length) delete h.fragua; }
      if (h.eliminar && !Object.keys(h.eliminar).length) delete h.eliminar;
      return aplicar(h);
    },
    // Empezar de nuevo: el hack vuelve a ser igual que el juego base (mismo nombre); antes se guarda una copia
    empezarDeNuevo: async () => { await copiaSegura('Antes de empezar de nuevo'); return aplicar({ manifiesto: structuredClone(edHijo.manifiesto) }); },
    deshacer: () => { if (!pasado.length) return; const prev = pasado.at(-1); pasado = pasado.slice(0, -1); futuro = [...futuro, edHijo]; return aplicar(prev, { historial: false }); },
    rehacer: () => { if (!futuro.length) return; const sig = futuro.at(-1); futuro = futuro.slice(0, -1); pasado = [...pasado, edHijo]; return aplicar(sig, { historial: false }); },
    nDeshacer: pasado.length, nRehacer: futuro.length,
    copia: motivo => copiaSegura(motivo),
    copias: () => listarCopias(edHijo.manifiesto.id),
    restaurarCopia: async c => { await copiaSegura('Antes de restaurar una copia'); return aplicar({ ...structuredClone(c.hijo), manifiesto: structuredClone(edHijo.manifiesto) }); },
    duplicarHack: nombre => duplicarHack(nombre),
    exportar: () => descargarJSON(edHijo),
    original: (s, id) => edBase?.[s]?.find(e => e.id === id) ?? null,
    celda: (a, d, v) => aplicar(fijarCelda(edHijo, edCapa, a, d, v)),
    celdaModificada: (a, d) => edHijo?.tabla_tipos?.[a]?.[d] !== undefined,
    eliminar: async (s, id) => { await aplicar(eliminarEntidad(edHijo, edCapa, s, id)); pila = pila.filter(x => x.id !== id); },
    duplicar: (s, ent) => {
      const c = { ...structuredClone(ent), nombre: `${ent.nombre} (copia)` };
      if (s === 'especies') { const { heredado, ...ap } = aprendizajeDe(ix, ent); c.aprendizaje = structuredClone(ap); }
      return crear(s, c);
    },
    crearEspecie: nombre => {
      const r = ix.reglas, max = Math.max(0, ...ix.p.especies.map(e => e.numero ?? 0));
      const e = { nombre, numero: max + 1, tipos: [ix.p.tipos[0].id], stats: Object.fromEntries(r.stats.map(s => [s, 50])),
        habilidades: [], crecimiento: 'medio', ratio_captura: 45, evoluciones: [], aprendizaje: { nivel: [], maquinas: [], huevo: [], tutor: [] } };
      if (r.genero) e.ratio_hembra = 0.5;
      return crear('especies', e);
    },
    crearMovimiento: nombre => crear('movimientos', { nombre, tipo: ix.p.tipos[0].id, categoria: ix.reglas.categoria_dano === 'por_tipo' ? null : 'fisico',
      potencia: 40, precision: 100, pp: 20, prioridad: 0, efecto: null, descripcion: '', descripcion_de: null, descripcion_cambio: false }),
  });
  async function crear(s, ent) {
    const usados = new Set([...ix.p[s].map(x => x.id), ...edBase[s].map(x => x.id)]);
    const id = idLibre(ent.nombre.replace(/ \(copia\)$/, '-copia'), usados);
    const nueva = { ...ent, id };
    delete nueva.forma_de; delete nueva.tipo_forma; delete nueva.requiere_objeto; delete nueva.indice_juego; delete nueva.indice_personal; delete nueva.indice_forma;
    await aplicar(fijarEntidad(edHijo, edCapa, s, nueva));
    abrir(s === 'especies' ? 'especie' : 'movimiento', id);
  }
  // Copia de seguridad del hack activo; si el navegador no deja guardarla, se sigue sin ella
  async function copiaSegura(motivo) { if (!edHijo) return null; try { return await guardarCopia($state.snapshot(edHijo), motivo); } catch { return null; } }
  function descargarJSON(p) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(p, null, 1)], { type: 'application/json' }));
    a.download = `${p.manifiesto.id}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }
  // Duplicar el hack activo con otro nombre (v0.48): mismos cambios, id nuevo
  async function duplicarHack(nombre) {
    const usados = new Set([...indice.map(x => x.id), ...importados.map(x => x.manifiesto.id)]);
    const id = idLibre(nombre, usados);
    const h = { ...structuredClone($state.snapshot(edHijo)), manifiesto: { ...structuredClone(edHijo.manifiesto), id, nombre } };
    importados = [...importados, h];
    try { await guardarImportado(h); } catch { mensaje = 'Duplicado solo para esta sesión (el navegador no permite guardarlo).'; }
    await elegir(id);
  }
  const nombreBase = (s, id) => edBase?.[s]?.find(x => x.id === id)?.nombre ?? id;
  async function crearHack(id, nombre, baseId) {
    const h = nuevoHijo(id, nombre, baseId);
    // Pide al navegador que no borre los datos guardados (hacks) cuando falte espacio
    try { await navigator.storage?.persist?.(); } catch { /* no disponible */ }
    importados = [...importados, h];
    try { await guardarImportado(h); } catch { mensaje = 'Creado solo para esta sesión (el navegador no permite guardarlo).'; }
    await elegir(id);
  }

  function abrirPk(pk, especieDe) { apilar({ tipo: 'pk', pk, especieDe }); }
  const cargarOficial = id => cargarResuelto(id, importados);
  let nombresCache = null;
  const mapasCache = {};
  // Índices internos por generación (para leer ROMs)
  const cargarMapa = async g => (g === 5 && mapa) ? mapa : (mapasCache[g] ??= await (await fetch(`mapas/gen${g}.json`)).json());
  const cargarNombres = async () => (nombresCache ??= await (await fetch('mapas/nombres.json')).json());
  // Índices internos del juego activo: los del paquete leído de la ROM o, si no, los originales de Gen 5
  // v2.07: con una partida de otra generación, sobre los de la suya (mapaSav). El bolsillo de cada objeto, siempre el de esa generación
  let mapaSav = $state.raw(null);
  const mapaDe = $derived(sav && mapaSav?.gen === sav.gen ? mapaSav.m : mapa);
  const mapaJuego = $derived(mapaDe && ix?.p.indices_juego ? { ...mapaDe, ...ix.p.indices_juego, naturalezas: mapaDe.naturalezas, tipos: mapaDe.tipos, bolsillos: { ...ix.p.indices_juego.bolsillos, ...(mapaSav ? mapaDe.bolsillos : {}) } } : mapaDe);
  // v2.06: la especie (y forma) de un Pokémon de la partida en los datos cargados
  const numJuego = e => numEn(e, sav?.gen);
  const especieSav = pk => (pk.forma && ix.p.especies.find(e => numJuego(e) === pk.especie && e.forma_de && indiceForma(e) === pk.forma)) || ix.p.especies.find(e => numJuego(e) === pk.especie && !e.forma_de);
  const juegoSav = () => ix.p.manifiesto.juego_base ?? Object.values(FORMATOS).find(f => f.oficial === ix.p.manifiesto.id)?.clave ?? null;
  /** Abre una partida; si los datos puestos son de otro juego, cambia a los oficiales del suyo. Devuelve el aviso, si lo hay */
  async function abrirSav(buf, archivo) {
    const r = leerPartida(buf), f = FORMATOS[r.juego]; let aviso = '';
    if (juegoSav() !== r.juego) { await elegir(f.oficial); if (error) throw new Error(error); aviso = `La partida es de ${f.nombre}: se ha cambiado a los datos oficiales de ese juego. Si juegas un hack, carga su ROM.`; }
    mapaSav = r.gen === 5 ? null : { gen: r.gen, m: await cargarMapa(r.gen) };
    sav = { ...r, archivo, buf, original: buf, cambios: 0, historia: [] };
    return aviso;
  }
  const completar = d => { const e = especieSav(pkDe(sav.buf).leerCampos(d)); if (!e) throw new Error('Ese Pokémon no está en los datos del juego cargado.'); return pkDe(sav.buf).completar(d, e); };
  // Organizar equipo y cajas
  const organizar = {
    mover: (de, a) => { const r = moverPk(sav.buf, de, a, completar); if (r.buf !== sav.buf) aplicarSav(r.buf); },
    soltar: l => { aplicarSav(soltarPk(sav.buf, l)); },
    duplicar: (l, caja) => { aplicarSav(dejarPk(sav.buf, plano(sav.buf, l), l.tipo === 'caja' ? l.caja : caja).buf); },
    nombrar: (caja, n) => { aplicarSav(nombrarCaja(sav.buf, caja, n)); },
    guardar: (pk, nombre) => bajar(plano(sav.buf, pk.lugar).slice(0, pkDe(sav.buf).tamCaja), `${nombre.replace(/[^\p{L}\p{N} ._-]/gu, '') || 'Pokemon'}.${sav.ext}`),
    async meter(archivos, caja) {
      let buf = sav.buf, n = 0; const mal = [], max = sav.maxObjeto, cartas = sav.cartas ?? [137, 148], PK = pkDe(buf);
      for (const a of archivos) try {
        const ext = /\.(pk\d+)$/i.exec(a.name)?.[1].toLowerCase(); if (ext && ext !== sav.ext) throw new Error(`es de otra generación (.${ext}); esta partida usa .${sav.ext}`);
        let d = PK.leerArchivo(new Uint8Array(await a.arrayBuffer())); const c = PK.leerCampos(d), e = especieSav(c);
        if (!e || (c.forma && !e.forma_de && !FORMAS_LIBRES.has(e.numero))) throw new Error('esa especie o forma no existe en este juego');
        if (c.movimientos.some(m => m && !mapaJuego.movimientos[m]) || (c.numHab == null && !mapaJuego.habilidades[c.habilidad])) throw new Error('lleva un movimiento o una habilidad que no existe en este juego');
        if (c.objeto > max || sav.sinObjetos.includes(c.objeto) || (c.objeto >= cartas[0] && c.objeto <= cartas[1])) d = PK.aplicarCambios(d, { objeto: 0 }); // no existe aquí, o es una carta (su texto no viaja con él)
        buf = dejarPk(buf, d, caja).buf; n++;
      } catch (e) { mal.push(`${a.name}: ${e.message}`); }
      if (n) aplicarSav(buf);
      if (mal.length) throw new Error(`${n ? `${n} dentro. ` : ''}No se ha podido meter: ${mal.join('; ')}.`);
    },
  };
  function editarPk(pk, e, c) {
    const eN = c.especie ?? e;
    const nivelAntes = pk.nivel ?? nivelDeExp(e.crecimiento, pk.exp), nivel = c.nivel;
    const { especie, variocolor, genero, bitHab, ...cambios } = c;
    // Experiencia: si cambia el nivel o el ritmo de crecimiento, la mínima del nivel
    if (nivel !== nivelAntes || eN.crecimiento !== e.crecimiento) cambios.exp = expParaNivel(eN.crecimiento, nivel);
    if (pk.lugar.tipo === 'equipo') {
      const st = calcularStats(eN.stats, c.iv, c.ev, nivel, c.naturaleza);
      cambios.stats = st; cambios.ps = st.ps;
    }
    let pl = plano(sav.buf, pk.lugar); const PK = pkDe(sav.buf);
    // Identidad: especie, forma, género, variocolor y bit de habilidad dependen del PID
    const umbral = umbralGenero(eN.ratio_hembra);
    const bitActual = PK.bitHab(pk.pid, pk);
    const bit = bitHab == null || bitHab < 0 ? bitActual : bitHab;
    const generoActual = generoDe(pk, e);
    const ids = c.eo ?? pk, yaBrilla = ((ids.tid ^ ids.sid ^ (pk.pid >>> 16) ^ (pk.pid & 0xffff)) >>> 0) < 8; // v2.06: al cambiar de entrenador original sigue siendo (o no) variocolor
    const cambiaPID = variocolor !== yaBrilla || (bit !== bitActual && !PK.habGuardada) || genero !== generoActual || generoDePID(pk.pid, umbral) !== genero || (PK.natEnPID && c.naturaleza !== pk.naturaleza);
    const pid = cambiaPID ? PK.generarPID({ tid: ids.tid, sid: ids.sid, variocolor, umbral, genero, bitHab: dosHabs(eN) ? bit : null, naturaleza: c.naturaleza }) : pk.pid;
    if (PK.habGuardada) cambios.numHab = dosHabs(eN) ? bit : 0;
    pl = PK.aplicarIdentidad(pl, { pid, especie: numJuego(eN), forma: eN.forma_de ? indiceForma(eN) : eN.id === especieSav(pk)?.id ? pk.forma : 0, genero });
    const nuevoBuf = escribirPokemon(sav.buf, pk.lugar, PK.aplicarCambios(pl, cambios));
    const nuevo = aplicarSav(nuevoBuf);
    const lista = pk.lugar.tipo === 'equipo' ? nuevo.equipo : nuevo.cajas[pk.lugar.caja].pokemon;
    const act = lista.find(x => x.lugar.i === pk.lugar.i);
    pila = pila.map(x => (x.tipo === 'pk' && x.pk.lugar.tipo === pk.lugar.tipo && x.pk.lugar.i === pk.lugar.i && x.pk.lugar.caja === pk.lugar.caja ? { ...x, pk: act } : x));
  }
  function crearPokemon({ especie: e, nivel, destino, variocolor, naturaleza, genero }) {
    try {
      const { tid, sid } = sav.entrenador;
      const tmpl = [...sav.equipo, ...sav.cajas.flatMap(c => c.pokemon)].find(p => p.tid === tid && p.sid === sid && !p.huevo);
      if (!tmpl) throw new Error('No hay ningún Pokémon de tu entrenador que sirva de plantilla (datos de captura, idioma y juego).');
      const ivs = Object.fromEntries(['ps', 'ataque', 'defensa', 'velocidad', 'at_esp', 'def_esp'].map(s => [s, Math.floor(Math.random() * 32)]));
      const ev0 = Object.fromEntries(Object.keys(ivs).map(s => [s, 0]));
      const ap = (e.aprendizaje?.nivel?.length ? e.aprendizaje : ix.especies.get(e.forma_de)?.aprendizaje) ?? { nivel: [] };
      const inv = new Map(Object.entries(mapaJuego.movimientos).map(([k, v]) => [v, Number(k)]));
      const movs = [];
      for (const [lv, id] of [...ap.nivel].filter(x => x[0] <= nivel).reverse()) if (inv.has(id) && !movs.includes(inv.get(id)) && movs.length < 4) movs.push(inv.get(id));
      movs.reverse();
      const pp = movs.map(n => ix.movimientos.get(mapaJuego.movimientos[n])?.pp ?? 0);
      while (movs.length < 4) { movs.push(0); pp.push(0); }
      const habs = e.habilidades ?? [], h = habs.find(x => !x.oculta);
      const invHab = new Map(Object.entries(mapaJuego.habilidades).map(([k, v]) => [v, Number(k)]));
      const umbral = umbralGenero(e.ratio_hembra);
      const PK = pkDe(sav.buf), pid = PK.generarPID({ tid, sid, variocolor, umbral, genero, bitHab: 0, naturaleza });
      let d = PK.plantillaNueva(plano(sav.buf, tmpl.lugar), nivel);
      d = PK.aplicarIdentidad(d, { pid, especie: numJuego(e), forma: indiceForma(e), genero });
      const cambios = { exp: expParaNivel(e.crecimiento, nivel), naturaleza, iv: ivs, ev: ev0, movimientos: movs, pp, mote: PK.nombreEspecie(e.nombre), conMote: false,
        objeto: 0, habilidad: h ? invHab.get(h.id) ?? 0 : 0, habOculta: false, numHab: 0 };
      let nuevoBuf, lugar;
      if (destino === 'equipo') {
        const r = anadirAlEquipo(sav.buf, PK.completar(PK.aplicarCambios(d, cambios), e));
        nuevoBuf = r.buf; lugar = r.lugar;
      } else {
        const caja = Number(destino), i = huecosCaja(sav.buf, caja)[0];
        if (i == null) throw new Error('Esa caja está llena.');
        lugar = { tipo: 'caja', caja, i };
        nuevoBuf = escribirPokemon(sav.buf, lugar, PK.aplicarCambios(d, cambios));
      }
      const nuevo = aplicarSav(nuevoBuf);
      const lista = lugar.tipo === 'equipo' ? nuevo.equipo : nuevo.cajas[lugar.caja].pokemon;
      const pk = lista.find(x => x.lugar.i === lugar.i);
      return pk;
    } catch (x) { error = x.message; return null; }
  }
  // v2.05: «Llenar cajas de huevos»
  async function llenarHuevos({ cajas, ...o }) {
    const base = await cargarOficial(FORMATOS[sav.juego].oficial), ent = datosEntrenador(sav.buf), vacias = cajasVacias(sav.buf).slice(0, cajas);
    const h = sortearHuevos({ p: ix.p, base, mapa: mapaJuego, cajas: vacias.length, gen: sav.gen, ...o, hab: sav.habHuevo ? o.hab : 'propia' }), { huevo } = pkDe(sav.buf);
    aplicarSav(escribirCajas(sav.buf, vacias.map((caja, i) => ({ caja, pk: h[i].map(x => huevo(x, ent)) }))));
    return vacias;
  }
  const vaciarHuevos = caja => { aplicarSav(vaciarCajaHuevos(sav.buf, caja)); };
  function aplicarSav(nuevoBuf) {
    const nuevo = { ...leerPartida(nuevoBuf), archivo: sav.archivo, buf: nuevoBuf, original: sav.original, cambios: sav.cambios + 1, historia: [...(sav.historia ?? []).slice(-29), sav.buf] };
    sav = nuevo;
    pila = pila.map(x => (x.tipo === 'mochila' ? { ...x, mochila: nuevo.mochila } : x));
    return nuevo;
  }
  const editarMochila = bols => { try { aplicarSav(escribirMochila(sav.buf, bols)); } catch (e) { error = e.message; } };
  const editarDinero = n => { try { aplicarSav(escribirDinero(sav.buf, n)); } catch (e) { error = e.message; } };
  function descargarSav() {
    bajar(sav.buf, sav.archivo.replace(/\.(sav|dsv|bin)$/i, '') + '-editado.sav');
  }
  function bajar(datos, nombre) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([datos], { type: 'application/octet-stream' }));
    a.download = nombre;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3000);
  }
  /** v2.06: quita el último cambio */
  function deshacerSav() {
    const h = sav.historia ?? []; if (!h.length) return; const buf = h.at(-1);
    sav = { ...leerPartida(buf), archivo: sav.archivo, buf, original: sav.original, cambios: sav.cambios - 1, historia: h.slice(0, -1) };
    pila = pila.filter(x => x.tipo !== 'pk' && x.tipo !== 'mochila');
  }
  function descartarCambios() {
    sav = { ...leerPartida(sav.original), archivo: sav.archivo, buf: sav.original, original: sav.original, cambios: 0, historia: [] };
    pila = pila.filter(x => x.tipo !== 'pk');
  }
  async function guardarPaqueteRom(p, { sinElegir = false } = {}) {
    const id = p.manifiesto.id;
    olvidarCrudo(id);
    importados = [...importados.filter(x => x.manifiesto.id !== id), p];
    try { await guardarImportado(p); } catch { error = 'El paquete de la ROM solo se mantiene en esta sesión (el navegador no permite guardarlo).'; }
    if (!sinElegir) await elegir(id);
  }
  // Hacks: copias editables de un juego leído de una ROM
  const DE_ROM = 'Extraído de la ROM del usuario';
  const baseRomDe = p => importados.find(b => b.manifiesto.id === p?.manifiesto.extiende && b.manifiesto.autor === DE_ROM && b.manifiesto.lectura?.crc32 != null);
  const hacks = $derived(importados.filter(p => baseRomDe(p)));
  // Juego leído de una ROM del que salen los sprites del juego activo
  const baseSprites = $derived(importados.find(b => b.manifiesto.id === sprites.id && b.manifiesto.lectura) ?? null);
  const hack = $derived(edHijo && baseRomDe(edHijo) ? { hijo: edHijo, base: baseRomDe(edHijo) } : null);
  let romSesion = $state.raw(null);

  async function borrar(ids) {
    const lista = Array.isArray(ids) ? ids : [ids];
    for (const id of lista) { await borrarImportado(id); olvidarCrudo(id); borrarSprites(id); await borrarCopias(id); }
    importados = importados.filter(p => !lista.includes(p.manifiesto.id));
    if (lista.includes(actual)) await elegir(indice[0].id);
  }

  onMount(async () => {
    leerHash();
    addEventListener('hashchange', leerHash);
    addEventListener('popstate', alVolverAtras);
    try {
      indice = await (await fetch('paquetes/indice.json')).json();
      try { mapa = await (await fetch('mapas/gen5.json')).json(); } catch { mapa = null; }
      ui.sinGuardar = !(await hayAlmacen());
      importados = await listarImportados();
      let ini = 'cristal';
      try { ini = localStorage.getItem('dex-paquete') || ini; } catch {}
      if (![...indice.map(i => i.id), ...importados.map(p => p.manifiesto.id)].includes(ini)) ini = indice[0].id;
      await elegir(ini);
    } catch (e) { error = 'No se pudieron cargar los paquetes: ' + e.message; cargando = false; }
  });
  // v1.45: el mismo hack cambiado en otra pestaña: se vuelve a cargar aquí para no pisar esos cambios
  alCambiarEnOtraPestana(async ({ id, borrado }) => {
    importados = await listarImportados(); olvidarCrudo(id);
    const afecta = id === actual || importados.find(x => x.manifiesto.id === actual)?.manifiesto.extiende === id;
    if (borrado && id === actual) { await elegir(indice[0].id); avisar('Este hack se ha borrado en otra pestaña'); }
    else if (afecta) { await elegir(actual); avisar('Este hack ha cambiado en otra pestaña: ya ves lo último'); }
  });
  $effect(() => {
    const m = ix?.p.manifiesto; if (!m) return;
    contexto.juego = `${m.juego_base ?? m.id}${m.codigo_juego ? ` (${m.codigo_juego})` : ''}`;
    contexto.crc = m.lectura?.crc32 != null ? (m.lectura.crc32 >>> 0).toString(16).padStart(8, '0') : '';
  });
  const detalle = $derived(pila.at(-1));
  const enDosColumnas = $derived(pantalla.ancha && !!detalle && ((vista === 'pokedex' && detalle.tipo === 'especie') || (vista === 'movimientos' && detalle.tipo === 'movimiento')));
  // ---- Tema: automático (el del sistema), claro u oscuro
  let tema = $state((() => { try { return localStorage.getItem('dex-tema') || 'auto'; } catch { return 'auto'; } })());
  $effect(() => {
    const r = document.documentElement;
    if (tema === 'auto') delete r.dataset.theme; else r.dataset.theme = tema === 'oscuro' ? 'dark' : 'light';
    try { localStorage.setItem('dex-tema', tema); } catch { /* sin almacenamiento */ }
    const oscuro = tema === 'oscuro' || (tema === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', oscuro ? '#140e1a' : '#e6def0');
  });
  // ---- Cabecera con borde al desplazarse e indicador de la pestaña activa
  let desplazado = $state(false), navEl = $state(null), ind = $state({ x: 0, w: 0, ok: false });
  $effect(() => {
    const f = () => (desplazado = scrollY > 4);
    addEventListener('scroll', f, { passive: true }); f();
    return () => removeEventListener('scroll', f);
  });
  function medirNav() {
    const b = navEl?.querySelector('button.on');
    if (!b) { ind = { ...ind, ok: false }; return; }
    ind = { x: b.offsetLeft - 6, w: b.offsetWidth, ok: true };
  }
  $effect(() => { vista; detalle; navEl; queueMicrotask(medirNav); });
  $effect(() => { addEventListener('resize', medirNav); return () => removeEventListener('resize', medirNav); });
  const nombreActual = $derived(indice.find(i => i.id === actual)?.nombre ?? importados.find(p => p.manifiesto.id === actual)?.manifiesto.nombre ?? '');
</script>

<header class="barra" class:con-borde={desplazado}>
  <div class="marca"><span class="logo"><svg viewBox="0 0 24 24" shape-rendering="crispEdges" aria-hidden="true"><path fill="#c8432f" d="M11 1h1v1h-1z"/><path fill="#c8432f" d="M11 2h2v1h-2z"/><path fill="#c8432f" d="M10 3h3v1h-3z"/><path fill="#c8432f" d="M10 4h1v1h-1z"/><path fill="#ff8a2b" d="M11 4h1v1h-1z"/><path fill="#c8432f" d="M12 4h2v1h-2z"/><path fill="#c8432f" d="M9 5h2v1h-2z"/><path fill="#ff8a2b" d="M11 5h2v1h-2z"/><path fill="#c8432f" d="M13 5h1v1h-1z"/><path fill="#c8432f" d="M9 6h1v1h-1z"/><path fill="#ff8a2b" d="M10 6h2v1h-2z"/><path fill="#c8432f" d="M12 6h2v1h-2z"/><path fill="#c8432f" d="M16 6h1v1h-1z"/><path fill="#c8432f" d="M6 7h1v1h-1z"/><path fill="#c8432f" d="M9 7h1v1h-1z"/><path fill="#ff8a2b" d="M10 7h3v1h-3z"/><path fill="#c8432f" d="M13 7h2v1h-2z"/><path fill="#c8432f" d="M16 7h2v1h-2z"/><path fill="#c8432f" d="M6 8h2v1h-2z"/><path fill="#c8432f" d="M9 8h1v1h-1z"/><path fill="#ff8a2b" d="M10 8h5v1h-5z"/><path fill="#c8432f" d="M15 8h3v1h-3z"/><path fill="#c8432f" d="M5 9h2v1h-2z"/><path fill="#ff8a2b" d="M7 9h1v1h-1z"/><path fill="#c8432f" d="M8 9h2v1h-2z"/><path fill="#ff8a2b" d="M10 9h6v1h-6z"/><path fill="#c8432f" d="M16 9h3v1h-3z"/><path fill="#c8432f" d="M5 10h1v1h-1z"/><path fill="#ff8a2b" d="M6 10h2v1h-2z"/><path fill="#c8432f" d="M8 10h1v1h-1z"/><path fill="#f3efe4" d="M9 10h6v1h-6z"/><path fill="#ff8a2b" d="M15 10h3v1h-3z"/><path fill="#c8432f" d="M18 10h2v1h-2z"/><path fill="#c8432f" d="M4 11h2v1h-2z"/><path fill="#ff8a2b" d="M6 11h2v1h-2z"/><path fill="#f3efe4" d="M8 11h2v1h-2z"/><path fill="#1b6e88" d="M10 11h4v1h-4z"/><path fill="#f3efe4" d="M14 11h2v1h-2z"/><path fill="#ff8a2b" d="M16 11h2v1h-2z"/><path fill="#c8432f" d="M18 11h2v1h-2z"/><path fill="#c8432f" d="M4 12h1v1h-1z"/><path fill="#ff8a2b" d="M5 12h2v1h-2z"/><path fill="#f3efe4" d="M7 12h2v1h-2z"/><path fill="#1b6e88" d="M9 12h1v1h-1z"/><path fill="#3fb0d3" d="M10 12h4v1h-4z"/><path fill="#1b6e88" d="M14 12h1v1h-1z"/><path fill="#f3efe4" d="M15 12h2v1h-2z"/><path fill="#ff8a2b" d="M17 12h2v1h-2z"/><path fill="#c8432f" d="M19 12h2v1h-2z"/><path fill="#c8432f" d="M4 13h1v1h-1z"/><path fill="#ff8a2b" d="M5 13h2v1h-2z"/><path fill="#f3efe4" d="M7 13h1v1h-1z"/><path fill="#1b6e88" d="M8 13h1v1h-1z"/><path fill="#3fb0d3" d="M9 13h1v1h-1z"/><path fill="#ffffff" d="M10 13h1v1h-1z"/><path fill="#3fb0d3" d="M11 13h4v1h-4z"/><path fill="#1b6e88" d="M15 13h1v1h-1z"/><path fill="#f3efe4" d="M16 13h1v1h-1z"/><path fill="#ff8a2b" d="M17 13h2v1h-2z"/><path fill="#c8432f" d="M19 13h2v1h-2z"/><path fill="#c8432f" d="M3 14h2v1h-2z"/><path fill="#ff8a2b" d="M5 14h2v1h-2z"/><path fill="#f3efe4" d="M7 14h1v1h-1z"/><path fill="#1b6e88" d="M8 14h1v1h-1z"/><path fill="#ffffff" d="M9 14h1v1h-1z"/><path fill="#3fb0d3" d="M10 14h5v1h-5z"/><path fill="#1b6e88" d="M15 14h1v1h-1z"/><path fill="#f3efe4" d="M16 14h1v1h-1z"/><path fill="#ff8a2b" d="M17 14h2v1h-2z"/><path fill="#c8432f" d="M19 14h2v1h-2z"/><path fill="#c8432f" d="M3 15h2v1h-2z"/><path fill="#ff8a2b" d="M5 15h2v1h-2z"/><path fill="#f3efe4" d="M7 15h1v1h-1z"/><path fill="#1b6e88" d="M8 15h1v1h-1z"/><path fill="#3fb0d3" d="M9 15h6v1h-6z"/><path fill="#1b6e88" d="M15 15h1v1h-1z"/><path fill="#f3efe4" d="M16 15h1v1h-1z"/><path fill="#ff8a2b" d="M17 15h2v1h-2z"/><path fill="#c8432f" d="M19 15h2v1h-2z"/><path fill="#c8432f" d="M3 16h2v1h-2z"/><path fill="#ff8a2b" d="M5 16h2v1h-2z"/><path fill="#f3efe4" d="M7 16h1v1h-1z"/><path fill="#1b6e88" d="M8 16h1v1h-1z"/><path fill="#3fb0d3" d="M9 16h6v1h-6z"/><path fill="#1b6e88" d="M15 16h1v1h-1z"/><path fill="#f3efe4" d="M16 16h1v1h-1z"/><path fill="#ff8a2b" d="M17 16h2v1h-2z"/><path fill="#c8432f" d="M19 16h2v1h-2z"/><path fill="#c8432f" d="M3 17h2v1h-2z"/><path fill="#ff8a2b" d="M5 17h2v1h-2z"/><path fill="#f3efe4" d="M7 17h2v1h-2z"/><path fill="#1b6e88" d="M9 17h1v1h-1z"/><path fill="#3fb0d3" d="M10 17h4v1h-4z"/><path fill="#1b6e88" d="M14 17h1v1h-1z"/><path fill="#f3efe4" d="M15 17h2v1h-2z"/><path fill="#ff8a2b" d="M17 17h2v1h-2z"/><path fill="#c8432f" d="M19 17h2v1h-2z"/><path fill="#c8432f" d="M4 18h1v1h-1z"/><path fill="#ff8a2b" d="M5 18h3v1h-3z"/><path fill="#f3efe4" d="M8 18h2v1h-2z"/><path fill="#1b6e88" d="M10 18h4v1h-4z"/><path fill="#f3efe4" d="M14 18h2v1h-2z"/><path fill="#ff8a2b" d="M16 18h3v1h-3z"/><path fill="#c8432f" d="M19 18h2v1h-2z"/><path fill="#c8432f" d="M4 19h2v1h-2z"/><path fill="#ff8a2b" d="M6 19h3v1h-3z"/><path fill="#f3efe4" d="M9 19h6v1h-6z"/><path fill="#ff8a2b" d="M15 19h4v1h-4z"/><path fill="#c8432f" d="M19 19h2v1h-2z"/><path fill="#c8432f" d="M5 20h2v1h-2z"/><path fill="#ff8a2b" d="M7 20h2v1h-2z"/><path fill="#ffd28a" d="M9 20h6v1h-6z"/><path fill="#ff8a2b" d="M15 20h3v1h-3z"/><path fill="#c8432f" d="M18 20h2v1h-2z"/><path fill="#c8432f" d="M6 21h3v1h-3z"/><path fill="#ff8a2b" d="M9 21h1v1h-1z"/><path fill="#ffd28a" d="M10 21h4v1h-4z"/><path fill="#ff8a2b" d="M14 21h2v1h-2z"/><path fill="#c8432f" d="M16 21h3v1h-3z"/><path fill="#c8432f" d="M8 22h9v1h-9z"/></svg></span><span class="txt">Fragua</span></div>
  <button class="juego-btn" class:editable={!!edHijo} onclick={() => irVista('juegos')} title="Cambiar de juego">
    <i class="punto" aria-hidden="true"></i><span><small>{edHijo ? 'Editando' : 'Juego'}</small><b class:largo={!edHijo && nombreActual.length > 20}>{nombreActual.replace(/^Pokémon:? | \(con DLC\)$/g, '') || '…'}</b></span>
    <svg class="chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
  </button>
  <button class="tema-btn" class:on={vista === 'ajustes'} onclick={() => irVista('ajustes')} title="Ajustes" aria-label="Ajustes: tema, novedades y acerca de Fragua"><Icono n="ajustes" tam={20} /></button>
</header>
<nav class="tabs" aria-label="Secciones" bind:this={navEl}>
  <span class="indicador" aria-hidden="true" style:transform="translateX({ind.x}px)" style:width="{ind.w}px" style:opacity={ind.ok ? 1 : 0}></span>
  {#each VISTAS as [k, t]}
    {@const activa = k === 'datos' ? vista === 'movimientos' || vista === 'tipos' : vista === k}
    <button class:on={activa && (!detalle || enDosColumnas)} aria-current={activa ? 'page' : undefined} onclick={() => irVista(k)}>
      <Icono n={k} /><span>{t}</span>{#if k === 'partida'}<i class="beta-dot" aria-label="(beta)"></i>{/if}
    </button>
  {/each}
</nav>

<main>
  <svelte:boundary onerror={fallo}>
  {#if error}<p class="error">{error}</p>{/if}
  {#if ui.sinGuardar && vista === 'hack' && !detalle}<p class="nota aviso">Este navegador no deja guardar datos (suele pasar en modo privado). Puedes crear el hack y generar la ROM, pero al cerrar se pierde: abre Fragua en una ventana normal o exporta el hack desde Cambios.</p>{/if}
  {#if baseSprites && !cargando}<AvisoSprites base={baseSprites} mapaBase={cargarMapa} {cargarNombres} {cargarOficial} />{/if}
  {#if cargando}<p class="cargando-blq" role="status"><span class="girar" aria-hidden="true"></span>Cargando {nombreActual.replace(/^Pokémon:? /, '') || 'datos'}…</p>{/if}
  {#if (!detalle || enDosColumnas) && CABECERAS[vista] && !(vista === 'partida' && sav)}
    <header class="pag-cab">
      <span class="t-ico"><Icono n={vista} tam={24} /></span>
      <div><h1>{CABECERAS[vista][0]}{#if vista === 'partida'} <span class="beta" title="De momento solo partidas de 5.ª generación (Negro/Blanco y Negro 2/Blanco 2)">Beta</span>{/if}</h1><small>{CABECERAS[vista][1].replace('{j}', nombreActual.replace(/^Pokémon:? /, ''))}</small></div>
    </header>
  {/if}
  {#if (vista === 'movimientos' || vista === 'tipos') && (!detalle || enDosColumnas)}
    <div class="seg-datos" role="tablist" aria-label="Datos">
      {#each DATOS as [k, t]}<button role="tab" aria-selected={vista === k} class:on={vista === k} onclick={() => irVista(k)}><Icono n={k} tam={18} />{t}</button>{/each}
    </div>
  {/if}
  {#if ix}
    {#if enDosColumnas}
      <div class="dos-col">
        <div class="col-lista">
          {#if vista === 'pokedex'}<Pokedex {ix} {abrir} {ed} bind:filtro={fPoke} activo={detalle.id} />{:else}<Movimientos {ix} {abrir} {ed} bind:filtro={fMov} activo={detalle.id} />{/if}
        </div>
        <div class="col-ficha">
          <button class="volver" onclick={volver}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>Cerrar ficha</button>
          {#key detalle.id}
          {#if detalle.tipo === 'especie' && ix.especies.has(detalle.id)}<Especie {ix} id={detalle.id} {abrir} {ed} />
          {:else if detalle.tipo === 'movimiento' && ix.movimientos.has(detalle.id)}<Movimiento {ix} id={detalle.id} {abrir} {ed} />
          {:else}<p class="sub">No existe en el juego activo.</p>{/if}
          {/key}
        </div>
      </div>
    {:else if detalle}
      {#key pila.length}<div class="entra-lado">
      <button class="volver" onclick={volver}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6" /></svg>Volver</button>
      {#if detalle.tipo === 'especie' && ix.especies.has(detalle.id)}<Especie {ix} id={detalle.id} {abrir} {ed} />
      {:else if detalle.tipo === 'movimiento' && ix.movimientos.has(detalle.id)}<Movimiento {ix} id={detalle.id} {abrir} {ed} />
      {:else if detalle.tipo === 'mochila' && mapa && sav}{#key sav.cambios}<Mochila {ix} mapa={mapaJuego} mochila={sav.mochila} maxObjeto={sav.maxObjeto} sinObjetos={sav.sinObjetos} bolsilloDe={sav.bolsilloDe} guardar={editarMochila} />{/key}
      {:else if detalle.tipo === 'pk' && mapa}<PokemonPartida {ix} mapa={mapaJuego} pk={detalle.pk} {sav} especieDe={detalle.especieDe} {abrir} editar={editarPk} />
      {:else}<p class="sub">No existe en el juego activo.</p>{/if}
      </div>{/key}
    {:else}{#key vista}<div class="entra">
    {#if vista === 'hack'}<CrearHack abrirFicha={(t, id) => { irVista(t === 'especie' ? 'pokedex' : 'movimientos'); abrir(t, id); }} {ix} {ed} {hack} {hacks} {importados} mapaBase={cargarMapa} {cargarNombres} {cargarOficial} {guardarPaqueteRom} {crearHack} {elegir} {irVista} bind:romSesion />
    {:else if vista === 'partida'}
      {#if mapa}<Partida {ix} mapa={mapaJuego} mapaBase={cargarMapa} bind:sav {abrirPk} {guardarPaqueteRom} {cargarOficial} {cargarNombres} {descargarSav} {descartarCambios} {crearPokemon} {llenarHuevos} {vaciarHuevos} usarJuego={elegir} {abrirSav} {especieSav} {organizar} {deshacerSav} compatible={sav ? juegoSav() === sav.juego : true} abrirMochila={() => apilar({ tipo: 'mochila' })} {editarDinero} />{:else}<p class="error">No se pudieron cargar los datos internos del editor. Recarga la página.</p>{/if}
    {:else if vista === 'pokedex'}<Pokedex {ix} {abrir} {ed} bind:filtro={fPoke} />
    {:else if vista === 'ajustes'}<Ajustes bind:tema />
    {:else if vista === 'movimientos'}<Movimientos {ix} {abrir} {ed} bind:filtro={fMov} />
    {:else if vista === 'tipos'}<Tipos {ix} {ed} bind:sel={selTipos} />
    {/if}
    </div>{/key}
    {/if}
  {/if}
  {#if vista === 'juegos' && !detalle && indice.length}
    <Paquetes {indice} {importados} {actual} {validacion} {elegir} {importar} {borrar} {crearHack} hijoActivo={edHijo} restaurarEliminado={(s, id) => aplicar(restaurarEliminado(edHijo, s, id))} {nombreBase} {mensaje} />
  {/if}
  {#snippet failed(e, reintentar)}
    <div class="caja-fallo"><h1>Esta pantalla ha fallado</h1><p>Tus cambios guardados siguen a salvo. Vuelve a intentarlo o cambia de sección con el menú.</p><button class="prim" onclick={reintentar}>Volver a intentarlo</button></div>
  {/snippet}
  </svelte:boundary>
</main>
<Dialogos />
<Avisos />
