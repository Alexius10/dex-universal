<script>
  import { combateReal, reglaCombate } from '../lib/mejoras.js';
  import { esGen2 } from '../lib/rom/familia2.js';
  import { confirmar, avisar } from '../lib/dialogo.svelte.js';
  import EditorEquipo from './EditorEquipo.svelte';
  import Icono from './Icono.svelte';
  import { pendiente } from '../lib/autoguardar.svelte.js'; // v1.47
  import Portada from './Portada.svelte'; // v1.46
  import JuegosAdmitidos from './JuegosAdmitidos.svelte';
  import { hayFormulario, enlaceFormulario } from '../lib/opiniones.js';
  import { textoInforme } from '../lib/informe.js';
  import Escena from './Escena.svelte'; // v1.43
  import Cambios from './Cambios.svelte';
  import Division from './Division.svelte';
  import Sustituir from './Sustituir.svelte';
  import Plantillas from './Plantillas.svelte';
  import Actualizar from './Actualizar.svelte';
  import HackRapido from './HackRapido.svelte';
  import Jefes from './Jefes.svelte';
  import EnBloque from './EnBloque.svelte';
  import Guia from './Guia.svelte';
  import Obtenibles from './Obtenibles.svelte';
  import { avisosHack } from '../lib/avisos.js';
  import { verificarRom } from '../lib/verificarRom.js'; // v1.59
  import { resumenHack, esLimpia } from '../lib/resumenHack.js';
  import { pantalla } from '../lib/pantalla.svelte.js';
  import { propios, guardarPropio, borrarPropio, propioDe } from '../lib/perfilesPropios.svelte.js';
  import Buscador from './Buscador.svelte';
  import NivelMax from './NivelMax.svelte';
  import EditorZona from './EditorZona.svelte';
  import EvolucionesFaciles from './EvolucionesFaciles.svelte';
  import ObjetosMapa from './ObjetosMapa.svelte';
  import Regalos from './Regalos.svelte';
  import Aleatorio from './Aleatorio.svelte';
  import Receta from './Receta.svelte';
  import Encuentros from './Encuentros.svelte';
  import Frente from './Frente.svelte';
  import MaquinasTutores from './MaquinasTutores.svelte';
  import MejorasGBA from './MejorasGBA.svelte';
  import { guardarSprites } from '../lib/sprites.svelte.js';
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomGen5, esBlanco2 } from '../lib/rom/gen5.js';
  import { sitioRasca5 } from '../lib/rom/pwt5.js'; // v2.00
  import { comprobarRom, otroIdioma, nombreEdicion } from '../lib/rom/comprobar.js'; // v1.45
  import { escribirGen5 } from '../lib/rom/gen5-escritura.js';
  import { crearBPSPaginas, crc32Archivo } from '../lib/rom/nds-escritura.js';
  import { contarCambios, cargarResuelto } from '../lib/datos.js';
  import { listarRoms, guardarRom, leerRomGuardada, borrarRom } from '../lib/biblioteca.js';
  import { tamEntrenador2 } from '../lib/rom/entrenadores2.js';
  import { otraVersion, ponerExclusivos } from '../lib/exclusivos.js';
  import { PERFILES, tramosDe, esPrimerRival } from '../lib/dificultad.js';
  // hack: { hijo, base } si el juego activo es una copia editable de una ROM leída; si no, null
  let { abrirFicha, ix, ed, hack, hacks, importados, mapaBase, cargarNombres, cargarOficial, guardarPaqueteRom, crearHack, elegir, irVista, romSesion = $bindable(null) } = $props();

  let paso = $state(''), progreso = $state(0), error = $state(''), nombre = $state('');
  // v1.45: el aviso de error sale al final de la pantalla: se lleva hasta él para que se vea
  let errEl = $state(null);
  $effect(() => { if (error && errEl) errEl.scrollIntoView({ block: 'center' }); });
  let resultado = $state.raw(null);
  const hex = n => n.toString(16).padStart(8, '0');

  // ---- Juegos base guardados en este dispositivo
  let roms = $state([]), guardarEnDispositivo = $state(true), avisoBiblio = $state('');
  let romsLeidas = $state(false);
  const refrescarRoms = async () => { roms = await listarRoms(); romsLeidas = true; };
  const nuevoAqui = $derived(romsLeidas && !roms.length && !hacks.length); // v1.46: primera visita → portada
  $effect(() => { refrescarRoms(); });
  let verSello = $state(false);
  const idiomaRom = $derived(otroIdioma(hack?.base.manifiesto.codigo_juego));
  const crcHack = $derived(hack?.base.manifiesto.lectura?.crc32 != null ? hex(hack.base.manifiesto.lectura.crc32) : null);
  const romGuardada = $derived(crcHack ? roms.find(r => r.crc === crcHack) : null);
  async function desdeBiblioteca(r) {
    error = ''; avisoBiblio = '';
    paso = 'Abriendo la ROM guardada…';
    const f = await leerRomGuardada(r.crc);
    paso = '';
    if (!f) { error = 'No se encuentra esa ROM en este dispositivo (puede que el navegador la haya borrado). Quítala de la lista y vuelve a cargarla.'; return; }
    await empezar(f, r.crc);
  }
  async function quitarRom(r) {
    if (!await confirmar({ titulo: `¿Quitar «${r.juego}» de este dispositivo?`, texto: `Se quita ${r.archivo}. Tus hacks no se borran, pero para generar uno tendrás que volver a elegir la ROM.`, si: 'Quitar', peligro: true })) return;
    await borrarRom(r.crc); await refrescarRoms();
  }

  // Versión del lector de ROMs: un juego leído con una versión anterior se puede volver a leer para tener
  // los datos nuevos (en Cristal: Pokémon salvajes desde v0.29, entrenadores desde v0.30, objetos y tiendas desde v0.33, probabilidad de efectos desde v0.34, regalos desde v0.35, más espacio para entrenadores desde v0.37). Los cambios del hack no se tocan.
  const LECTOR = 47; // 47: compañero de intercambio de Karrablast y Shelmet, y equipos del PWT con repetidos (v2.01); 46: Metro Batalla, PWT y Rascacielos Negro o Cavernogal Blanco (v2.00); 45: combates fijos e intercambios de Negro 2 y Blanco 2 (v1.98); 44: iniciales, regalos, objetos, tiendas, MT y tutores de Negro 2 y Blanco 2 (v1.97); 43: jefes, IA, objetos de los entrenadores, apariciones masivas y Claros Ocultos de Negro 2 y Blanco 2 (v1.96); 42: Bosque Blanco y Ciudad Negra (v1.95); 41: Metro Batalla de Negro y Blanco (v1.94); 40: combates fijos, errante e intercambios de Negro y Blanco (v1.87); 39: iniciales, regalos, objetos, tiendas y MT de Negro y Blanco (v1.86); 38: jefes, IA, objetos de los entrenadores y apariciones masivas de Negro y Blanco (v1.85); 37: Frente Batalla de HeartGold y SoulSilver (v1.83); 36: combates fijos, errantes, intercambios y préstamos de HeartGold y SoulSilver (v1.76); 35: iniciales, regalos, objetos, tiendas y tutores de HeartGold y SoulSilver (v1.75); 34: entrenadores y salvajes especiales de HeartGold y SoulSilver (v1.74); 33: Torre Batalla de Diamante y Perla (v1.69); 32: combates fijos, errantes e intercambios de Diamante y Perla (v1.67); 31: iniciales, regalos, objetos, tiendas y MT de Diamante y Perla, y 21 objetos ocultos más de Platino (v1.66); 30: Frente Batalla de Platino (v1.62); 29: combates fijos, errantes, intercambios y todos los salvajes de Platino (v1.56); 28: tutores de Platino (v1.55); 27: objetos del suelo y tiendas de Platino (v1.54); 26: iniciales, regalos, jefes, IA y objetos de los entrenadores de Platino (v1.53); 25: Oro y Plata (v1.49); 24: Torre Batalla de Rubí/Zafiro (v1.40); 23: Frente Batalla de Esmeralda (v1.35); 22: mejoras del juego, división y categoría de los tipos de Esmeralda (v1.33); 21: combates fijos, intercambios y tutores de Esmeralda (v1.32); 20: iniciales de Esmeralda sin objeto (v1.30); 19: jefes de Esmeralda por número de entrenador (v1.30); 18: ciclos de huevo en 3.ª-5.ª gen (v1.28); 17: tutores de Rojo Fuego/Verde Hoja y posiciones de Verde Hoja (v1.12); 16: premios del Casino e intercambios de Rojo Fuego/Verde Hoja (v1.11); 15: combates fijos de Rojo Fuego/Verde Hoja (v1.10); 14: IA y objetos de curación de los entrenadores y probabilidad de efectos en 3.ª gen (v1.06); 13: objetos y tiendas de 3.ª gen (v1.03); 12: iniciales y regalos de Rojo Fuego (v0.99); 8: ciclos de huevo (v0.49); 9: Pokémon salvajes de 3.ª gen (v0.79); 10: clases y jefes de 3.ª gen (v0.80); 11: encuentros fijos de Cristal (v0.85)
  const RELEER = { 'oro-plata': 25, cristal: 11, frlg: 18, e: 23, rs: 24, pt: 31, dp: 33, hgss: 36, bw: 47, b2w2: 47 }; // versión del lector mínima con todos los datos de cada juego
  const desactualizado = $derived(!!hack && RELEER[hack.base.manifiesto.juego_base] != null && (hack.base.manifiesto.lectura?.lector ?? 1) < RELEER[hack.base.manifiesto.juego_base]);
  let intentadoAct = null;
  async function actualizarBase(file, crcConocido = null) {
    error = '';
    try {
      if (!crcConocido) file = await comprobarRom(file, () => (paso = 'Descomprimiendo el .zip…'));
      const b = hack.base, crcBase = b.manifiesto.lectura?.crc32;
      const crc = crcConocido ?? await huella(file);
      if (crc !== crcBase) throw new Error('Esta ROM no es la misma con la que empezaste el hack. Elige la ROM original (sin modificar).');
      paso = 'Leyendo los datos nuevos de la ROM…';
      const r = await leerRomGen5(lectorDeArchivo(file), mapaBase, await cargarNombres(), cargarOficial, { id: b.manifiesto.id, nombre: b.manifiesto.nombre });
      const p = r.paquete;
      p.manifiesto.nombre = b.manifiesto.nombre;
      p.manifiesto.lectura = { ...b.manifiesto.lectura, ...p.manifiesto.lectura, lector: LECTOR };
      await guardarPaqueteRom(p, { sinElegir: true });
      await elegir(hack.hijo.manifiesto.id);
    } catch (e) { error = e.message; }
    paso = '';
  }
  $effect(() => {
    if (!desactualizado || !romGuardada || intentadoAct === hack.base.manifiesto.id) return;
    intentadoAct = hack.base.manifiesto.id;
    (async () => { const f = await leerRomGuardada(romGuardada.crc); if (f) await actualizarBase(f, parseInt(romGuardada.crc, 16)); })();
  });

  async function huella(file) {
    if (romSesion?.file === file) return romSesion.crc;
    paso = 'Comprobando la ROM…'; progreso = 0;
    const crc = await crc32Archivo(file, x => (progreso = x));
    romSesion = { file, crc };
    return crc;
  }

  // 1. Empezar un hack desde una ROM limpia
  async function empezar(file, crcGuardado = null) {
    if (!file) return;
    error = ''; avisoBiblio = ''; soltarResultado();
    try {
      // Una ROM de la biblioteca ya está comprobada: no hace falta recalcular su huella
      if (crcGuardado) romSesion = { file, crc: parseInt(crcGuardado, 16) };
      else { paso = 'Comprobando el archivo…'; file = await comprobarRom(file, () => (paso = 'Descomprimiendo el .zip…')); }
      const crc = await huella(file);
      const idBase = `rom-${hex(crc)}`;
      let base = importados.find(p => p.manifiesto.id === idBase);
      if (!base) {
        paso = 'Leyendo los datos del juego…';
        await new Promise(r => setTimeout(r, 40)); // que se vea el aviso antes de ponerse a leer
        const r = await leerRomGen5(lectorDeArchivo(file), mapaBase, await cargarNombres(), cargarOficial, { id: idBase, nombre: '' });
        const p = r.paquete;
        p.manifiesto.nombre = `${nombreEdicion(r.info.codigo) ?? r.info.juego} (ROM ${hex(crc).toUpperCase()})`;
        p.manifiesto.lectura = { ...p.manifiesto.lectura, crc32: crc, archivo: file.name, tamano: file.size, lector: LECTOR };
        if (r.sprites) await guardarSprites(idBase, r.sprites);
        await guardarPaqueteRom(p, { sinElegir: true });
        base = p;
      }
      if (!crcGuardado && guardarEnDispositivo && !roms.some(r => r.crc === hex(crc))) {
        paso = 'Guardando la ROM en este dispositivo…';
        try { await guardarRom(file, { crc: hex(crc), juego: base.manifiesto.nombre.replace(/ \(ROM.*$/, '') }); await refrescarRoms(); }
        catch (e) { avisoBiblio = `La ROM no se ha podido guardar en este dispositivo (${e.message}). El hack se crea igual; para generarlo tendrás que volver a elegirla.`; }
      }
      const n = (nombre.trim() || `Mi ${base.manifiesto.nombre.replace(/ \(ROM.*$/, '')}`);
      const idNuevo = `hack-${Date.now().toString(36)}`;
      await crearHack(idNuevo, n, idBase);
      nombre = '';
      // v0.72: primeros pasos tras crear un hack de Cristal (Jugar ya / Crear con detalle)
      bienvenida = ['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(base.manifiesto.juego_base) ? idNuevo : null; // v1.29: también Rojo Fuego / Verde Hoja
    } catch (e) { error = e.message; }
    paso = '';
  }

  // 2. Generar la ROM modificada y el parche
  // El resultado (enlaces de descarga) se libera al generar otro o al cambiar de hack
  function soltarResultado() {
    if (resultado) { URL.revokeObjectURL(resultado.rom); URL.revokeObjectURL(resultado.parche); }
    resultado = null; verificacion = null;
  }
  let hackDelResultado = null;
  $effect(() => { const firma = hack ? JSON.stringify(hack.hijo) : ''; if (resultado && firma !== hackDelResultado) soltarResultado(); });
  async function generar(file) {
    error = ''; soltarResultado();
    try {
      await pendiente.p; // v1.47: lo último que se estuviera guardando
      // Copia de lo que va en esta ROM, para poder volver a ella
      await ed.copia(`ROM generada (${new Date().toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' })})`);
      const crcBase = hack.base.manifiesto.lectura?.crc32;
      if (file) file = await comprobarRom(file, () => (paso = 'Descomprimiendo el .zip…'));
      let f = file ?? (romSesion?.crc === crcBase ? romSesion?.file : null);
      if (!f && romGuardada) { paso = 'Abriendo la ROM guardada…'; f = await leerRomGuardada(romGuardada.crc); if (f) romSesion = { file: f, crc: crcBase }; }
      if (!f) throw new Error('Elige la ROM base.');
      const crc = await huella(f);
      if (crcBase != null && crc !== crcBase) { romSesion = null; throw new Error('Esta ROM no es la misma con la que empezaste el hack. Elige la ROM original (sin modificar).'); }
      paso = 'Escribiendo los cambios…';
      const t0 = performance.now(); // v1.43: el martillo da al menos un par de golpes
      await new Promise(r => setTimeout(r, 30));
      const buffer = await f.arrayBuffer();
      const base = await cargarResuelto(hack.base.manifiesto.id, importados);
      const r = escribirGen5(buffer, base, ix.p);
      paso = 'Creando el parche…';
      await new Promise(r => setTimeout(r, 30));
      const parche = crearBPSPaginas(r.rom, r.paginas, crc, r.movidos);
      const jb = hack.base.manifiesto.juego_base;
      const ext = GBA.includes(jb) ? 'gba' : jb === 'cristal' || jb === 'oro-plata' ? 'gbc' : jb === 'amarillo' || jb === 'rojo-azul' ? 'gb' : 'nds';
      const falta = 1300 - (performance.now() - t0);
      if (falta > 0 && !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) await new Promise(r => setTimeout(r, falta));
      const limpio = hack.hijo.manifiesto.nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'hack';
      const blob = new Blob([r.rom], { type: 'application/octet-stream' });
      resultado = {
        cambios: r.cambios, noAplicados: r.noAplicados,
        rom: URL.createObjectURL(blob), parche: URL.createObjectURL(new Blob([parche])),
        nombreRom: `${limpio}.${ext}`, nombreParche: `${limpio}.bps`, tamParche: parche.length,
      };
      hackDelResultado = JSON.stringify(hack.hijo);
      comprobarResultado(blob, base, $state.snapshot(ix.p), resultado);
    } catch (e) { error = e.message; }
    paso = '';
  }
  const num = n => n.toLocaleString('es-ES');
  // v1.59: la ROM recién hecha se vuelve a leer desde cero y se compara con el hack
  let verificacion = $state.raw(null);
  async function comprobarResultado(blob, base, pedido, para) {
    verificacion = { estado: 'mirando' };
    await new Promise(r => setTimeout(r, 60)); // que se vean ya los botones de descarga
    let v;
    try { v = { estado: 'hecho', ...verificarRom(base, pedido, (await leerRomGen5(lectorDeArchivo(blob), mapaBase, await cargarNombres(), cargarOficial, {})).paquete) }; }
    catch (e) { v = { estado: 'error', texto: e.message }; }
    if (resultado === para) verificacion = v;
  }
  // ---- Entrenadores: tipo de combate
  const GBA = ['frlg', 'e', 'rs'];
  const nMejoras3 = pg => Object.keys(pg ?? {}).filter(k => !['topes', 'final', 'salvo'].includes(k) && pg[k]).length;
  const TODOS = [['individual', 'Individual'], ['doble', 'Doble'], ['triple', 'Triple'], ['rotatorio', 'Rotatorio']];
  // En 4.ª generación solo hay combates individuales y dobles
  const COMBATES = $derived(['hgss', 'pt', 'dp', ...GBA].includes(hack?.base.manifiesto.juego_base) ? TODOS.slice(0, 2) : TODOS);
  const MIN = { individual: 1, doble: 2, triple: 3, rotatorio: 3 };
  let buscaEnt = $state(''), soloEsp = $state(false), guardandoEnt = $state(false), editando = $state(null);
  // En 1.ª y 2.ª generación no hay combates dobles
  const es2 = $derived(esGen2(hack?.base.manifiesto.juego_base)); // v1.49: Cristal, Oro y Plata
  const sinCombate = $derived(['cristal', 'oro-plata', 'amarillo', 'rojo-azul'].includes(hack?.base.manifiesto.juego_base));
  // Cristal: los equipos comparten un espacio fijo en la ROM; se muestra cuánto queda
  const espacioEnt = $derived(hack?.base.manifiesto.lectura?.espacio_entrenadores ?? null);
  const espacioBanco = $derived(hack?.base.manifiesto.lectura?.espacio_entrenadores_banco ?? null);
  const usadoEnt = $derived(espacioEnt ? ents.reduce((s, t) => s + tamEntrenador2(t), 0) : 0);
  const nombreEsp = id => ix.especies.get(id)?.nombre ?? id;
  const ents = $derived(ix.p.entrenadores ?? []);
  const esBW = $derived(['bw', 'b2w2'].includes(hack?.base.manifiesto.juego_base)), esB2 = $derived(hack?.base.manifiesto.juego_base === 'b2w2'), pgBase = $derived(hack?.base.reglas?.parches_gba); // v1.90
  const real = t => combateReal(t, baseEnt.get(t.id), ix.reglas.parches_gba, pgBase);
  const cuenta = $derived(Object.fromEntries(TODOS.map(([k]) => [k, ents.filter(t => real(t) === k).length])));
  const baseEnt = $derived(new Map((hack?.base.entrenadores ?? []).map(t => [t.id, t])));
  // 3.ª gen: la clase va aparte del nombre («Líder» + «Brock»)
  const nombreCompleto = t => (t.clase && !t.nombre.startsWith(t.clase) && !t.sin_uso ? `${t.clase} ${t.nombre}` : t.nombre);
  let verSinUso = $state(false);
  const nSinUso = $derived(ents.filter(t => t.sin_uso).length);
  const listaEnt = $derived.by(() => {
    const q = buscaEnt.trim().toLowerCase();
    return ents.filter(t => (verSinUso || !t.sin_uso) && (q ? t.nombre.toLowerCase().includes(q) || (t.clase ?? '').toLowerCase().includes(q) || String(t.indice) === q || t.equipo.some(m => nombreEsp(m.especie).toLowerCase() === q) : !soloEsp || t.combate !== 'individual' || baseEnt.get(t.id)?.combate !== 'individual' || JSON.stringify(baseEnt.get(t.id)?.equipo) !== JSON.stringify(t.equipo)));
  });
  // ---- Dificultad automática (de momento, Cristal): se calcula desde el juego original
  let difPct = $state(20), difEvo = $state(true), difMsg = $state('');
  // v0.59: perfiles y jefes por tramos. La configuración se guarda en el hack (fragua.difCfg)
  const TRAMOS_DEF = PERFILES.dificil.jefes.tramos;
  const TRAMOS = $derived(tramosDe(hack?.base.manifiesto.juego_base));
  let difModo = $state('tramos'), difPerfil = $state('personal'), difSemilla = $state(Math.floor(Math.random() * 1e6));
  let difJ = $state({ movimientos: 'logicos', mt: true, tramos: structuredClone(TRAMOS_DEF) });
  // Se carga al entrar en Dificultad (y al cambiar de hack): así refleja también lo que haya aplicado el Hack rápido
  let difCargado = null;
  $effect(() => {
    const id = hack?.hijo.manifiesto.id;
    const c = hack?.hijo.receta?.dificultad ?? hack?.hijo.fragua?.difCfg;
    const clave = `${id}|${seccion === 'dificultad'}|${JSON.stringify(c ?? null)}`;
    if (!id || difCargado === clave || seccion !== 'dificultad') return;
    difCargado = clave;
    if (c) { difPct = c.porcentaje; difEvo = c.evolucionar; difModo = c.modo; difPerfil = c.perfil ?? 'personal'; difSemilla = c.semilla; if (c.jefes) difJ = structuredClone($state.snapshot(c.jefes)); }
  });
  function perfil(k) {
    difPerfil = k;
    const pr = propioDe(k);
    if (pr) {
      const c = pr.cfg;
      difPct = c.porcentaje; difEvo = c.evolucionar; difModo = c.modo;
      if (c.modo === 'tramos' && c.jefes) difJ = structuredClone(c.jefes);
      nombrePerfil = pr.nombre;
      return;
    }
    const p = PERFILES[k];
    difPct = p.porcentaje;
    difEvo = p.evolucionar ?? true;
    if (p.jefes) { difModo = 'tramos'; difJ = structuredClone(p.jefes); } else difModo = 'no';
  }
  // v0.76: perfiles propios (guardados en este dispositivo)
  let nombrePerfil = $state(''), msgPerfil = $state('');
  function cfgActual() {
    const jefes = difModo === 'tramos' ? $state.snapshot(difJ) : difModo === 'sencillo';
    if (difModo === 'tramos') for (const tr of jefes.tramos) { tr.potMin = Math.max(0, Number(tr.potMin) || 0); tr.potMax = Math.max(0, Number(tr.potMax) || 0); tr.pokemon = Number(tr.pokemon) || 0; }
    return { porcentaje: Number(difPct) || 0, evolucionar: !!difEvo, modo: difModo, jefes };
  }
  function guardarPerfil() {
    msgPerfil = '';
    try {
      const pct = Number(difPct);
      if (!Number.isFinite(pct) || pct < 0 || pct > 300) throw new Error('El porcentaje debe estar entre 0 y 300.');
      const id = guardarPropio(nombrePerfil, cfgActual());
      difPerfil = `propio:${id}`;
      avisar(`Perfil «${nombrePerfil.trim()}» guardado`);
    } catch (e) { msgPerfil = e.message; }
  }
  async function borrarPerfil() {
    const pr = propioDe(difPerfil);
    if (!pr || !await confirmar({ titulo: `¿Borrar el perfil «${pr.nombre}»?`, texto: 'Solo se borra el perfil guardado. Los hacks a los que ya lo aplicaste no cambian.', si: 'Borrar', peligro: true })) return;
    borrarPropio(pr.id); difPerfil = 'personal'; nombrePerfil = '';
  }
  const tocarDif = () => { difPerfil = 'personal'; };
  // v0.83: la dificultad es una capa de la receta: se calcula siempre desde el juego original, después de la regulación,
  // el aleatorio y las evoluciones de la receta. Los retoques a mano de un entrenador mandan sobre ella.
  async function aplicarDif() {
    difMsg = ''; error = '';
    const pct = Number(difPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 300) { error = 'El porcentaje debe estar entre 0 y 300.'; return; }
    guardandoEnt = true;
    try {
      const jefesCfg = difModo === 'tramos' ? $state.snapshot(difJ) : null;
      if (jefesCfg) for (const tr of jefesCfg.tramos) { tr.potMin = Math.max(0, Number(tr.potMin) || 0); tr.potMax = Math.max(0, Number(tr.potMax) || 0); tr.pokemon = Number(tr.pokemon) || 0; }
      const semilla = Math.max(0, Math.floor(Number(difSemilla) || 0));
      const cfg = { porcentaje: pct, evolucionar: !!difEvo, modo: difModo, perfil: difPerfil, nombre: propioDe(difPerfil)?.nombre, semilla, jefes: jefesCfg };
      const sinNada = false; // v0.87: con 0 % y sin jefes sigue quitando los repetidos
      await ed.copia('Antes de aplicar la dificultad');
      await ed.fijarReceta({ dificultad: sinNada ? null : cfg }, { reglas: { jefes_cristal: null }, fragua: { dificultad: null, difCfg: null } });
      try { localStorage.removeItem(`fragua-dificultad-${hack.hijo.manifiesto.id}`); } catch { /* no disponible */ }
      avisar(sinNada ? 'Dificultad quitada de la receta' : 'Dificultad aplicada', { deshacer: () => ed.deshacer() });
      difMsg = sinNada ? 'Sin dificultad: los entrenadores quedan como en el original (o como los deje el resto de la receta).' : 'Guardada en la receta. Se aplica después del aleatorio y de las evoluciones, así que no se pierde si los cambias. Revisa los equipos y retoca lo que quieras: tus retoques mandan.';
    } catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  async function quitarDif() {
    guardandoEnt = true;
    try { await ed.fijarReceta({ dificultad: null }, { reglas: { jefes_cristal: null }, fragua: { dificultad: null, difCfg: null }, preguntar: false }); avisar('Dificultad quitada', { deshacer: () => ed.deshacer() }); difMsg = ''; }
    catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  // v1.06: entrenadores que pueden pasar a dobles (2 o más Pokémon y en uso)
  const paraDobles = $derived(ents.filter(t => t.combate === 'individual' && !t.sin_uso && (t.equipo?.length ?? 0) >= 2 && !esPrimerRival(t.id, hack.base.manifiesto.juego_base)));
  // v1.91: Negro y Blanco. «Triples y rotatorios» y «Dobles» son dos mejoras; los del original que se quieren dejar como estaban se apuntan aparte (salvo)
  async function combatesBW(lista, combate, mejora) {
    try {
      const pg = { ...(ed.regla('parches_gba') ?? {}) }, ids = new Set(lista.map(t => t.id)); if (mejora) pg[mejora] = true;
      const salvo = (pg.salvo ?? []).filter(id => !ids.has(id)), cambian = [];
      for (const t of lista) {
        const o = baseEnt.get(t.id)?.combate, k = reglaCombate(o), cubre = k && pg[k] && !pgBase?.[k];
        if (cubre && combate === o) salvo.push(t.id);
        const c = cubre && combate === 'individual' ? o : combate; if (c !== t.combate) cambian.push({ ...$state.snapshot(t), combate: c });
      }
      if (salvo.length) pg.salvo = salvo; else delete pg.salvo;
      await ed.reglaYDatos('parches_gba', Object.keys(pg).length ? pg : null, { entrenadores: cambian }, []);
    } catch (e) { error = e.message; }
  }
  const pasar = async (clases, mejora) => { guardandoEnt = true; await combatesBW(ents.filter(t => clases.includes(real(t))), 'individual', mejora); guardandoEnt = false; };
  async function cambiarCombate(lista, combate) {
    guardandoEnt = true;
    if (esBW) { await combatesBW(lista, combate); guardandoEnt = false; return; }
    try { await ed.guardarVarios('entrenadores', lista.map(t => ({ ...$state.snapshot(t), combate }))); } catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  // ---- Pokémon salvajes
  // v1.09: Pokémon exclusivos de la otra versión
  const ovExc = $derived(hack ? otraVersion(hack.base.manifiesto) : null);
  let modoExc = $state('dos'), msgExc = $state(''), guardandoExc = $state(false);
  async function aplicarExclusivos() {
    guardandoExc = true; msgExc = '';
    try {
      const x = ponerExclusivos(zonas, ovExc, modoExc);
      if (!x.cambiadas) msgExc = 'No hay nada que cambiar: ya están puestos.';
      else {
        await ed.guardarVarios('zonas', x.zonas);
        msgExc = `Hecho: ${x.cambiadas} zonas cambiadas.${x.sinSitio.length ? ` Sin sitio: ${x.sinSitio.map(nombreEsp).join(', ')}.` : ''}`;
      }
    } catch (e) { error = e.message; }
    guardandoExc = false;
  }
  // En Cristal, los huecos de día/noche de la pesca pueden ser compartidos por varias zonas: al cambiar uno se
  // copia a las demás que lo usan, para que lo que se ve coincida con lo que se escribe en la ROM.
  function guardarZona(nz) {
    const lado = m => (m.clave.includes('_noche_') ? 'noche' : 'dia');
    const otras = [];
    for (const m of nz.metodos.filter(x => x.hueco_hora != null)) {
      for (const z of zonas) {
        if (z.id === nz.id) continue;
        let tocada = otras.find(x => x.id === z.id);
        for (const [k, m2] of (tocada ?? z).metodos.entries()) {
          if (m2.hueco_hora !== m.hueco_hora || lado(m2) !== lado(m) || JSON.stringify(m2.ranuras) === JSON.stringify(m.ranuras)) continue;
          if (!tocada) { tocada = $state.snapshot(z); otras.push(tocada); }
          tocada.metodos[k] = { ...tocada.metodos[k], ranuras: structuredClone($state.snapshot(m.ranuras)) };
        }
      }
    }
    return otras.length ? ed.guardarVarios('zonas', [nz, ...otras]) : ed.guardar('zonas', nz);
  }
  let buscaZona = $state(''), editandoZ = $state(null);
  const zonas = $derived(ix.p.zonas ?? []);
  const baseZona = $derived(new Map((hack?.base.zonas ?? []).map(z => [z.id, z])));
  const zonaCambiada = z => JSON.stringify(baseZona.get(z.id)?.metodos) !== JSON.stringify(z.metodos);
  const listaZonas = $derived.by(() => {
    const q = buscaZona.trim().toLowerCase();
    if (!q) return zonas;
    return zonas.filter(z => z.nombre.toLowerCase().includes(q) || z.metodos.some(m => m.ranuras.some(r => r.especie && nombreEsp(r.especie).toLowerCase().includes(q))));
  });
  const resumenZona = z => [...new Set(z.metodos.flatMap(m => m.ranuras.map(r => r.especie)).filter(Boolean))].slice(0, 6).map(nombreEsp).join(' · ');
  // ---- Secciones del editor (v0.40): una pantalla de inicio con teselas y cada sección en su propia vista
  let seccion = $state(null);
  // v1.45: la sección abierta va en el historial: el botón «atrás» del móvil vuelve al inicio del hack en vez de salir de la app,
  // y al recargar la página sigues en la misma sección. De una sección a otra no se apila: «atrás» lleva siempre al inicio.
  const secDelHistorial = () => { const s = history.state; return s?.sec && s.hack === hackId ? s.sec : null; };
  function irSeccion(k) {
    if (!k) return salirSeccion();
    try { history[seccion ? 'replaceState' : 'pushState']({ sec: k, hack: hackId }, ''); } catch { /* sin historial */ }
    seccion = k;
  }
  function salirSeccion() { if (secDelHistorial()) history.back(); else seccion = null; }
  $effect(() => { const f = () => { if (location.hash === '#hack' || !location.hash) seccion = secDelHistorial(); }; addEventListener('popstate', f); return () => removeEventListener('popstate', f); });
  // Qué secciones del hack corresponden a cada pantalla (para «Volver al original» de la pantalla entera)
  const SEC_HIJO = { entrenadores: ['entrenadores'], salvajes: ['zonas'], objetos: ['objetos_mapa', 'tiendas'], regalos: ['regalos'], encuentros: ['encuentros'], frente: ['frente'], mt: ['maquinas', 'tutores'] };
  const secHijo = $derived((SEC_HIJO[seccion] ?? []).filter(x => (hack?.hijo[x] ?? []).length));
  async function resetSeccion(ss, titulo) {
    const n = ss.reduce((t, x) => t + (hack?.hijo[x] ?? []).length, 0);
    const conReceta = capasActivas.length > 0;
    if (!await confirmar({ titulo: conReceta ? `¿Quitar los cambios a mano de ${titulo}?` : `¿Volver al original en ${titulo}?`, texto: `Se quitan ${n === 1 ? 'el cambio a mano' : `los ${n} cambios a mano`} de esta sección${conReceta ? '; queda como la deja la receta del hack' : ''}. Podrás deshacerlo justo después.`, si: conReceta ? 'Quitarlos' : 'Volver al original' })) return;
    editando = null; editandoZ = null;
    try { await ed.restaurarSecciones(ss); avisar(`${titulo}: vuelta al original`, { deshacer: () => ed.deshacer() }); } catch (e) { error = e.message; }
  }
  // v0.72: se recuerda la última sección abierta de cada hack («Seguir con…» en el inicio)
  let ultima = $state(null);
  const claveUltima = () => `fragua-ultima-${hack?.hijo.manifiesto.id}`;
  const abrir = k => {
    irSeccion(k); editando = null; editandoZ = null; bienvenida = null; window.scrollTo?.({ top: 0 });
    if (k && !['generar', 'cambios'].includes(k)) { ultima = k; try { localStorage.setItem(claveUltima(), k); } catch {} }
  };
  const hackId = $derived(hack?.hijo.manifiesto.id ?? null);
  // id del hack recién creado que muestra los primeros pasos (solo ese hack)
  let bienvenida = $state(null);
  $effect(() => { const id = hackId; seccion = secDelHistorial(); let u = null; try { u = id ? localStorage.getItem(`fragua-ultima-${id}`) : null; } catch {} ultima = u; });
  // Avisos antes de generar (v0.50): en Generar y, desde v0.72, en el inicio del hack
  const avisos = $derived(hack && (seccion === 'generar' || !seccion) ? avisosHack({ ...ix.p, receta: hack.hijo.receta }, hack.base) : []);
  const resumen = $derived(hack ? resumenHack(hack, ix.reglas) : null);
  const limpia = $derived(esLimpia(hack?.base.manifiesto.lectura?.crc32));
  const nCambios = $derived(hack ? contarCambios(hack.hijo) : 0);
  const nSec = (...ss) => ss.reduce((n, x) => n + (hack?.hijo[x] ?? []).length, 0);
  // v0.83: receta por capas y cambios a mano
  const NOM_MANO = [['especies', 'Pokémon', 'Pokémon'], ['movimientos', 'movimiento', 'movimientos'], ['entrenadores', 'entrenador', 'entrenadores'], ['zonas', 'zona', 'zonas'], ['objetos_mapa', 'objeto del suelo', 'objetos del suelo'], ['tiendas', 'tienda', 'tiendas'], ['regalos', 'regalo', 'regalos'], ['encuentros', 'combate fijo o premio', 'combates fijos o premios'], ['objetos', 'objeto', 'objetos'], ['habilidades', 'habilidad', 'habilidades'], ['tipos', 'tipo', 'tipos'], ['maquinas', 'MT', 'MT'], ['tutores', 'tutor', 'tutores'], ['frente', 'Pokémon del Frente Batalla', 'Pokémon del Frente Batalla']];
  const manuales = $derived.by(() => {
    const partes = NOM_MANO.map(([s, a, b]) => [nSec(s), ...(s === 'frente' && ['rs', 'dp'].includes(hack?.base.manifiesto.juego_base) ? ['Pokémon de la Torre Batalla', 'Pokémon de la Torre Batalla'] : s === 'frente' && hack?.base.manifiesto.juego_base === 'b2w2' ? ['Pokémon del Metro Batalla o el PWT', 'Pokémon del Metro Batalla y el PWT'] : s === 'frente' && hack?.base.manifiesto.juego_base === 'bw' ? ['Pokémon del Metro Batalla', 'Pokémon del Metro Batalla'] : [a, b])]).filter(([n]) => n);
    return { n: partes.reduce((t, [n]) => t + n, 0), texto: partes.map(([n, a, b]) => `${n} ${n === 1 ? a : b}`).join(', ') };
  });
  const capasActivas = $derived(hack ? [['regulacion', 'Regulación actual'], ['aleatorio', 'Aleatorio'], ['evo', 'Evoluciones'], ['dificultad', 'Dificultad']].filter(([k]) => hack.hijo.receta?.[k]).map(([, t]) => t) : []);
  const secciones = $derived(hack ? [
    { k: 'pokemon', t: 'Pokémon', d: 'Estadísticas, tipos, movimientos, evoluciones', ir: 'pokedex', c: nSec('especies') },
    { k: 'movimientos', t: 'Movimientos', d: 'Potencia, precisión, tipo, PP', ir: 'movimientos', c: nSec('movimientos') },
    ...(ents.length ? [{ k: 'entrenadores', t: 'Entrenadores', d: `${ents.length} equipos`, c: nSec('entrenadores') }] : []),
    ...(zonas.length ? [{ k: 'salvajes', t: 'Pokémon salvajes', d: `${zonas.length} zonas`, c: nSec('zonas') }] : []),
    ...((ix.p.objetos_mapa ?? []).length || (ix.p.tiendas ?? []).length ? [{ k: 'objetos', t: 'Objetos y tiendas', d: `${(ix.p.objetos_mapa ?? []).length} objetos · ${(ix.p.tiendas ?? []).length} tiendas`, c: nSec('objetos_mapa', 'tiendas') }] : []),
    ...((ix.p.regalos ?? []).length ? [{ k: 'regalos', t: 'Iniciales y regalos', d: `${(ix.p.regalos ?? []).length} Pokémon`, c: nSec('regalos') }] : []),
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) && (ix.p.maquinas ?? []).some(m => /^tm/.test(m.id)) ? [{ k: 'mt', t: (ix.p.tutores ?? []).length ? 'MT y tutores' : 'MT', d: `Qué movimiento enseña cada una${(ix.p.tutores ?? []).length ? ' y cada tutor' : ''}`, c: nSec('maquinas', 'tutores') }] : []),
    ...((ix.p.encuentros ?? []).some(x => x.tipo !== 'concurso') ? [{ k: 'encuentros', t: (ix.p.encuentros ?? []).some(x => x.tipo === 'casino' || x.tipo === 'concurso') ? 'Combates fijos y premios' : 'Combates fijos e intercambios', d: `${(ix.p.encuentros ?? []).filter(x => x.tipo !== 'concurso').length} Pokémon`, c: nSec('encuentros') }] : []),
    ...((ix.p.frente ?? []).length ? [hack.base.manifiesto.juego_base === 'b2w2' ? { k: 'frente', t: 'Metro Batalla y PWT', d: `Los rivales de los trenes, de los torneos y del ${sitioRasca5(esBlanco2(hack.base.manifiesto.codigo_juego))}`, c: nSec('frente') } : esBW ? { k: 'frente', t: 'Metro Batalla', d: 'Los Pokémon de sus rivales y de los Jefes Metro', c: nSec('frente') } : ['rs', 'dp'].includes(hack.base.manifiesto.juego_base) ? { k: 'frente', t: 'Torre Batalla', d: 'Los Pokémon de sus rivales', c: nSec('frente') } : { k: 'frente', t: 'Frente Batalla', d: ['pt', 'hgss'].includes(hack.base.manifiesto.juego_base) ? 'Rivales, alquiler, Sala y Ases' : 'Rivales, alquiler y Ases', c: nSec('frente') }] : []),
  ] : []);
  const herramientas = $derived(hack ? [
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) && ents.length ? [{ k: 'rapido', t: 'Hack rápido', d: 'Lo principal en una pantalla: aleatorio, dificultad y mejoras' }] : []),
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) && ents.length ? [{ k: 'jefes', t: 'Resumen de jefes', d: 'Equipos de líderes, rival y Alto Mando, en orden' }] : []),
    ...((ix.p.zonas ?? []).length || (ix.p.entrenadores ?? []).length ? [{ k: 'guia', t: 'Guía de partida', d: 'Qué hay en cada sitio: Pokémon, entrenadores, objetos y tiendas' }] : []),
    ...((ix.p.zonas ?? []).length ? [{ k: 'dex', t: 'Pokédex del hack', d: 'Qué Pokémon se pueden conseguir y dónde' }] : []),
    { k: 'bloque', t: 'En bloque', d: 'Cambia algo de todos los Pokémon a la vez: captura, huevos, niveles' },
    ...((ix.p.movimientos ?? []).length ? [{ k: 'actualizar', t: 'Regulación actual', d: 'Movimientos y Pokémon con los datos de los juegos nuevos' }] : []),
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) ? [{ k: 'aleatorio', t: 'Aleatorio', d: (ix.p.regalos ?? []).length ? 'Cambia al azar salvajes, entrenadores e iniciales' : 'Cambia al azar salvajes, entrenadores y movimientos' }] : []),
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base) ? [{ k: 'categorias', t: 'Físico/Especial', d: ix.reglas.categoria_dano === 'por_movimiento' ? 'Activado: cada ataque es físico o especial por sí mismo' : 'Que cada ataque sea físico o especial por sí mismo, no por su tipo' }] : []),
    ...((sinCombate && espacioEnt) || ['frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) ? [{ k: 'dificultad', t: 'Dificultad', d: 'Entrenadores con más nivel y jefes más fuertes' }] : []),
    ...((ix.p.objetos_mapa ?? []).length ? [{ k: 'nuzlocke', t: 'Nuzlocke', d: 'Sin Revivir, Poké Balls pronto y sin intercambios' }] : []),
    { k: 'evoluciones', t: 'Evoluciones', d: 'Cómo evoluciona cada uno; quita las de intercambio' },
    ...(['frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) ? [{ k: 'mejoras3', t: 'Mejoras del juego', d: (() => { const n = nMejoras3(ix.reglas.parches_gba); return n ? `${n} activada${n === 1 ? '' : 's'}` : esB2 ? 'Límite de nivel, modo Reto desde el principio, Repelente infinito…' : esBW ? 'Texto rápido, MO sin enseñarlas, Repelente infinito…' : hack.base.manifiesto.juego_base === 'hgss' ? 'Texto rápido, MT reutilizables, MO sin enseñarlas…' : ['pt', 'dp'].includes(hack.base.manifiesto.juego_base) ? 'Texto rápido, MT reutilizables, Repelente infinito…' : 'Tickets de evento, texto rápido, MT reutilizables…'; })(), c: nMejoras3(ix.reglas.parches_gba) }] : []), // v1.33: Esmeralda; topes/final no cuentan
    ...(es2 && ents.length ? [{ k: 'nivel', t: 'Mejoras del juego', d: (() => { const pc = ix.reglas.parches_cristal ?? {}; const n = [pc.limite, pc.caramelo, pc.repelente, pc.correr, pc.mt, pc.texto, pc.obediencia, pc.botiquin, pc.mo, pc.gsball, pc.recordador, pc.variocolor].filter(Boolean).length; return n ? `${n} activada${n === 1 ? '' : 's'}` : 'Límite de nivel, Caramelo Raro, Repelente, correr, MT…'; })() }] : []),
    ...(['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack.base.manifiesto.juego_base) ? [{ k: 'sustituir', t: 'Sustituir', d: 'Cambia un Pokémon o un movimiento por otro en todo el juego' }] : []),
  ] : []);
  // v1.47: el inicio del hack en tres pestañas: lo que cambia mucho de una vez, lo que se toca uno a uno y lo que se mira
  const DE_PEST = { sustituir: 'mano', jefes: 'revisar', guia: 'revisar', dex: 'revisar' };
  const ORDEN = ['rapido', 'dificultad', 'aleatorio', 'nuzlocke', 'nivel', 'mejoras3', 'evoluciones', 'actualizar', 'categorias', 'bloque', 'receta', 'cambios', 'jefes', 'guia', 'dex'];
  const pests = $derived.by(() => {
    if (!hack) return [];
    const h = herramientas.map(x => ({ ...x, p: DE_PEST[x.k] ?? 'rapido' })).sort((a, b) => ORDEN.indexOf(a.k) - ORDEN.indexOf(b.k));
    return [
      { k: 'rapido', t: 'Rápido', i: 'rapido', d: 'Muchos cambios de una vez', lista: [...h.filter(x => x.p === 'rapido'), { k: 'receta', t: 'Receta del hack', d: `${capasActivas.length ? capasActivas.join(' → ') : 'Lo que has aplicado de esta lista, en orden'}${manuales.n ? ` · ${manuales.n} a mano` : ''}` }] },
      { k: 'mano', t: 'A mano', i: 'editar', d: 'Uno a uno, lo que quieras', lista: [...secciones, ...h.filter(x => x.p === 'mano')] },
      { k: 'revisar', t: 'Revisar', i: 'guia', d: 'Cómo está quedando', lista: [{ k: 'cambios', t: 'Cambios', d: nCambios ? 'Lista de cambios, copias y resumen para compartir' : 'Copias de seguridad y duplicar', c: nCambios }, ...h.filter(x => x.p === 'revisar')] },
    ];
  });
  let pest = $state((() => { try { return sessionStorage.getItem('fragua-pest'); } catch { return null; } })());
  const pestVista = $derived(pest ?? (herramientas.some(x => x.k === 'rapido') ? 'rapido' : 'mano'));
  function irPest(k) { pest = k; try { sessionStorage.setItem('fragua-pest', k); } catch { /* sin almacenamiento */ } }
  function teclaPest(e) {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); const l = pests.map(p => p.k); irPest(l[(l.indexOf(pestVista) + d + l.length) % l.length]);
    e.currentTarget.querySelectorAll('button')[l.indexOf(pestVista)]?.focus();
  }
  const kb = n => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
</script>

<section class="hack">
  {#if !hack}
    {#if nuevoAqui}
      <div class="port"><Escena /></div>
      <div class="port-tx"><h1>Crea tu propio hack de Pokémon</h1><p>Elige tu juego, cambia lo que quieras y descarga el resultado. Gratis, en español y sin instalar nada. Tu ROM no sale de tu dispositivo.</p></div>
    {:else}
    <header class="pag-cab">
      <span class="t-ico"><Icono n="hack" tam={24} /></span>
      <div><h1>Crear hack</h1><small>Cambia un juego a tu gusto y descarga la ROM modificada. Todo se hace en tu dispositivo: la ROM no se sube a ningún sitio.</small></div>
    </header>
    {/if}
    <ol class="como" aria-label="Cómo funciona">
      <li><span class="c-ico"><Icono n="rom" tam={22} /></span><b>Elige tu ROM</b><small>La original, sin modificar</small></li>
      <li><span class="c-ico"><Icono n="editar" tam={22} /></span><b>Cambia lo que quieras</b><small>Pokémon, entrenadores, salvajes…</small></li>
      <li><span class="c-ico"><Icono n="descargar" tam={22} /></span><b>Genera y juega</b><small>ROM nueva y parche .bps</small></li>
    </ol>
    <div class="archivo">
      <div class="arch-cab"><span class="paso"><Icono n="mas" tam={18} /></span><div><b>Nuevo hack</b><small>Carga la ROM original, sin modificar</small></div></div>
      <label class="campo">Nombre del hack<input bind:value={nombre} placeholder="Mi hack" aria-label="Nombre del nuevo hack" /></label>
      {#if roms.length}
        <p class="eleccion">Desde un juego guardado en este dispositivo:</p>
        <ul class="biblio">
          {#each roms as r (r.crc)}
            <li>
              <span class="nom"><b>{r.juego}</b><small>{r.archivo} · {kb(r.tamano)}</small></span>
              <button class="mini prim-mini" disabled={!!paso} onclick={() => desdeBiblioteca(r)}>Crear hack</button>
              <button class="mini" disabled={!!paso} onclick={() => quitarRom(r)} aria-label="Quitar {r.juego} de este dispositivo">Quitar</button>
            </li>
          {/each}
        </ul>
        <p class="eleccion">O desde otra ROM:</p>
      {/if}
      {#if paso}<div class="leyendo" role="status"><span class="girar" aria-hidden="true"></span><span>{paso}{progreso > 0 && progreso < 1 ? ` ${Math.round(progreso * 100)} %` : ''}</span></div>{/if}
      <label class="boton-archivo" class:oculto={!!paso}>Elegir ROM (.gb, .gbc, .gba, .nds o .zip)<input type="file" disabled={!!paso} onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; empezar(f); }} /></label>
      {#if error}<p class="error" role="alert">{error}</p>{/if}
      <label class="chk guardar"><input type="checkbox" bind:checked={guardarEnDispositivo} /> Guardar la ROM en este dispositivo para no tener que elegirla otra vez</label>
    </div>
    {#if avisoBiblio}<p class="nota aviso">{avisoBiblio}</p>{/if}
    {#if hacks.length}
      <h2>Tus hacks</h2>
      <ul class="lista">
        {#each hacks as h (h.manifiesto.id)}
          <li><button onclick={() => elegir(h.manifiesto.id)}><span class="nom">{h.manifiesto.nombre}</span><span class="sub">{contarCambios(h)} cambios</span></button></li>
        {/each}
      </ul>
    {/if}
    {#if nuevoAqui}<Portada />{/if}
    <JuegosAdmitidos />
  {:else}
    {#if seccion}
    <div class="hack-cab">
      <div class="hack-nom"><b>{hack.hijo.manifiesto.nombre}</b><small><span class="base-txt">Basado en {hack.base.manifiesto.nombre.replace(/ \(ROM.*$/, '')}</span><span class="n-movil" role="button" tabindex="0" onclick={() => abrir('cambios')} onkeydown={e => e.key === 'Enter' && abrir('cambios')}>{nCambios === 1 ? '1 cambio' : `${nCambios} cambios`}</span></small></div>
      <button class="cambios-n" class:hay={nCambios > 0} onclick={() => abrir('cambios')}>{nCambios === 1 ? '1 cambio' : `${nCambios} cambios`}</button>
      <span class="hist">
        <button class="ico-btn" disabled={!ed.nDeshacer} onclick={() => ed.deshacer()} aria-label="Deshacer el último cambio" title="Deshacer"><Icono n="deshacer" tam={20} /></button>
        <button class="ico-btn" disabled={!ed.nRehacer} onclick={() => ed.rehacer()} aria-label="Rehacer" title="Rehacer"><Icono n="rehacer" tam={20} /></button>
      </span>
      <button class="gen-btn" onclick={() => abrir('generar')}><Icono n="generar" tam={20} />Generar</button>
    </div>
    {/if}
    {#if desactualizado}
      <div class="aviso-act">
        {#if paso}<p>{paso}</p>
        {:else}
          <p><b>Hay datos nuevos para este juego</b> ({es2 ? 'Pokémon salvajes, entrenadores, objetos, tiendas, efectos de los ataques, iniciales y regalos' : hack.base.manifiesto.juego_base === 'frlg' ? 'ciclos de huevo, mejoras del juego ya puestas, tutores, combates fijos, premios del Casino, intercambios, IA de los entrenadores, objetos que llevan los salvajes, iniciales, regalos, objetos del suelo y tiendas' : hack.base.manifiesto.juego_base === 'e' ? 'tutores, combates fijos, intercambios, jefes, iniciales, regalos, ciclos de huevo, objetos del suelo y tiendas' : hack.base.manifiesto.juego_base === 'rs' ? 'mejoras del juego ya puestas, Físico/Especial y Torre Batalla' : hack.base.manifiesto.juego_base === 'hgss' ? 'iniciales, regalos, fósiles, premios de los Casinos, objetos del suelo, tiendas, tutores, salvajes especiales, Frente Batalla y jefes' : hack.base.manifiesto.juego_base === 'pt' ? 'todos los objetos ocultos, tutores, tiendas, iniciales, regalos, fósiles, combates fijos, Frente Batalla, jefes y objetos de combate de los entrenadores' : hack.base.manifiesto.juego_base === 'dp' ? 'Torre Batalla, combates fijos, errantes, intercambios, iniciales, regalos, fósiles, objetos del suelo y tiendas' : hack.base.manifiesto.juego_base === 'b2w2' ? 'combates fijos, intercambios, iniciales, regalos, fósiles, objetos del suelo, tiendas, MT, tutores, jefes, clases, IA y objetos de los entrenadores, apariciones masivas y Claros Ocultos' : hack.base.manifiesto.juego_base === 'bw' ? 'combates fijos, errante, intercambios, iniciales, regalos, fósiles, objetos del suelo, tiendas, MT, jefes, clases, IA y objetos de los entrenadores, y apariciones masivas' : 'Pokémon salvajes'}). Elige la ROM original para leerlos; tus cambios se conservan.</p>
          <label class="boton-archivo mini">Elegir la ROM<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) actualizarBase(f); }} /></label>
        {/if}
      </div>
    {/if}
    {#if !seccion && bienvenida === hackId && herramientas.some(x => x.k === 'rapido')}
      <div class="bienv entra">
        <p class="b-ok"><span class="b-ico"><Icono n="hecho" tam={18} /></span><span><b>{hack.base.manifiesto.nombre.replace(/ \(ROM.*$/, '')} reconocido</b><small>{limpia ? 'Copia limpia verificada. ' : ''}Todo se hace en tu dispositivo.</small></span></p>
        <h2>¿Cómo quieres empezar?</h2>
        <p class="sub">Puedes cambiar de idea en cualquier momento.</p>
        <button class="b-op oscura" onclick={() => abrir('rapido')}>
          <span class="b-op-ico"><Icono n="rapido" tam={22} /></span>
          <b>Jugar ya</b>
          <small>Eliges {herramientas.some(x => x.k === 'nivel' || x.k === 'mejoras3') ? 'dificultad y mejoras' : 'aleatorio y dificultad'} en una pantalla y generas el parche en un par de minutos.</small>
        </button>
        <button class="b-op" onclick={() => (bienvenida = null)}>
          <span class="b-op-ico"><Icono n="editar" tam={22} /></span>
          <b>Crear con detalle</b>
          <small>Editas Pokémon, entrenadores, movimientos y reglas uno a uno.</small>
        </button>
      </div>
    {:else if !seccion}
      {@const ultimaInfo = [...secciones, ...herramientas].find(x => x.k === ultima && !x.ir)}
      <Escena baja titulo="" />
      <div class="inicio">
        <div class="ini-cab">
          <div class="ini-fila">
            <h2>{hack.hijo.manifiesto.nombre}</h2>
            <span class="hist">
              <button class="ico-btn" disabled={!ed.nDeshacer} onclick={() => ed.deshacer()} aria-label="Deshacer el último cambio" title="Deshacer"><Icono n="deshacer" tam={20} /></button>
              <button class="ico-btn" disabled={!ed.nRehacer} onclick={() => ed.rehacer()} aria-label="Rehacer" title="Rehacer"><Icono n="rehacer" tam={20} /></button>
            </span>
          </div>
          <p><span>Basado en {hack.base.manifiesto.nombre.replace(/ \(ROM.*$/, '')}</span>
            {#if limpia}<span class="sello ok"><Icono n="hecho" tam={13} />Copia original verificada</span>
            {:else}<button class="sello" aria-expanded={verSello} onclick={() => (verSello = !verSello)}>{idiomaRom ? `ROM en ${idiomaRom}` : 'ROM sin verificar'}<Icono n="info" tam={14} /></button>{/if}
          </p>
          {#if verSello && !limpia}<p class="nota sello-txt">{#if idiomaRom}Fragua está hecha y probada con las ediciones españolas. Con esta puedes cambiar los datos, pero alguna mejora del juego puede no estar disponible.{:else}Esta ROM no coincide con ninguna copia original española de la lista pública No-Intro. Suele ser un hack de otra persona o una copia retocada. Se puede usar igual: prueba el resultado antes de empezar una partida larga.{/if}</p>{/if}
        </div>
        <div class="cifras">
          <button onclick={() => abrir('cambios')}><b>{nCambios}</b><small>{nCambios === 1 ? 'cambio' : 'cambios'}</small></button>
          {#if herramientas.some(x => x.k === 'nivel' || x.k === 'mejoras3')}<button onclick={() => abrir(herramientas.some(x => x.k === 'nivel') ? 'nivel' : 'mejoras3')}><b>{resumen.nMejoras}</b><small>{resumen.nMejoras === 1 ? 'mejora' : 'mejoras'}</small></button>{/if}
          {#if herramientas.some(x => x.k === 'dificultad')}<button onclick={() => abrir('dificultad')}><b class="txt">{resumen.dificultad}</b><small>dificultad</small></button>{/if}
        </div>
        <button class="gen-inicio" onclick={() => abrir('generar')}><Icono n="generar" tam={20} />Generar ROM y parche</button>
      </div>
      {#if avisos.length}
        <button class="avisos-ini" onclick={() => abrir('generar')}>
          <Icono n="aviso" tam={18} />
          <span><b>{avisos.length === 1 ? '1 aviso antes de generar' : `${avisos.length} avisos antes de generar`}</b><small>{avisos[0].texto}</small></span>
          <span class="ir">Revisar</span>
        </button>
      {/if}
      {#if ultimaInfo}<button class="sigue" onclick={() => abrir(ultimaInfo.k)}><Icono n={ultimaInfo.k} tam={18} /><span>Seguir con <b>{ultimaInfo.t}</b></span></button>{/if}
      <Buscador {ix} {abrirFicha} irA={(k, q = '') => { abrir(k); if (k === 'entrenadores') buscaEnt = q; if (k === 'salvajes') buscaZona = q; }} />
      <div class="pests" role="tablist" aria-label="Qué quieres hacer" tabindex="-1" onkeydown={teclaPest}>
        {#each pests as p (p.k)}<button role="tab" id="pe-{p.k}" aria-selected={pestVista === p.k} aria-controls="pp-{p.k}" tabindex={pestVista === p.k ? 0 : -1} class:on={pestVista === p.k} onclick={() => irPest(p.k)}><Icono n={p.i} tam={18} />{p.t}</button>{/each}
      </div>
      {#each pests as p (p.k)}
        <div class="teselas" role="tabpanel" id="pp-{p.k}" data-pest={p.k} aria-labelledby="pe-{p.k}" hidden={pestVista !== p.k}>
          {#each p.lista as x (x.k)}
            <button class="tesela" onclick={() => (x.ir ? irVista(x.ir) : abrir(x.k))}>
              <span class="t-ico"><Icono n={x.k} tam={24} /></span>
              <span class="t-txt"><b>{x.t}</b><small>{x.d}</small></span>
              {#if x.c}<span class="t-cambios" title="Cambios en esta sección">{x.c}</span>{/if}
            </button>
          {/each}
        </div>
      {/each}
      {#if espacioEnt && pestVista === 'mano'}
        <div class="espacio" class:lleno={usadoEnt > espacioEnt}>
          <div class="medidor"><span style:width="{Math.min(100, (usadoEnt / espacioEnt) * 100)}%"></span></div>
          <small>Espacio para equipos de entrenadores: {usadoEnt > espacioEnt ? `no caben todos` : `${Math.round((1 - usadoEnt / espacioEnt) * 100)} % libre`}</small>
        </div>
      {/if}
      <p class="sub otro"><button class="enlace" onclick={() => elegir(hack.base.manifiesto.comparar_con ?? 'negro2-blanco2')}>Salir del hack</button> · <button class="enlace" onclick={() => abrir('cambios')}>Copias, duplicar y empezar de nuevo</button></p>
    {:else}
      {@const info = [...secciones, ...herramientas, { k: 'generar', t: 'Generar ROM', d: '' }, { k: 'cambios', t: 'Cambios', d: '' }, { k: 'receta', t: 'Receta del hack', d: '' }].find(x => x.k === seccion)}
      <button class="volver" onclick={salirSeccion}><Icono n="volver" tam={18} />Secciones</button>
      {#key seccion}<div class="entra">
      <div class="sec-cab">
        <h2 class="sec-tit"><span class="t-ico"><Icono n={seccion} tam={24} /></span>{info?.t ?? ''}</h2>
        {#if secHijo.length}<button class="reset-sec" onclick={() => resetSeccion(secHijo, info?.t ?? '')}><Icono n="original" tam={16} />{capasActivas.length ? 'Quitar cambios a mano' : 'Volver al original'}</button>{/if}
      </div>
      {#key hack.hijo.manifiesto.id}
      {#if seccion === 'entrenadores'}
    {#if ents.length}
      {#if sinCombate}
        <p class="sub">{ents.length} entrenadores</p>
        {#if espacioEnt}
          <div class="espacio" class:lleno={usadoEnt > espacioEnt}>
            <div class="medidor"><span style="width: {Math.min(100, (usadoEnt / espacioEnt) * 100)}%"></span></div>
            <small>{usadoEnt > espacioEnt ? `No caben todos los equipos: quita Pokémon, objetos o movimientos a algunos entrenadores.` : `Espacio para equipos: ${Math.round((1 - usadoEnt / espacioEnt) * 100)} % libre (caben unos ${Math.floor((espacioEnt - usadoEnt) / 2)} Pokémon más).`}</small>
            <details class="mas-info"><summary>Más información</summary><p>{usadoEnt > espacioEnt ? `Te pasas en ${usadoEnt - espacioEnt} bytes.` : `Quedan ${espacioEnt - usadoEnt} bytes.`} Cada Pokémon ocupa 2 bytes, 1 más si lleva objeto y 4 más si tiene movimientos propios.{espacioBanco && espacioEnt > espacioBanco ? (usadoEnt > espacioBanco ? ' Los equipos ya no caben en su sitio original: al generar la ROM se mueven a una zona libre.' : ` Si pasan de ${espacioBanco} bytes, al generar la ROM se mueven a una zona libre.`) : ''}</p></details>
          </div>
        {/if}
      {/if}
      <div class="filtros-ent">
        <input type="search" placeholder="Nombre, número o Pokémon" bind:value={buscaEnt} aria-label="Buscar entrenador" />
      </div>
        {#if !sinCombate}<p class="sub">{cuenta.individual} individuales · {cuenta.doble} {cuenta.doble === 1 ? 'doble' : 'dobles'}{#if COMBATES.length > 2}{' · '}{cuenta.triple} {cuenta.triple === 1 ? 'triple' : 'triples'} · {cuenta.rotatorio} {cuenta.rotatorio === 1 ? 'rotatorio' : 'rotatorios'}{/if}</p>{/if}
        {#if esBW}<div class="acciones">
          <button disabled={guardandoEnt || (!cuenta.triple && !cuenta.rotatorio && !!ix.reglas.parches_gba?.sinTriples)} onclick={() => pasar(['triple', 'rotatorio'], 'sinTriples')}>Triples y rotatorios a individuales</button>
          <button disabled={guardandoEnt || (!cuenta.doble && !!ix.reglas.parches_gba?.sinDobles)} onclick={() => pasar(['doble'], 'sinDobles')}>Dobles a individuales</button>
        </div>
        <p class="nota">Solo combates contra entrenadores: la hierba oscura no cambia. «Dobles» incluye los combates con {esB2 ? '' : 'Cheren de '}compañero. Las dos se quitan en Mejoras del juego.</p>{/if}
      <details class="mas-info ops" open={soloEsp || verSinUso}>
        <summary>{sinCombate || esBW ? 'Filtros' : 'Filtros y combates dobles'}</summary>
        <div>
        <label class="chk"><input type="checkbox" bind:checked={soloEsp} /> {sinCombate ? 'Solo con cambios' : 'Solo combates no individuales o con cambios'}</label>
        {#if nSinUso}<label class="chk"><input type="checkbox" bind:checked={verSinUso} /> Mostrar los {nSinUso} registros sin usar <small class="sub">(el juego no los usa; ninguna herramienta los cambia)</small></label>{/if}
        {#if !sinCombate}
        <div class="acciones">
          {#if !esBW}<button disabled={guardandoEnt || cuenta.individual === ents.length} onclick={() => cambiarCombate(ents.filter(t => real(t) !== 'individual'), 'individual')}>Hacer todos individuales</button>{/if}
          {#if GBA.includes(hack.base.manifiesto.juego_base)}<button disabled={guardandoEnt || !paraDobles.length} onclick={() => cambiarCombate(paraDobles, 'doble')}>Hacer dobles los de 2 o más Pokémon</button>{/if}
        </div>
        {#if GBA.includes(hack.base.manifiesto.juego_base)}<p class="nota">Dobles: el entrenador saca dos Pokémon a la vez. Ej.: Brock con Geodude y Onix juntos. Necesitas llevar al menos dos Pokémon: con uno solo, el juego muestra un segundo Pokémon tuyo que no existe{['frlg', 'e', 'rs'].includes(hack.base.manifiesto.juego_base) ? ' (se arregla con la mejora «Combates dobles solo con 2 Pokémon»)' : ''}. Por eso el primer combate contra el rival no cambia.</p>{/if}
        {/if}
        </div>
      </details>
      {@const entAbierto = pantalla.ancha && editando ? listaEnt.find(x => x.id === editando) ?? ix.p.entrenadores.find(x => x.id === editando) : null}
      <div class="lado-lado" class:dos={!!entAbierto}>
      <ul class="ents">
        {#each listaEnt.slice(0, 150) as t (t.id)}
          {@const o = baseEnt.get(t.id)}
          <li class:abierto={editando === t.id}>
            <div class="cab-ent">
              <span class="nom"><b>{nombreCompleto(t)}</b> {#if !t.nombre.includes(`n.º ${t.indice}`)}<small class="sin-salto">n.º {t.indice}</small>{/if}
                {#if o && o.combate !== real(t)}<small class="cambiado">antes {o.combate}</small>{/if}
                {#if o && t.equipo && JSON.stringify(o.equipo) !== JSON.stringify(t.equipo)}<small class="cambiado">equipo cambiado</small>{/if}
                {#if t.equipo}<small class="resumen">{t.equipo.map(m => `${nombreEsp(m.especie)} ${m.nivel}`).join(' · ')}</small>{/if}</span>
              {#if COMBATES.length > 1 && !sinCombate}
                <select value={real(t)} disabled={guardandoEnt} aria-label="Tipo de combate de {t.nombre}" onchange={e => cambiarCombate([t], e.currentTarget.value)}>
                  {#each COMBATES as [k, n]}<option value={k} disabled={t.n_pokemon < MIN[k]}>{n}</option>{/each}
                </select>
              {/if}
              {#if t.equipo}<button class="mini" onclick={() => (editando = editando === t.id ? null : t.id)} aria-expanded={editando === t.id}>{editando === t.id ? 'Cerrar' : 'Equipo'}</button>{/if}
            </div>
            {#if editando === t.id && !pantalla.ancha}{#key ed.revision}<EditorEquipo {t} {ix} deshacerPaso={() => ed.deshacer()} orig={o} restaurar={ed.modificado('entrenadores', t.id) ? () => ed.restaurar('entrenadores', t.id) : null} txtRestaurar={capasActivas.length ? 'Quitar el cambio a mano' : 'Volver al original'} guardar={ent => ed.guardar('entrenadores', { ...ent, combate: ix.p.entrenadores.find(y => y.id === ent.id)?.combate ?? ent.combate })} cerrar={() => (editando = null)} />{/key}{/if}
          </li>
        {:else}<li class="vacio-lista">Ningún entrenador coincide con la búsqueda.</li>{/each}
      </ul>
      {#if entAbierto}
        <aside class="panel-lado" aria-label="Equipo de {entAbierto.nombre}">
          <h3>{nombreCompleto(entAbierto)} {#if !entAbierto.nombre.includes(`n.º ${entAbierto.indice}`)}<small>n.º {entAbierto.indice}</small>{/if}</h3>
          {#key `${entAbierto.id}:${ed.revision}`}<EditorEquipo t={entAbierto} {ix} deshacerPaso={() => ed.deshacer()} orig={baseEnt.get(entAbierto.id)} restaurar={ed.modificado('entrenadores', entAbierto.id) ? () => ed.restaurar('entrenadores', entAbierto.id) : null} txtRestaurar={capasActivas.length ? 'Quitar el cambio a mano' : 'Volver al original'} guardar={ent => ed.guardar('entrenadores', { ...ent, combate: ix.p.entrenadores.find(y => y.id === ent.id)?.combate ?? ent.combate })} cerrar={() => (editando = null)} />{/key}
        </aside>
      {/if}
      </div>
      {#if listaEnt.length > 150}<p class="nota">Se muestran 150 de {listaEnt.length}; usa el buscador.</p>{/if}
      {#if !sinCombate && !esBW}<p class="nota">Los combates en pareja que el juego prepara con dos entrenadores distintos (o con un compañero tuyo) se deciden en los eventos del juego, no aquí.</p><details class="mas-info"><summary>Más información</summary><p>Si dejas uno de esos entrenadores en individual, el juego podría seguir planteándolo como doble.</p></details>{/if}
    {/if}

      {:else if seccion === 'salvajes'}
    {#if zonas.length}
      <p class="sub">{zonas.length} zonas{#if zonas.filter(zonaCambiada).length}{' · '}{zonas.filter(zonaCambiada).length} con cambios{/if}</p>
      <div class="filtros-ent">
        <input type="search" placeholder="Buscar zona o Pokémon" bind:value={buscaZona} aria-label="Buscar zona o Pokémon salvaje" />
      </div>
      {#if ovExc}
        <details class="exc">
          <summary>Pokémon de {ovExc.otra}</summary>
          <p class="nota">Pon en tu {ovExc.esta} los Pokémon salvajes que solo salen en {ovExc.otra} ({[...ovExc.mapa.values()].slice(0, 4).map(nombreEsp).join(', ')}…), en los sitios de sus parejas y a los mismos niveles.</p>
          <label class="chk ex"><input type="radio" name="modoExc" value="dos" bind:group={modoExc} /><span>Las dos versiones<small class="exp">Salen los de las dos. Ej.: {ovExc.ejemplo}. Así completas la Pokédex sin intercambiar.</small></span></label>
          {#if ovExc.conOtra}<label class="chk ex"><input type="radio" name="modoExc" value="otra" bind:group={modoExc} /><span>Como en {ovExc.otra}<small class="exp">Cada exclusivo se cambia por el de {ovExc.otra}; los de {ovExc.esta} dejan de salir.</small></span></label>{/if}
          <button class="prim" disabled={guardandoExc} onclick={aplicarExclusivos}>Poner los de {ovExc.otra}</button>
          {#if msgExc}<p class="ok">{msgExc}</p>{/if}
          <details class="mas-info"><summary>Más información</summary><p>Se guarda como cambio a mano en cada zona, sobre lo que ves ahora: si después haces el aleatorio de salvajes, estas zonas se quedan como estaban aquí. Con los salvajes ya al azar no hace falta: si algún Pokémon de {ovExc.otra} ya sale en algún sitio, su pareja se da por hecha. Para deshacerlo, «Volver al original» en cada zona o Deshacer.</p></details>
        </details>
      {/if}
      {@const zonaAbierta = pantalla.ancha && editandoZ ? zonas.find(x => x.id === editandoZ) : null}
      <div class="lado-lado" class:dos={!!zonaAbierta}>
      <ul class="ents">
        {#each listaZonas.slice(0, 200) as z (z.id)}
          <li class:abierto={editandoZ === z.id}>
            <div class="cab-ent">
              <span class="nom"><b>{z.nombre}</b>
                {#if zonaCambiada(z)}<small class="cambiado">con cambios</small>{/if}
                <small class="resumen">{z.metodos.map(m => (m.condicion === 'gba' ? 'cartuchos de GBA' : m.nombre.replace(/ \(.*$/, ''))).filter((x, i, a) => a.indexOf(x) === i).join(', ')}: {resumenZona(z)}</small></span>
              <button class="mini" onclick={() => (editandoZ = editandoZ === z.id ? null : z.id)} aria-expanded={editandoZ === z.id}>{editandoZ === z.id ? 'Cerrar' : 'Editar'}</button>
            </div>
            {#if editandoZ === z.id && !pantalla.ancha}{#key ed.revision}<EditorZona {z} {ix} deshacerPaso={() => ed.deshacer()} orig={baseZona.get(z.id)} restaurar={ed.modificado('zonas', z.id) ? () => ed.restaurar('zonas', z.id) : null} txtRestaurar={capasActivas.length ? 'Quitar el cambio a mano' : 'Volver al original'} guardar={guardarZona} cerrar={() => (editandoZ = null)} />{/key}{/if}
          </li>
        {:else}<li class="vacio-lista">Ninguna zona coincide con la búsqueda.</li>{/each}
      </ul>
      {#if zonaAbierta}
        <aside class="panel-lado" aria-label="Pokémon salvajes de {zonaAbierta.nombre}">
          <h3>{zonaAbierta.nombre}</h3>
          {#key `${zonaAbierta.id}:${ed.revision}`}<EditorZona z={zonaAbierta} {ix} deshacerPaso={() => ed.deshacer()} orig={baseZona.get(zonaAbierta.id)} restaurar={ed.modificado('zonas', zonaAbierta.id) ? () => ed.restaurar('zonas', zonaAbierta.id) : null} txtRestaurar={capasActivas.length ? 'Quitar el cambio a mano' : 'Volver al original'} guardar={guardarZona} cerrar={() => (editandoZ = null)} />{/key}
        </aside>
      {/if}
      </div>
      {#if listaZonas.length > 200}<p class="nota">Se muestran 200 de {listaZonas.length}; usa el buscador.</p>{/if}
      <p class="nota">Las probabilidades (%) de cada ranura las fija el juego; cambia qué Pokémon hay en cada una y su nivel. Las zonas sin nombre son mapas que el juego elige durante la partida.</p>
    {/if}

      {:else if seccion === 'objetos'}
        <ObjetosMapa {ix} {ed} {hack} parte="objetos" irAzar={() => abrir('aleatorio')} />
      {:else if seccion === 'regalos'}
        <Regalos {ix} {ed} {hack} titulo={false} />
      {:else if seccion === 'encuentros'}
        <Encuentros {ix} {ed} {hack} />
      {:else if seccion === 'frente'}
        <Frente {ix} {ed} {hack} />
      {:else if seccion === 'mt'}
        <MaquinasTutores {ix} {ed} {hack} />
      {:else if seccion === 'receta'}
        <Receta {ed} {hack} {abrir} disponibles={herramientas.map(x => x.k)} {manuales} nMejoras={resumen.nMejoras} />
      {:else if seccion === 'aleatorio'}
        <Aleatorio {ix} {ed} {hack} solo />
      {:else if seccion === 'dificultad'}
        <div class="dif">
          <div class="perfiles" role="radiogroup" aria-label="Perfil de dificultad">
            {#each Object.entries(PERFILES) as [k, pf] (k)}
              <button role="radio" aria-checked={difPerfil === k} class:on={difPerfil === k} onclick={() => perfil(k)}>{pf.nombre}</button>
            {/each}
            <button role="radio" aria-checked={difPerfil === 'personal'} class:on={difPerfil === 'personal'} onclick={() => (difPerfil = 'personal')}>Personalizado</button>
            {#each propios.lista as pr (pr.id)}
              <button role="radio" class="propio" aria-checked={difPerfil === `propio:${pr.id}`} class:on={difPerfil === `propio:${pr.id}`} onclick={() => perfil(`propio:${pr.id}`)} title="Perfil guardado por ti">{pr.nombre}</button>
            {/each}
          </div>
          <p class="nota">{difPerfil === 'normal' ? 'Normal: mismos niveles que el juego original; solo se quitan los Pokémon repetidos de cada equipo.' : difPerfil === 'dificil' ? 'Difícil: niveles un 15 % más altos y jefes más fuertes (más Pokémon cuanto más avanzas, mejores ataques y objetos).' : difPerfil === 'muy_dificil' ? 'Muy difícil: niveles un 30 % más altos y jefes con 6 Pokémon, mejores ataques y objetos de combate.' : difPerfil === 'personal' ? 'Personalizado: eliges tú cada opción.' : 'Tu perfil guardado.'} El perfil rellena las opciones de abajo y luego puedes cambiar lo que quieras.</p><details class="mas-info"><summary>Más información</summary><p>Puedes aplicarla las veces que quieras: siempre se calcula desde el juego original (después del aleatorio y las evoluciones, si los hay), así que no se acumula. Los cambios que hagas tú a mano en un entrenador se respetan.</p></details>
          <div class="dif-fila">
            <label>Subir niveles (%)<input type="number" min="0" max="300" step="5" bind:value={difPct} oninput={tocarDif} aria-label="Porcentaje de subida de nivel" /></label>
            <label class="chk ex"><input type="checkbox" bind:checked={difEvo} onchange={tocarDif} /><span>Evolucionar por nivel<small class="exp">Si con el nivel nuevo ya le tocaría evolucionar, aparece evolucionado. Ej.: un Pidgey de nivel 20 pasa a ser Pidgeotto.</small></span></label>
          </div>
          <p class="nota">Subir niveles: a todos los entrenadores. Ej.: con 20 %, un Pokémon de nivel 10 pasa a nivel 12.</p>
          <h4>Jefes</h4>
          <p class="nota">{es2 ? 'Líderes, rival, Alto Mando, Lance, Rojo y ejecutivos del Team Rocket.' : ['pt', 'dp'].includes(hack?.base.manifiesto.juego_base) ? `Líderes, rival, Equipo Galaxia, Alto Mando y Cintia${hack.base.manifiesto.juego_base === 'pt' ? ', también en las revanchas' : ''}.` : hack?.base.manifiesto.juego_base === 'hgss' ? 'Líderes, rival, Team Rocket, Alto Mando, Lance, Eusine y Rojo, también en las revanchas.' : hack?.base.manifiesto.juego_base === 'bw' ? 'Líderes, Cheren, Bel, N, Ghechis, Alto Mando, Mirto y Cintia, también en las revanchas.' : hack?.base.manifiesto.juego_base === 'b2w2' ? 'Líderes, Matís, Equipo Plasma, Alto Mando, Iris, N, Mirto y Cintia. En el modo Reto, los líderes, el Alto Mando e Iris llevan otros equipos: salen aparte.' : 'Líderes, rival, Giovanni y Alto Mando.'}</p>
          <div class="dif-fila">
            <label>Qué hacer<select bind:value={difModo} onchange={tocarDif} aria-label="Refuerzo de los jefes">
              <option value="tramos">Por etapas: más fuertes cuanto más avanzas</option>
              <option value="sencillo">Sencillo: un Pokémon más y mejores ataques</option>
              <option value="no">Solo subir niveles</option>
            </select></label>
          </div>
          {#if difModo === 'tramos'}
            <div class="dif-fila">
              <label>Movimientos<select bind:value={difJ.movimientos} onchange={tocarDif} aria-label="Movimientos de los jefes">
                <option value="logicos">Los mejores que pueden aprender</option>
                <option value="aleatorios">Aleatorios entre los que pueden aprender</option>
                <option value="originales">Los originales</option>
              </select></label>
              <label class="chk ex"><input type="checkbox" bind:checked={difJ.mt} onchange={tocarDif} /><span>{(ix.p.tutores_gb ?? []).length || !es2 ? 'Incluir MT y tutores' : 'Incluir MT'}<small class="exp">También pueden llevar ataques que solo se aprenden con MT{(ix.p.tutores_gb ?? []).length || !es2 ? ' o con un tutor' : ''}.</small></span></label>
            </div>
            <div class="dif-fila col">
              {#if es2 || ['frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(hack?.base.manifiesto.juego_base)}
              <label class="chk ex"><input type="checkbox" bind:checked={difJ.ia} onchange={tocarDif} /><span>Jefes que piensan mejor<small class="exp">Eligen ataques eficaces según los tipos y no pierden turnos con ataques de estado cuando les quedan pocos PS.</small></span></label>
              <label class="chk ex"><input type="checkbox" bind:checked={difJ.curas} onchange={tocarDif} /><span>Más curas en combate<small class="exp">Usan más pociones, y mejores cuanto más avanzas: de Superpoción a Restaurar Todo.</small></span></label>
              {/if}
            </div>
            <div class="tramos">
              {#each difJ.tramos as tr, k (k)}
                <fieldset class="tramo">
                  <legend>{TRAMOS[k]}</legend>
                  <label>Pokémon<select bind:value={tr.pokemon} onchange={tocarDif} aria-label="Pokémon por jefe: {TRAMOS[k]}">
                    <option value={0}>Los originales</option>
                    {#each [2, 3, 4, 5, 6] as n (n)}<option value={n}>Al menos {n}</option>{/each}
                  </select></label>
                  <label>Objetos<select bind:value={tr.objetos} onchange={tocarDif} aria-label="Objetos: {TRAMOS[k]}">
                    <option value="original">Los originales</option>
                    <option value="ninguno">Ninguno</option>
                    <option value="bayas">Bayas</option>
                    <option value="competitivos">De combate</option>
                  </select></label>
                  <label>Potencia mínima<input type="number" min="0" max="250" step="5" bind:value={tr.potMin} oninput={tocarDif} aria-label="Potencia mínima: {TRAMOS[k]}" /></label>
                  <label>Potencia máxima<input type="number" min="0" max="250" step="5" bind:value={tr.potMax} oninput={tocarDif} aria-label="Potencia máxima: {TRAMOS[k]}" placeholder="Sin límite" /></label>
                </fieldset>
              {/each}
            </div>
            <p class="nota">Pokémon: cuántos lleva como mínimo cada jefe. Potencia: la fuerza de sus ataques de daño; en el juego original, Placaje tiene 35 y Lanzallamas, 95. Ej.: con mínima 60 no llevan ataques flojos como Placaje. 0 en la máxima es sin límite.</p><details class="mas-info"><summary>Más información</summary><p>Si no hay ataques en ese margen, se usan los más cercanos. Pokémon nuevos: de su tipo para líderes y Alto Mando; variados para el rival, los ejecutivos y Rojo; sin legendarios. Objetos competitivos: Restos para el as y, para el resto, potenciadores de tipo, Garra Rápida, Periscopio, Polvo Brillo, Cinta Focus…</p></details>
            <div class="dif-fila">
              <label>Semilla<input type="number" min="0" step="1" bind:value={difSemilla} aria-label="Semilla de la dificultad" /></label>
              <button class="sec" onclick={() => { difSemilla = Math.floor(Math.random() * 1e6); }}>Otra semilla</button>
            </div>
            <p class="nota">La semilla es el número que decide el sorteo (qué Pokémon nuevos y qué ataques). Con la misma semilla y las mismas opciones sale siempre lo mismo.</p>
          {/if}
          <div class="acciones"><button class="prim" disabled={guardandoEnt} onclick={aplicarDif}>{hack.hijo.receta?.dificultad ? 'Actualizar dificultad' : 'Aplicar dificultad'}</button>{#if hack.hijo.receta?.dificultad}<button class="sec" disabled={guardandoEnt} onclick={quitarDif}>Quitar dificultad</button>{/if}</div>
          {#if difPerfil === 'personal' || propioDe(difPerfil)}
            <div class="guardar-perfil">
              <label>Guardar como perfil<input type="text" maxlength="30" bind:value={nombrePerfil} placeholder="Por ejemplo, Nuzlocke duro" /></label>
              <button class="sec-link" disabled={!nombrePerfil.trim()} onclick={guardarPerfil}>{propios.lista.some(x => x.nombre.toLowerCase() === nombrePerfil.trim().toLowerCase()) ? 'Actualizar perfil' : 'Guardar perfil'}</button>
              {#if propioDe(difPerfil)}<button class="sec-link peligro" onclick={borrarPerfil}>Borrar perfil</button>{/if}
              {#if msgPerfil}<p class="error">{msgPerfil}</p>{/if}
            </div>
          {/if}

          {#if difMsg}<p class="ok">{difMsg}</p>{/if}
          {#if herramientas.some(x => x.k === 'jefes')}<button class="sec-link" onclick={() => abrir('jefes')}><Icono n="jefes" tam={18} />Ver la gráfica de dificultad</button>{/if}
        </div>
      {:else if seccion === 'nuzlocke'}
        <Plantillas {ix} {ed} />
        {#if herramientas.some(x => x.k === 'nivel' || x.k === 'mejoras3')}<p class="nota">¿Quieres un tope de nivel hasta cada medalla? Está en <button class="enlace" onclick={() => abrir(es2 ? 'nivel' : 'mejoras3')}>Mejoras del juego</button>.</p>{/if}
        <ObjetosMapa {ix} {ed} {hack} parte="nuzlocke" irAzar={() => abrir('aleatorio')} />
      {:else if seccion === 'evoluciones'}
        <EvolucionesFaciles {ix} {ed} solo />
      {:else if seccion === 'generar'}
        {@const romLista = !!(romGuardada || (romSesion && romSesion.crc === hack.base.manifiesto.lectura?.crc32))}
        {@const conCambios = secciones.filter(x => x.c)}
        {@const fase = paso.startsWith('Abriendo') ? 0 : paso.startsWith('Escribiendo') ? 1 : paso.startsWith('Creando') ? 2 : -1}
        {#if nCambios}
          <section class="lleva">
            <h3>Lo que llevará tu hack</h3>
            <dl>
              {#if herramientas.some(x => x.k === 'dificultad')}<div><dt>Dificultad</dt><dd>{resumen.dificultad}{resumen.jefesTramos ? ' · jefes por tramos' : ''}</dd></div>{/if}
              {#if resumen.mejoras.length}<div><dt>Mejoras del juego</dt><dd>{resumen.mejoras.join(', ')}</dd></div>{/if}
              {#if resumen.topes}<div><dt>Topes de nivel</dt><dd>{resumen.topes}</dd></div>{/if}
              {#each conCambios as x (x.k)}<div><dt>{x.t}</dt><dd>{x.c === 1 ? '1 cambio' : `${x.c} cambios`}</dd></div>{/each}
            </dl>
          </section>
        {/if}
        <ol class="pasos">
          <li class:hecho={nCambios > 0}>
            <span class="num">{#if nCambios > 0}<Icono n="hecho" tam={16} />{:else}1{/if}</span>
            <div class="p-txt">
              <b>Revisa los cambios</b>
              <small>{nCambios === 0 ? 'Todavía no hay cambios: la ROM saldría igual que la original.' : nCambios === 1 ? '1 cambio respecto al juego base.' : `${nCambios} cambios respecto al juego base.`}</small>
              <button class="enlace" onclick={() => abrir('cambios')}>Ver la lista de cambios</button>
              {#if avisos.length}
                <div class="avisos-gen">
                  <b><Icono n="aviso" tam={16} />{avisos.length === 1 ? '1 cosa que revisar' : `${avisos.length} cosas que revisar`} (no impiden generar)</b>
                  <ul>{#each avisos as a}<li>{a.texto}{#if a.seccion} <button class="enlace" onclick={() => abrir(a.seccion)}>Ir</button>{/if}</li>{/each}</ul>
                </div>
              {/if}
            </div>
          </li>
          <li class:hecho={romLista}>
            <span class="num">{#if romLista}<Icono n="hecho" tam={16} />{:else}2{/if}</span>
            <div class="p-txt">
              <b>ROM base</b>
              {#if romLista}
                <small>ROM base lista: {romGuardada ? `${romGuardada.archivo} (guardada en este dispositivo)` : romSesion.file.name}</small>
              {:else}
                <small>Elige la ROM original con la que empezaste este hack ({hack.base.manifiesto.lectura?.archivo ?? 'sin modificar'}). Se comprueba que sea la misma.</small>
                <label class="boton-archivo">Elegir ROM base y generar<input type="file" disabled={!!paso} onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; generar(f); }} /></label>
              {/if}
            </div>
          </li>
          <li class:hecho={!!resultado}>
            <span class="num">{#if resultado}<Icono n="hecho" tam={16} />{:else}3{/if}</span>
            <div class="p-txt">
              <b>Generar y descargar</b>
              <small>Se crea una ROM nueva y un parche .bps; la ROM original no se toca.</small>
              {#if fase >= 0 && !resultado}<div class="forja"><Escena forjando titulo="FORJANDO…" /></div>{/if}
              {#if fase >= 0}
                <ol class="progreso" aria-label="Progreso">
                  {#each ['Abrir la ROM', 'Escribir los cambios', 'Crear el parche'] as t, i}
                    <li class:hecho={i < fase} class:activo={i === fase}><span class="pr-ico">{#if i < fase}<Icono n="hecho" tam={14} />{/if}</span>{t}</li>
                  {/each}
                </ol>
              {/if}
              {#if romLista}<div class="acciones"><button class="gen-grande" class:prim={!resultado} disabled={!!paso} onclick={() => generar()}><Icono n="generar" tam={20} />{resultado ? 'Generar otra vez' : 'Generar ROM y parche'}</button></div>{/if}
            </div>
          </li>
        </ol>
        {#if resultado}
          <div class="resultado">
            <h3>Tu ROM está lista</h3>
            {#if verificacion}
              <div class="verif" role="status">
                {#if verificacion.estado === 'mirando'}<p>Abriendo la ROM nueva para comprobar que los cambios están dentro…</p>
                {:else if verificacion.estado === 'error'}<p class="error">La ROM nueva no se ha podido volver a leer ({verificacion.texto}). No juegues con ella y cuéntamelo.</p>
                {:else if verificacion.mal.length || verificacion.extra.length}
                  <p><b>Comprobado: están {num(verificacion.bien)} de {num(verificacion.total)} cambios.</b> He vuelto a abrir la ROM nueva y hay cosas que no son como las pediste.</p>
                  {#if verificacion.mal.length}<details open><summary>No han quedado como pediste ({num(verificacion.mal.length)})</summary><ul>{#each verificacion.mal.slice(0, 60) as t, k (k)}<li>{t}</li>{/each}</ul></details>{/if}
                  {#if verificacion.extra.length}<details><summary>Han cambiado sin pedirlo ({num(verificacion.extra.length)})</summary><ul>{#each verificacion.extra.slice(0, 60) as t, k (k)}<li>{t}</li>{/each}</ul></details>{/if}
                {:else if verificacion.total}<p><b>Comprobado: {verificacion.total === 1 ? 'el cambio está' : `los ${num(verificacion.total)} cambios están`} en la ROM.</b> La he vuelto a abrir desde cero, la he comparado con tu hack y coincide todo; lo que no tocaste sigue igual. Falta lo que solo se ve jugando.</p>
                {:else}<p><b>La ROM nueva se lee bien.</b> No había cambios de datos que comparar.</p>{/if}
              </div>
            {/if}
            {#if resultado.noAplicados.length}<div class="aviso-bloque"><b>No se ha podido escribir (revísalo antes de jugar):</b><ul>{#each resultado.noAplicados as c}<li>{c}</li>{/each}</ul></div>{/if}
            <div class="acciones">
              <a class="boton prim con-ico" href={resultado.rom} download={resultado.nombreRom}><Icono n="descargar" tam={18} />Descargar ROM (.{resultado.nombreRom.split(".").pop()})</a>
              <a class="boton con-ico" href={resultado.parche} download={resultado.nombreParche}><Icono n="descargar" tam={18} />Descargar parche (.bps, {kb(resultado.tamParche)})</a>
            </div>
            <p class="nota">El parche .bps sirve para compartir el hack sin compartir el juego: se aplica a la misma ROM original con Floating IPS u otro parcheador. Prueba la ROM en un emulador antes de jugar en serio.</p>
            {#if hayFormulario()}<p class="nota">¿Algo no va bien o echas algo en falta? <a href={enlaceFormulario(textoInforme())} target="_blank" rel="noopener">Cuéntamelo</a>.</p>{/if}
            {#if resultado.cambios.length}<details><summary>Qué se ha escrito</summary><ul>{#each resultado.cambios as c}<li>{c}</li>{/each}</ul></details>{/if}
          </div>
        {/if}
      {:else if seccion === 'categorias'}
        <Division {ix} {ed} {hack} {cargarOficial} />
      {:else if seccion === 'sustituir'}
        <Sustituir {ix} {abrirFicha} />
      {:else if seccion === 'nivel'}
        <NivelMax {ix} {ed} {hack} />
      {:else if seccion === 'mejoras3'}
        <MejorasGBA {ix} {ed} {hack} />
      {:else if seccion === 'guia'}
        <Guia {ix} />
      {:else if seccion === 'dex'}
        <Obtenibles {ix} ir={abrir} />
      {:else if seccion === 'plantillas'}
        <Plantillas {ix} {ed} />
      {:else if seccion === 'bloque'}
        <EnBloque {ix} {ed} {hack} />
      {:else if seccion === 'jefes'}
        <Jefes {ix} base={baseEnt} irA={(k, q = '') => { abrir(k); if (k === 'entrenadores') buscaEnt = q; }} />
      {:else if seccion === 'rapido'}
        <HackRapido {ix} {ed} {hack} {importados} irA={irSeccion} />
      {:else if seccion === 'actualizar'}
        <Actualizar {ix} {ed} {hack} {importados} />
      {:else if seccion === 'cambios'}
        <Cambios {hack} {ix} {ed} irA={abrir} />
      {/if}
      {/key}
      </div>{/key}
    {/if}
  {/if}
  {#if paso && hack && seccion !== 'generar'}<p class="msg">{paso}{progreso > 0 && progreso < 1 ? ` ${Math.round(progreso * 100)} %` : ''}</p>{/if}
  {#if error && hack}<p class="error" role="alert" bind:this={errEl}>{error}</p>{/if}
</section>

<style>
  /* Cabecera del hack: nombre, cambios pendientes y Generar siempre a mano */
  .lleva { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 14px 16px 6px; margin-bottom: 14px; }
  .lleva h3 { margin: 0 0 4px; font: 700 17px var(--display); }
  .lleva dl { margin: 0; }
  .lleva dl > div { display: flex; justify-content: space-between; gap: 14px; padding: 10px 0; border-top: 1px solid var(--line); font-size: 14.5px; }
  .lleva dl > div:first-child { border-top: 0; }
  .lleva dt { color: var(--sub); flex: none; }
  .lleva dd { margin: 0; font-weight: 700; text-align: right; }
  .forja { margin: 10px 0 6px; } /* v1.43: el martillo golpea mientras se genera */
  .progreso { list-style: none; margin: 10px 0 4px; padding: 0; display: grid; gap: 10px; }
  .progreso li { display: flex; align-items: center; gap: 10px; font-size: 14.5px; color: var(--sub); }
  .progreso li.hecho, .progreso li.activo { color: var(--ink); }
  .pr-ico { width: 24px; height: 24px; flex: none; border-radius: 99px; border: 2px solid var(--line2); box-sizing: border-box; display: grid; place-items: center; }
  .progreso li.hecho .pr-ico { border: 0; background: var(--good-suave); color: var(--good); }
  .progreso li.activo .pr-ico { border: 3px solid var(--red-suave); border-top-color: var(--red); animation: girar .8s linear infinite; }
  @keyframes girar { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .progreso li.activo .pr-ico { animation: none; } }
  .sec-link { display: inline-flex; align-items: center; gap: 8px; margin-top: 10px; min-height: 44px; padding: 0 14px; border-radius: 12px; border: 1.5px solid var(--line2); background: var(--card); color: var(--ink); font: 600 14.5px var(--texto); cursor: pointer; }
  .sec-link :global(svg) { color: var(--red); }
  .sec-link:disabled { opacity: .5; cursor: default; }
  .sec-link.peligro { color: var(--warn); }
  .guardar-perfil { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 4px 10px; margin: 16px 0 4px; padding-top: 14px; border-top: 1px solid var(--line); }
  .guardar-perfil label { display: grid; gap: 4px; font-size: 13.5px; color: var(--sub); flex: 1 1 220px; }
  .guardar-perfil .error { flex-basis: 100%; margin: 0; }
  .perfiles button.propio { border-style: dashed; }
  /* v0.73: lista + ficha en dos columnas en PC ancho */
  .lado-lado.dos { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr); gap: 18px; align-items: start; }
  .panel-lado { position: sticky; top: 76px; max-height: calc(100dvh - 96px); overflow: auto; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 14px 16px; box-shadow: var(--sombra); }
  .panel-lado h3 { margin: 0 0 6px; font: 700 19px var(--display); }
  .panel-lado h3 small { font: 500 13px var(--texto); color: var(--sub); }
  .lado-lado.dos .ents li.abierto { outline: 2px solid var(--red); outline-offset: -2px; }
  .vacio-lista { list-style: none; text-align: center; padding: 28px 12px; color: var(--sub); background: var(--card); border: 1px dashed var(--line2); border-radius: 16px; }
  /* v0.72: inicio del hack y primeros pasos */
  .inicio { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 18px; display: grid; gap: 14px; box-shadow: var(--sombra); margin-top: 6px; }
  .ini-fila { display: flex; align-items: flex-start; gap: 10px; }
  .ini-fila h2 { margin: 0; flex: 1; min-width: 0; font: 800 clamp(24px, 6vw, 30px)/1.1 var(--display); letter-spacing: -.02em; overflow-wrap: anywhere; }
  .ini-fila .hist { display: flex; gap: 4px; }
  .ini-cab p { margin: 6px 0 0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 14px; color: var(--sub); }
  .sello { display: inline-flex; align-items: center; gap: 4px; padding: 3px 9px; border-radius: 99px; font-size: 12.5px; font-weight: 700; background: var(--card2); color: var(--sub); border: 1px solid var(--line); }
  button.sello { cursor: pointer; min-height: 32px; font-family: var(--texto); }
  .sello-txt { margin-top: 8px !important; }
  .sello.ok { background: var(--good-suave); color: var(--good); border-color: transparent; }
  .cifras { display: grid; grid-template-columns: repeat(auto-fit, minmax(90px, 1fr)); gap: 8px; }
  .cifras button { background: var(--card2); border: 1px solid transparent; border-radius: 14px; padding: 10px 12px; display: grid; gap: 2px; text-align: left; cursor: pointer; color: var(--ink); min-height: 64px; }
  .cifras button:hover { border-color: var(--line); }
  .cifras b { font: 800 24px/1.1 var(--display); }
  .cifras b.txt { font-size: 19px; }
  .cifras small { font-size: 12.5px; color: var(--sub); }
  .gen-inicio { min-height: 52px; border: 0; border-radius: 14px; background: var(--red); color: var(--sobre-acento); font: 700 16px var(--texto); display: flex; align-items: center; justify-content: center; gap: 8px; cursor: pointer; }
  .avisos-ini { margin-top: 12px; width: 100%; display: flex; align-items: center; gap: 12px; text-align: left; background: color-mix(in srgb, var(--ambar) 16%, var(--card)); border: 1px solid color-mix(in srgb, var(--ambar) 45%, transparent); border-radius: 16px; padding: 12px 14px; color: var(--ink); cursor: pointer; }
  .avisos-ini > span:nth-child(2) { flex: 1; min-width: 0; display: grid; gap: 2px; }
  .avisos-ini small { font-size: 13px; color: var(--sub); overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
  .avisos-ini .ir { font-weight: 700; font-size: 14px; }
  .bienv { max-width: 560px; margin: 10px auto 0; display: grid; gap: 14px; }
  .bienv h2 { margin: 6px 0 0; font: 800 clamp(28px, 7vw, 34px)/1.08 var(--display); letter-spacing: -.02em; }
  .bienv .sub { margin: -8px 0 0; }
  .b-ok { margin: 0; display: flex; align-items: center; gap: 12px; background: var(--card); border: 1px solid var(--line); border-radius: 16px; padding: 12px 14px; }
  .b-ok > span:last-child { display: grid; gap: 2px; }
  .b-ok small { color: var(--sub); font-size: 13px; }
  .b-ico { width: 38px; height: 38px; flex: none; border-radius: 12px; display: grid; place-items: center; background: var(--good-suave); color: var(--good); }
  .b-op { display: grid; gap: 8px; justify-items: start; text-align: left; background: var(--card); border: 1px solid var(--line); border-radius: 22px; padding: 20px; color: var(--ink); cursor: pointer; }
  .b-op b { font: 800 22px var(--display); }
  .b-op small { font-size: 14.5px; line-height: 1.45; color: var(--sub); }
  .b-op-ico { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: color-mix(in srgb, var(--red) 14%, transparent); color: var(--red); }
  .b-op.oscura { background: #221a1c; border-color: color-mix(in srgb, var(--red) 45%, #221a1c); color: #f3ece6; box-shadow: 0 20px 40px -22px rgb(20 14 16 / .7); }
  .b-op.oscura small { color: #e2d6cf; }
  .b-op.oscura .b-op-ico { background: var(--red); color: var(--sobre-acento); }
  .hack-cab { display: flex; align-items: center; gap: 10px; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 10px 10px 10px 16px; box-shadow: var(--sombra); }
  .hack-nom { flex: 1; min-width: 0; display: grid; line-height: 1.25; }
  .hack-nom b { font: 700 18px var(--display); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hack-nom small { color: var(--sub); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .cambios-n { border: 1px solid var(--line2); background: var(--card2); color: var(--sub); border-radius: 999px; padding: 6px 12px; min-height: 38px; font: 600 13.5px var(--texto); cursor: pointer; white-space: nowrap; }
  .cambios-n.hay { color: var(--warn); border-color: color-mix(in srgb, var(--ambar) 55%, var(--line2)); background: var(--warn-suave); }
  .gen-btn { display: inline-flex; align-items: center; gap: 8px; border: 0; background: var(--red); color: var(--sobre-acento); border-radius: 12px; padding: 0 16px; min-height: 44px; font: 700 15px var(--texto); cursor: pointer; box-shadow: 0 6px 16px -8px color-mix(in srgb, var(--red) 80%, transparent); }
  .gen-btn:hover { background: var(--red2); }
  .n-movil { display: none; }
  @media (max-width: 480px) { .cambios-n { display: none; } .n-movil { display: inline; } .base-txt { display: none; } }
  .hack-cab { margin-top: 6px; }
  /* Teselas de secciones y herramientas */
  .teselas { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 10px; }
  @media (max-width: 520px) { .teselas { grid-template-columns: 1fr 1fr; } }
  .tesela { position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 10px; text-align: left; border: 1px solid var(--line); background: var(--card); color: var(--ink); border-radius: var(--r); padding: 14px; min-height: 112px; cursor: pointer; box-shadow: var(--sombra); transition: border-color var(--t-rapida), transform var(--t-rapida) var(--curva), background-color var(--t-rapida); }
  .tesela:hover { border-color: color-mix(in srgb, var(--red) 45%, var(--line)); }
  .tesela:active { transform: scale(.97); }
  .t-ico { display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--red-suave); color: var(--red2); flex: none; }
  .t-txt { display: grid; gap: 2px; line-height: 1.25; }
  .t-txt b { font: 700 16px var(--display); }
  .t-txt small { color: var(--sub); font-size: 13px; }
  .t-cambios { position: absolute; top: 12px; right: 12px; min-width: 24px; height: 24px; padding: 0 7px; border-radius: 999px; display: grid; place-items: center; background: var(--warn-suave); color: var(--warn); font: 700 12.5px var(--texto); border: 1px solid color-mix(in srgb, var(--ambar) 50%, transparent); }
  .hack h2.sec-tit { display: flex; align-items: center; gap: 12px; margin: 4px 0 12px; }
  .avisos-gen { margin-top: 8px; padding: 10px 12px; border-radius: 12px; background: var(--warn-suave); border: 1px solid color-mix(in srgb, var(--ambar) 45%, var(--line)); font-size: 14px; }
  .avisos-gen b { display: flex; align-items: center; gap: 6px; color: var(--warn); }
  .avisos-gen ul { margin: 6px 0 0; padding-left: 18px; line-height: 1.45; }
  .hist { display: inline-flex; gap: 4px; }
  .ico-btn { width: 42px; height: 42px; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 12px; background: var(--card2); color: var(--ink); cursor: pointer; }
  .ico-btn:disabled { color: var(--line2); cursor: default; }
  .ico-btn:not(:disabled):hover { border-color: var(--red); color: var(--red2); }
  @media (max-width: 400px) { .ico-btn { width: 38px; } .gen-btn { padding: 0 12px; } }
  .sec-cab { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; justify-content: space-between; }
  .reset-sec { display: inline-flex; align-items: center; gap: 6px; border: 1px solid var(--line2); background: none; color: var(--sub); border-radius: 10px; min-height: 36px; padding: 0 10px; font: 600 13px var(--texto); cursor: pointer; }
  .reset-sec:hover { color: var(--red2); border-color: var(--red); }
  .como { list-style: none; margin: 0 0 16px; padding: 0; display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .como li { display: grid; gap: 4px; justify-items: start; padding: 12px; border-radius: 14px; background: var(--card); border: 1px solid var(--line); position: relative; }
  .como li:not(:last-child)::after { content: ''; position: absolute; right: -7px; top: 50%; width: 6px; height: 6px; border-top: 2px solid var(--line2); border-right: 2px solid var(--line2); transform: translateY(-50%) rotate(45deg); }
  .c-ico { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 11px; background: var(--red-suave); color: var(--red2); margin-bottom: 4px; }
  .como b { font: 700 14.5px var(--display); line-height: 1.2; }
  .como small { color: var(--sub); font-size: 12.5px; line-height: 1.3; }
  @media (max-width: 520px) { .como li { padding: 10px; } .como small { display: none; } }
  @media (max-width: 400px) { .hack-cab { gap: 6px; padding-left: 12px; } .hack-nom b { font-size: 16px; white-space: normal; overflow-wrap: anywhere; } .hack-nom small { white-space: normal; } }
  @media (max-width: 359px) { .hack-cab .gen-btn { padding-left: 10px; padding-right: 10px; } .hack-cab .gen-btn :global(svg) { display: none; } }
  .n-movil { cursor: pointer; text-decoration: underline; text-underline-offset: 2px; }
  .pasos { list-style: none; margin: 0 0 14px; padding: 0; display: grid; gap: 0; }
  .pasos > li { display: flex; gap: 14px; position: relative; padding: 0 0 18px; }
  .pasos > li:not(:last-child)::before { content: ''; position: absolute; left: 15px; top: 34px; bottom: 2px; width: 2px; background: var(--line2); }
  .pasos > li.hecho:not(:last-child)::before { background: var(--red); }
  .num { width: 32px; height: 32px; flex: none; border-radius: 50%; display: grid; place-items: center; font: 700 15px var(--texto); background: var(--card2); border: 2px solid var(--line2); color: var(--sub); }
  .hecho .num { background: var(--red); border-color: var(--red); color: var(--sobre-acento); }
  .p-txt { display: grid; gap: 4px; justify-items: start; padding-top: 4px; min-width: 0; }
  .p-txt b { font: 700 16px var(--display); }
  .p-txt small { color: var(--sub); font-size: 14px; line-height: 1.4; }
  .p-txt .acciones { margin-top: 6px; }
  .gen-grande, .con-ico { display: inline-flex !important; align-items: center; gap: 8px; }

  .espacio { display: grid; gap: 4px; margin: 14px 0 10px; }
  .espacio .medidor { height: 8px; border-radius: 99px; background: var(--card2); border: 1px solid var(--line); overflow: hidden; }
  .espacio .medidor span { display: block; height: 100%; background: linear-gradient(90deg, var(--ambar), var(--red)); }
  .espacio.lleno .medidor span { background: var(--red); }
  .espacio small { font-size: 13px; color: var(--sub); }
  .espacio.lleno small { color: var(--red2); }
  .dif { margin: 4px 0 12px; }
  .dif-fila { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: end; margin: 8px 0; }
  .dif-fila label:not(.chk) { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .dif-fila input[type=number] { width: 110px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .dif .ok { font-size: 14px; color: var(--sub); }
  .dif h4 { font: 700 16px var(--display); margin: 14px 0 0; }
  .dif-fila.col { flex-direction: column; align-items: stretch; gap: 4px; }
  .dif-fila.col .chk { align-items: flex-start; line-height: 1.35; }
  .dif-fila.col .chk input { margin-top: 3px; flex: none; }
  .dif-fila select { padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; max-width: 100%; }
  .perfiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 6px 0; }
  .perfiles button { padding: 10px 4px; border-radius: 12px; border: 1.5px solid var(--line); background: var(--card); font-weight: 700; font-size: 13.5px; cursor: pointer; }
  @media (max-width: 440px) { .perfiles { grid-template-columns: repeat(2, 1fr); } }
  .perfiles button.on { border-color: var(--red); background: var(--hundido); box-shadow: inset 0 0 0 1px var(--red); }
  .tramos { display: grid; gap: 8px; margin: 8px 0; }
  .tramo { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; border: 1px solid var(--line); border-radius: 14px; padding: 8px 12px 12px; background: var(--card); margin: 0; }
  .tramo legend { font-weight: 700; padding: 0 4px; }
  .tramo label { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .tramo select, .tramo input { padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; width: 100%; box-sizing: border-box; }
  .dif .sec { padding: 10px 14px; border-radius: 10px; border: 1px solid var(--line2); background: var(--card); font-weight: 600; cursor: pointer; min-height: 42px; }
  .aviso-act { margin: 6px 0 14px; padding: 10px 12px; border: 1px solid var(--line2); border-radius: 12px; background: var(--card2); }
  .aviso-act p { margin: 0 0 8px; font-size: 14.5px; }
  .hack h2 { margin-top: 22px; }
  .campo { display: grid; gap: 4px; margin-bottom: 10px; font-size: 14px; color: var(--muted, #666); }
  .campo input { width: 100%; }
  .eleccion { font-size: 13.5px; color: var(--sub); margin: 12px 0 6px; }
  .biblio { list-style: none; padding: 0; margin: 0 0 4px; display: grid; gap: 6px; }
  .biblio li { display: flex; align-items: center; gap: 8px; background: var(--card2); border: 1px solid var(--line); border-radius: 12px; padding: 8px 8px 8px 12px; }
  .biblio .nom { display: grid; flex: 1; line-height: 1.25; }
  .biblio small { color: var(--sub); font-size: 12.5px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .prim-mini { background: var(--red) !important; border-color: var(--red) !important; color: var(--sobre-acento) !important; }
  .guardar { font-size: 14px; color: var(--sub); margin-top: 6px; }
  .resultado h3 { margin: 0 0 10px; }
  .verif { margin: 0 0 12px; padding: 10px 12px; background: var(--hundido); border: 1px solid var(--line); }
  .verif p { margin: 0; }
  .verif details { margin-top: 6px; }
  .aviso-bloque { margin-top: 10px; padding: 10px; border-radius: 10px; background: color-mix(in srgb, #e0a100 14%, transparent); }
  .aviso-bloque ul, details ul { margin: 6px 0 0; padding-left: 20px; }
  .lista .sub { margin-left: auto; }
  .otro { margin-top: 24px; }
  .filtros-ent { display: grid; gap: 8px; margin: 10px 0; }
  .chk { display: flex; gap: 8px; align-items: center; font-size: 14px; }
  .ents { list-style: none; padding: 0; margin: 0; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); box-shadow: var(--sombra); overflow: hidden; }
  .ents li { padding: 10px 14px; border-bottom: 1px solid var(--line); }
  .ents li.abierto { background: var(--card2); }
  .cab-ent { display: flex; align-items: center; gap: 10px; }
  .resumen { display: block; margin-top: 2px; }
  .sin-salto { white-space: nowrap; }
  .ents .nom .cambiado { display: inline-block; margin-right: 6px; }
  @media (max-width: 480px) { .cab-ent:has(select) { flex-wrap: wrap; gap: 8px; } .cab-ent:has(select) .nom { flex: 1 1 100%; } }
  .mini { padding: 6px 12px; min-height: 38px; border: 1px solid var(--line2); background: var(--card); border-radius: 10px; font-weight: 600; cursor: pointer; }
  .ents li:last-child { border-bottom: 0; }
  .ents .nom { flex: 1; }
  .ents small { color: var(--muted, #777); }
  .ents .cambiado { color: #b07800; }
  .ents select { padding: 6px; border-radius: 8px; border: 1px solid var(--line); background: var(--card); color: inherit; font: inherit; }
  .exc { margin: 8px 0 12px; }
  .exc > summary { cursor: pointer; font-weight: 600; }
  .exc button { margin-top: 6px; }
  .port { margin: 0 0 14px; }
  .port-tx { margin: 0 0 16px; }
  .port-tx h1 { margin: 0 0 6px; font: 400 clamp(30px, 8vw, 44px)/1.05 var(--display); text-wrap: balance; }
  .port-tx p { margin: 0; font-size: 16px; line-height: 1.5; color: var(--sub); max-width: 62ch; }
  .leyendo { display: flex; align-items: center; justify-content: center; gap: 12px; min-height: 52px; padding: 10px 14px; box-sizing: border-box; background: var(--card2); border: 2px solid var(--red); font: 700 15px var(--texto); }
  .oculto { display: none; }
  .pests { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin: 18px 0 8px; }
  .pests button { display: flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 6px 4px; border: 0; background: var(--card2); color: var(--ink); font: 400 18px var(--display); cursor: pointer; box-shadow: 0 4px 0 var(--sombra-px); }
  .pests button.on { background: var(--red); color: var(--sobre-on); transform: translateY(4px); box-shadow: none; }
  .teselas[hidden] { display: none !important; }
  .sigue { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; margin: 14px 0 10px; padding: 8px 14px; border: 2px solid var(--line2); background: var(--card2); color: var(--ink); font: 400 15px var(--texto); text-align: left; cursor: pointer; }
  .ops { margin: 4px 0 10px !important; }
  .ops .chk { margin: 6px 0; }
</style>
