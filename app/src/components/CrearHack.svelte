<script>
  import EditorEquipo from './EditorEquipo.svelte';
  import EditorZona from './EditorZona.svelte';
  import EvolucionesFaciles from './EvolucionesFaciles.svelte';
  import ObjetosMapa from './ObjetosMapa.svelte';
  import Regalos from './Regalos.svelte';
  import Aleatorio from './Aleatorio.svelte';
  import { guardarSprites } from '../lib/sprites.svelte.js';
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomGen5 } from '../lib/rom/gen5.js';
  import { escribirGen5 } from '../lib/rom/gen5-escritura.js';
  import { crearBPSPaginas, crc32Archivo } from '../lib/rom/nds-escritura.js';
  import { contarCambios, cargarResuelto } from '../lib/datos.js';
  import { listarRoms, guardarRom, leerRomGuardada, borrarRom } from '../lib/biblioteca.js';
  import { tamEntrenador2 } from '../lib/rom/entrenadores2.js';
  import { aplicarDificultad, esJefe } from '../lib/dificultad.js';
  // hack: { hijo, base } si el juego activo es una copia editable de una ROM leída; si no, null
  let { ix, ed, hack, hacks, importados, mapaBase, cargarNombres, cargarOficial, guardarPaqueteRom, crearHack, elegir, irVista, romSesion = $bindable(null) } = $props();

  let paso = $state(''), progreso = $state(0), error = $state(''), nombre = $state('');
  let resultado = $state.raw(null);
  const hex = n => n.toString(16).padStart(8, '0');
  const ROM = 'Extraído de la ROM del usuario';

  // ---- Juegos base guardados en este dispositivo
  let roms = $state([]), guardarEnDispositivo = $state(true), avisoBiblio = $state('');
  const refrescarRoms = async () => { roms = await listarRoms(); };
  $effect(() => { refrescarRoms(); });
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
    if (!confirm(`¿Quitar «${r.juego}» (${r.archivo}) de este dispositivo?\n\nTus hacks no se borran; para generar uno de ellos tendrás que volver a elegir la ROM.`)) return;
    await borrarRom(r.crc); await refrescarRoms();
  }

  // Versión del lector de ROMs: un juego leído con una versión anterior se puede volver a leer para tener
  // los datos nuevos (en Cristal: Pokémon salvajes desde v0.29, entrenadores desde v0.30, objetos y tiendas desde v0.33, probabilidad de efectos desde v0.34, regalos desde v0.35, más espacio para entrenadores desde v0.37). Los cambios del hack no se tocan.
  const LECTOR = 7;
  const desactualizado = $derived(!!hack && hack.base.manifiesto.juego_base === 'cristal' && (hack.base.manifiesto.lectura?.lector ?? 1) < LECTOR);
  let intentadoAct = null;
  async function actualizarBase(file, crcConocido = null) {
    error = '';
    try {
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
      const crc = await huella(file);
      const idBase = `rom-${hex(crc)}`;
      let base = importados.find(p => p.manifiesto.id === idBase);
      if (!base) {
        paso = 'Leyendo los datos del juego…';
        const r = await leerRomGen5(lectorDeArchivo(file), mapaBase, await cargarNombres(), cargarOficial, { id: idBase, nombre: '' });
        const p = r.paquete;
        p.manifiesto.nombre = `${r.info.juego} (ROM ${hex(crc).toUpperCase()})`;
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
      const n = (nombre.trim() || `Mi hack de ${base.manifiesto.nombre.replace(/ \(ROM.*$/, '')}`);
      await crearHack(`hack-${Date.now().toString(36)}`, n, idBase);
      nombre = '';
    } catch (e) { error = e.message; }
    paso = '';
  }

  // 2. Generar la ROM modificada y el parche
  // El resultado (enlaces de descarga) se libera al generar otro o al cambiar de hack
  function soltarResultado() {
    if (resultado) { URL.revokeObjectURL(resultado.rom); URL.revokeObjectURL(resultado.parche); }
    resultado = null;
  }
  let hackDelResultado = null;
  $effect(() => { const firma = hack ? JSON.stringify(hack.hijo) : ''; if (resultado && firma !== hackDelResultado) soltarResultado(); });
  async function generar(file) {
    error = ''; soltarResultado();
    try {
      const crcBase = hack.base.manifiesto.lectura?.crc32;
      let f = file ?? (romSesion?.crc === crcBase ? romSesion?.file : null);
      if (!f && romGuardada) { paso = 'Abriendo la ROM guardada…'; f = await leerRomGuardada(romGuardada.crc); if (f) romSesion = { file: f, crc: crcBase }; }
      if (!f) throw new Error('Elige la ROM base.');
      const crc = await huella(f);
      if (crcBase != null && crc !== crcBase) { romSesion = null; throw new Error('Esta ROM no es la misma con la que empezaste el hack. Elige la ROM original (sin modificar).'); }
      paso = 'Escribiendo los cambios…';
      await new Promise(r => setTimeout(r, 30));
      const buffer = await f.arrayBuffer();
      const base = await cargarResuelto(hack.base.manifiesto.id, importados);
      const r = escribirGen5(buffer, base, ix.p);
      paso = 'Creando el parche…';
      await new Promise(r => setTimeout(r, 30));
      const parche = crearBPSPaginas(r.rom, r.paginas, crc);
      const jb = hack.base.manifiesto.juego_base;
      const ext = GBA.includes(jb) ? 'gba' : jb === 'cristal' || jb === 'oro-plata' ? 'gbc' : jb === 'amarillo' || jb === 'rojo-azul' ? 'gb' : 'nds';
      const limpio = hack.hijo.manifiesto.nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'hack';
      resultado = {
        cambios: r.cambios, noAplicados: r.noAplicados,
        rom: URL.createObjectURL(new Blob([r.rom], { type: 'application/octet-stream' })), parche: URL.createObjectURL(new Blob([parche])),
        nombreRom: `${limpio}.${ext}`, nombreParche: `${limpio}.bps`, tamParche: parche.length,
      };
      hackDelResultado = JSON.stringify(hack.hijo);
    } catch (e) { error = e.message; }
    paso = '';
  }
  // ---- Entrenadores: tipo de combate
  const GBA = ['frlg', 'e'];
  const TODOS = [['individual', 'Individual'], ['doble', 'Doble'], ['triple', 'Triple'], ['rotatorio', 'Rotatorio']];
  // En 4.ª generación solo hay combates individuales y dobles
  const COMBATES = $derived(['hgss', 'pt', ...GBA].includes(hack?.base.manifiesto.juego_base) ? TODOS.slice(0, 2) : TODOS);
  const MIN = { individual: 1, doble: 2, triple: 3, rotatorio: 3 };
  let buscaEnt = $state(''), soloEsp = $state(false), guardandoEnt = $state(false), editando = $state(null);
  // En 1.ª y 2.ª generación no hay combates dobles
  const sinCombate = $derived(['cristal', 'oro-plata', 'amarillo', 'rojo-azul'].includes(hack?.base.manifiesto.juego_base));
  // Cristal: los equipos comparten un espacio fijo en la ROM; se muestra cuánto queda
  const espacioEnt = $derived(hack?.base.manifiesto.lectura?.espacio_entrenadores ?? null);
  const espacioBanco = $derived(hack?.base.manifiesto.lectura?.espacio_entrenadores_banco ?? null);
  const usadoEnt = $derived(espacioEnt ? ents.reduce((s, t) => s + tamEntrenador2(t), 0) : 0);
  const nombreEsp = id => ix.especies.get(id)?.nombre ?? id;
  const ents = $derived(ix.p.entrenadores ?? []);
  const cuenta = $derived(Object.fromEntries(TODOS.map(([k]) => [k, ents.filter(t => t.combate === k).length])));
  const baseEnt = $derived(new Map((hack?.base.entrenadores ?? []).map(t => [t.id, t])));
  const listaEnt = $derived.by(() => {
    const q = buscaEnt.trim().toLowerCase();
    return ents.filter(t => (q ? t.nombre.toLowerCase().includes(q) || String(t.indice) === q : !soloEsp || t.combate !== 'individual' || baseEnt.get(t.id)?.combate !== 'individual' || JSON.stringify(baseEnt.get(t.id)?.equipo) !== JSON.stringify(t.equipo)));
  });
  // ---- Dificultad automática (de momento, Cristal): se calcula desde el juego original
  let difPct = $state(20), difEvo = $state(true), difJefes = $state(true), difMsg = $state('');
  // La dificultad se aplica sobre los equipos actuales (así respeta el aleatorio y los cambios a mano). Para que
  // aplicarla otra vez no acumule, se guarda en este dispositivo, por entrenador, de qué equipo partió y qué
  // resultado dio: si un entrenador sigue igual que aquel resultado, se vuelve a partir de su equipo de origen;
  // si se ha retocado a mano después, se deja como está (el retoque manda).
  const hashTexto = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33 + s.charCodeAt(i)) >>> 0; return h; };
  async function aplicarDif() {
    difMsg = ''; error = '';
    const pct = Number(difPct);
    if (!Number.isFinite(pct) || pct < 0 || pct > 300) { error = 'El porcentaje debe estar entre 0 y 300.'; return; }
    const clave = `fragua-dificultad-${hack.hijo.manifiesto.id}`;
    let guardado = {};
    try { guardado = JSON.parse(localStorage.getItem(clave) ?? '{}') ?? {}; } catch { guardado = {}; }
    if (Array.isArray(guardado) || typeof guardado !== 'object' || guardado.res != null) guardado = {}; // formato de v0.36
    const actuales = $state.snapshot(ents);
    // Retocados a mano después de la última dificultad: no se tocan
    const retocado = actuales.map(t => { const g = guardado[t.id]; return !!g && g.h !== hashTexto(JSON.stringify(t)); });
    const origen = actuales.map(t => { const g = guardado[t.id]; return g && g.h === hashTexto(JSON.stringify(t)) ? g.o : t; });
    guardandoEnt = true;
    try {
      const calc = aplicarDificultad(ix.p, origen, { porcentaje: pct, evolucionar: difEvo, jefes: difJefes });
      const r = calc.map((t, i) => (retocado[i] ? actuales[i] : t));
      await ed.guardarVarios('entrenadores', r);
      const nuevo = {};
      r.forEach((t, i) => { nuevo[t.id] = retocado[i] ? guardado[t.id] : { h: hashTexto(JSON.stringify(t)), o: origen[i] }; });
      try { localStorage.setItem(clave, JSON.stringify(nuevo)); } catch { /* lleno o no disponible */ }
      const n = r.filter((t, i) => !retocado[i] && JSON.stringify(t) !== JSON.stringify(baseEntMap.get(t.id))).length;
      const nr = retocado.filter(Boolean).length;
      difMsg = `Aplicado a ${n} entrenadores (${r.filter((t, i) => !retocado[i] && esJefe(t)).length} jefes).${nr ? ` ${nr === 1 ? 'Un entrenador retocado a mano se ha dejado' : `${nr} entrenadores retocados a mano se han dejado`} como estaba${nr === 1 ? '' : 'n'}.` : ''} Revisa los equipos y retoca lo que quieras.`;
    } catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  const baseEntMap = $derived(new Map((hack?.base.entrenadores ?? []).map(t => [t.id, t])));
  async function cambiarCombate(lista, combate) {
    guardandoEnt = true;
    try { await ed.guardarVarios('entrenadores', lista.map(t => ({ ...$state.snapshot(t), combate }))); } catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  // ---- Pokémon salvajes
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
  const kb = n => n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1048576).toFixed(1)} MB`;
</script>

<section class="hack">
  <h1>Crear hack</h1>
  {#if !hack}
    <p class="sub">Carga la ROM de un juego, cambia sus Pokémon, movimientos, entrenadores y Pokémon salvajes, y descarga la ROM modificada junto con un parche para compartir. Todo se hace en tu dispositivo: la ROM no se sube a ningún sitio.</p>
    <div class="archivo">
      <div class="arch-cab"><span class="paso">1</span><div><b>Nuevo hack</b><small>Carga la ROM original, sin modificar</small></div></div>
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
      <label class="boton-archivo">Elegir ROM (.gb, .gbc, .gba o .nds)<input type="file" disabled={!!paso} onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; empezar(f); }} /></label>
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
    <h3 class="compat-tit">Juegos compatibles</h3>
    <ul class="compat">{#each ['Amarillo', 'Cristal', 'Rojo Fuego / Verde Hoja', 'Esmeralda', 'Platino', 'HeartGold / SoulSilver', 'Negro / Blanco', 'Negro 2 / Blanco 2'] as j}<li>{j}</li>{/each}</ul>
    <p class="sub">También sirven los hacks hechos sobre estos juegos.</p>
  {:else}
    <div class="archivo hecho">
      <div class="arch-cab"><span class="paso">✓</span><div><b>{hack.hijo.manifiesto.nombre}</b><small>Basado en {hack.base.manifiesto.nombre}</small></div></div>
    </div>
    {#if desactualizado}
      <div class="aviso-act">
        {#if paso}<p>{paso}</p>
        {:else}
          <p><b>Hay datos nuevos para este juego</b> (Pokémon salvajes, entrenadores, objetos, tiendas, efectos de los ataques, iniciales y regalos). Elige la ROM original para leerlos; tus cambios se conservan.</p>
          <label class="boton-archivo mini">Elegir la ROM<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) actualizarBase(f); }} /></label>
        {/if}
      </div>
    {/if}
    <h2>Editar</h2>
    <p class="sub">{contarCambios(hack.hijo) === 1 ? '1 cambio guardado' : `${contarCambios(hack.hijo)} cambios guardados`}. Abre un Pokémon o un movimiento y pulsa «Editar»; los entrenadores y los Pokémon salvajes se editan más abajo.</p>
    <div class="acciones">
      <button onclick={() => irVista('pokedex')}>Pokémon</button>
      <button onclick={() => irVista('movimientos')}>Movimientos</button>
    </div>
    {#key hack.hijo.manifiesto.id}
      <EvolucionesFaciles {ix} {ed} />
      {#if hack.base.manifiesto.juego_base === 'cristal'}<Aleatorio {ix} {ed} {hack} />{/if}
    {/key}
    <p class="nota">Se escriben en la ROM: los Pokémon salvajes (en Cristal, Platino, HeartGold/SoulSilver y la 5.ª generación); el equipo de los entrenadores (en Cristal y de la 3.ª a la 5.ª generación) y su tipo de combate; los objetos del suelo, las tiendas, los iniciales y los regalos (en Cristal); estadísticas, tipos, habilidades, ratio de captura, género, crecimiento, movimientos por nivel, compatibilidad con MT y evoluciones de los Pokémon; tipo, categoría, potencia, precisión, PP y prioridad de los movimientos, y en Cristal la probabilidad de su efecto secundario. Aún no: nombres y descripciones, el tipo de efecto de los movimientos y Pokémon o movimientos nuevos.</p>

    {#if ents.length}
      <h2>Entrenadores</h2>
      {#if sinCombate}
        <p class="sub">{ents.length} entrenadores</p>
        {#if espacioEnt}
          <div class="espacio" class:lleno={usadoEnt > espacioEnt}>
            <div class="barra"><span style="width: {Math.min(100, (usadoEnt / espacioEnt) * 100)}%"></span></div>
            <small>{usadoEnt > espacioEnt ? `Los equipos ocupan ${usadoEnt - espacioEnt} bytes más de los que caben: quita Pokémon, objetos o movimientos a algunos entrenadores.` : `Espacio para equipos: quedan ${espacioEnt - usadoEnt} bytes. Cada Pokémon ocupa 2, +1 con objeto y +4 con movimientos propios.${espacioBanco && espacioEnt > espacioBanco ? (usadoEnt > espacioBanco ? ' Los equipos no caben en su sitio original: al generar la ROM se trasladan a un banco libre.' : ` Si pasan de ${espacioBanco} bytes, al generar la ROM se trasladan a un banco libre.`) : ''}`}</small>
          </div>
        {/if}
      {:else}
        <p class="sub">{cuenta.individual} individuales · {cuenta.doble} dobles{#if COMBATES.length > 2}{' · '}{cuenta.triple} triples · {cuenta.rotatorio} rotatorios{/if}</p>
        <div class="acciones">
          <button disabled={guardandoEnt || cuenta.individual === ents.length} onclick={() => cambiarCombate(ents.filter(t => t.combate !== 'individual'), 'individual')}>Hacer todos individuales</button>
        </div>
      {/if}
      {#if sinCombate && espacioEnt}
        <details class="dif">
          <summary>Dificultad automática</summary>
          <p class="nota">Sube el nivel de todos los entrenadores y refuerza a los jefes (líderes, Alto Mando, Campeón, rival y entrenadores especiales): un Pokémon más del tipo principal de su equipo, si tienen menos de 6, y los mejores movimientos que aprenden o ya llevaban. Se aplica sobre los equipos actuales (por ejemplo, después del aleatorio); si la vuelves a aplicar sin tocar nada entre medias, no se acumula.</p>
          <div class="dif-fila">
            <label>Subir niveles (%)<input type="number" min="0" max="300" step="5" bind:value={difPct} aria-label="Porcentaje de subida de nivel" /></label>
            <label class="chk"><input type="checkbox" bind:checked={difEvo} /> Evolucionar por nivel</label>
            <label class="chk"><input type="checkbox" bind:checked={difJefes} /> Reforzar a los jefes</label>
          </div>
          <div class="acciones"><button class="prim" disabled={guardandoEnt} onclick={aplicarDif}>Aplicar dificultad</button></div>
          {#if difMsg}<p class="ok">{difMsg}</p>{/if}
        </details>
      {/if}
      <div class="filtros-ent">
        <input type="search" placeholder="Buscar entrenador por nombre o número" bind:value={buscaEnt} aria-label="Buscar entrenador" />
        <label class="chk"><input type="checkbox" bind:checked={soloEsp} /> {sinCombate ? 'Solo con cambios' : 'Solo combates no individuales o con cambios'}</label>
      </div>
      <ul class="ents">
        {#each listaEnt.slice(0, 150) as t (t.id)}
          {@const o = baseEnt.get(t.id)}
          <li class:abierto={editando === t.id}>
            <div class="cab-ent">
              <span class="nom"><b>{t.nombre}</b> <small class="sin-salto">n.º {t.indice}</small>
                {#if o && o.combate !== t.combate}<small class="cambiado">antes {o.combate}</small>{/if}
                {#if o && t.equipo && JSON.stringify(o.equipo) !== JSON.stringify(t.equipo)}<small class="cambiado">equipo cambiado</small>{/if}
                {#if t.equipo}<small class="resumen">{t.equipo.map(m => `${nombreEsp(m.especie)} ${m.nivel}`).join(' · ')}</small>{/if}</span>
              {#if COMBATES.length > 1 && !sinCombate}
                <select value={t.combate} disabled={guardandoEnt} aria-label="Tipo de combate de {t.nombre}" onchange={e => cambiarCombate([t], e.currentTarget.value)}>
                  {#each COMBATES as [k, n]}<option value={k} disabled={t.n_pokemon < MIN[k]}>{n}</option>{/each}
                </select>
              {/if}
              {#if t.equipo}<button class="mini" onclick={() => (editando = editando === t.id ? null : t.id)} aria-expanded={editando === t.id}>{editando === t.id ? 'Cerrar' : 'Equipo'}</button>{/if}
            </div>
            {#if editando === t.id}<EditorEquipo {t} {ix} guardar={ent => ed.guardar('entrenadores', ent)} cerrar={() => (editando = null)} />{/if}
          </li>
        {:else}<li class="sub">Ningún entrenador.</li>{/each}
      </ul>
      {#if listaEnt.length > 150}<p class="nota">Se muestran 150 de {listaEnt.length}; usa el buscador.</p>{/if}
      {#if !sinCombate}<p class="nota">Los combates en pareja que el juego prepara con dos entrenadores distintos (o con un compañero tuyo) se deciden en los eventos del juego, no aquí. Si dejas uno de esos entrenadores en individual, el juego podría seguir planteándolo como doble.</p>{/if}
    {/if}

    {#if zonas.length}
      <h2>Pokémon salvajes</h2>
      <p class="sub">{zonas.length} zonas{#if zonas.filter(zonaCambiada).length}{' · '}{zonas.filter(zonaCambiada).length} con cambios{/if}</p>
      <div class="filtros-ent">
        <input type="search" placeholder="Buscar zona o Pokémon" bind:value={buscaZona} aria-label="Buscar zona o Pokémon salvaje" />
      </div>
      <ul class="ents">
        {#each listaZonas.slice(0, 150) as z (z.id)}
          <li class:abierto={editandoZ === z.id}>
            <div class="cab-ent">
              <span class="nom"><b>{z.nombre}</b>
                {#if zonaCambiada(z)}<small class="cambiado">con cambios</small>{/if}
                <small class="resumen">{z.metodos.map(m => m.nombre.replace(/ \(.*$/, '')).filter((x, i, a) => a.indexOf(x) === i).join(', ')}: {resumenZona(z)}</small></span>
              <button class="mini" onclick={() => (editandoZ = editandoZ === z.id ? null : z.id)} aria-expanded={editandoZ === z.id}>{editandoZ === z.id ? 'Cerrar' : 'Editar'}</button>
            </div>
            {#if editandoZ === z.id}<EditorZona {z} {ix} guardar={guardarZona} cerrar={() => (editandoZ = null)} />{/if}
          </li>
        {:else}<li class="sub">Ninguna zona.</li>{/each}
      </ul>
      {#if listaZonas.length > 150}<p class="nota">Se muestran 150 de {listaZonas.length}; usa el buscador.</p>{/if}
      <p class="nota">Las probabilidades (%) de cada ranura las fija el juego; cambia qué Pokémon hay en cada una y su nivel. Las zonas sin nombre son mapas que el juego elige durante la partida.</p>
    {/if}

    {#key hack.hijo.manifiesto.id}
      {#if (ix.p.regalos ?? []).length}<Regalos {ix} {ed} {hack} />{/if}
      {#if (ix.p.objetos_mapa ?? []).length || (ix.p.tiendas ?? []).length}<ObjetosMapa {ix} {ed} {hack} />{/if}
    {/key}

    <h2>Generar ROM</h2>
    {#if romGuardada || (romSesion && romSesion.crc === hack.base.manifiesto.lectura?.crc32)}
      <p class="sub">ROM base lista: {romGuardada ? `${romGuardada.archivo} (guardada en este dispositivo)` : romSesion.file.name}</p>
      <div class="acciones"><button class="prim" disabled={!!paso} onclick={() => generar()}>Generar ROM y parche</button></div>
    {:else}
      <p class="sub">Elige la ROM original con la que empezaste este hack ({hack.base.manifiesto.lectura?.archivo ?? 'sin modificar'}).</p>
      <label class="boton-archivo">Elegir ROM base y generar<input type="file" disabled={!!paso} onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; generar(f); }} /></label>
    {/if}
    {#if resultado}
      <div class="resultado">
        <h3>Listo: {resultado.cambios.length} {resultado.cambios.length === 1 ? 'elemento cambiado' : 'elementos cambiados'}</h3>
        <div class="acciones">
          <a class="boton" href={resultado.rom} download={resultado.nombreRom}>Descargar ROM (.{resultado.nombreRom.split(".").pop()})</a>
          <a class="boton" href={resultado.parche} download={resultado.nombreParche}>Descargar parche (.bps, {kb(resultado.tamParche)})</a>
        </div>
        <p class="nota">El parche .bps sirve para compartir el hack sin compartir el juego: se aplica a la misma ROM original con Floating IPS u otro parcheador. Prueba la ROM en un emulador antes de jugar en serio.</p>
        {#if resultado.cambios.length}<details><summary>Qué se ha escrito</summary><ul>{#each resultado.cambios as c}<li>{c}</li>{/each}</ul></details>{/if}
        {#if resultado.noAplicados.length}<div class="aviso-bloque"><b>No se ha podido escribir:</b><ul>{#each resultado.noAplicados as c}<li>{c}</li>{/each}</ul></div>{/if}
      </div>
    {/if}
    <p class="sub otro"><button class="enlace" onclick={() => elegir(hack.base.manifiesto.comparar_con ?? 'negro2-blanco2')}>Salir del hack</button> · Puedes volver a él desde aquí o desde Juegos.</p>
  {/if}
  {#if paso}<p class="msg">{paso}{progreso > 0 && progreso < 1 ? ` ${Math.round(progreso * 100)} %` : ''}</p>{/if}
  {#if error}<p class="error">{error}</p>{/if}
</section>

<style>
  .espacio { display: grid; gap: 4px; margin: 4px 0 10px; }
  .espacio .barra { height: 8px; border-radius: 99px; background: var(--card2); border: 1px solid var(--line); overflow: hidden; }
  .espacio .barra span { display: block; height: 100%; background: var(--juego, var(--acento)); }
  .espacio.lleno .barra span { background: var(--error, #c0392b); }
  .espacio small { font-size: 13px; color: var(--sub); }
  .espacio.lleno small { color: var(--error, #c0392b); }
  .dif { margin: 4px 0 12px; border: 1px solid var(--line2); border-radius: 12px; padding: 10px 12px; background: var(--card2); }
  .dif summary { cursor: pointer; font-weight: 600; min-height: 32px; display: flex; align-items: center; }
  .dif-fila { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: end; margin: 8px 0; }
  .dif-fila label:not(.chk) { display: grid; gap: 3px; font-size: 13px; color: var(--sub); }
  .dif-fila input[type=number] { width: 110px; padding: 8px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card); min-height: 42px; }
  .dif .ok { font-size: 14px; color: var(--sub); }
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
  .prim-mini { background: var(--red) !important; border-color: var(--red) !important; color: #fff !important; }
  .sel { position: relative; overflow: hidden; display: inline-block; }
  .sel input { position: absolute; inset: 0; opacity: 0; cursor: pointer; }
  .guardar { font-size: 14px; color: var(--sub); margin-top: 6px; }
  .resultado h3 { margin: 0 0 10px; }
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
  .ents .nom .cambiado { display: inline-block; margin-left: 6px; }
  .mini { padding: 6px 12px; min-height: 38px; border: 1px solid var(--line2); background: var(--card); border-radius: 10px; font-weight: 600; cursor: pointer; }
  .ents li:last-child { border-bottom: 0; }
  .ents .nom { flex: 1; }
  .ents small { color: var(--muted, #777); }
  .ents .cambiado { color: #b07800; }
  .ents select { padding: 6px; border-radius: 8px; border: 1px solid var(--line); background: var(--card); color: inherit; font: inherit; }
</style>
