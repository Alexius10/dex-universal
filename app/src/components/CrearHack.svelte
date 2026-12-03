<script>
  import EditorEquipo from './EditorEquipo.svelte';
  import EditorZona from './EditorZona.svelte';
  import { guardarSprites, sprites } from '../lib/sprites.svelte.js';
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomGen5 } from '../lib/rom/gen5.js';
  import { escribirGen5 } from '../lib/rom/gen5-escritura.js';
  import { crearBPSPaginas, crc32Archivo } from '../lib/rom/nds-escritura.js';
  import { contarCambios, cargarResuelto } from '../lib/datos.js';
  import { listarRoms, guardarRom, leerRomGuardada, borrarRom } from '../lib/biblioteca.js';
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

  // Sprites de un hack creado antes de que la app supiera leerlos (o si el navegador los borró)
  async function leerSprites(file = null) {
    error = '';
    try {
      const crcBase = hack.base.manifiesto.lectura?.crc32;
      let f = file ?? (romSesion?.crc === crcBase ? romSesion.file : null);
      if (!f && romGuardada) f = await leerRomGuardada(romGuardada.crc);
      if (!f) return;
      if (await huella(f) !== crcBase) throw new Error('Esta ROM no es la misma con la que empezaste el hack.');
      paso = 'Leyendo los sprites…';
      const r = await leerRomGen5(lectorDeArchivo(f), mapaBase, await cargarNombres(), cargarOficial, { id: hack.base.manifiesto.id, nombre: '' });
      if (r.sprites) await guardarSprites(hack.base.manifiesto.id, r.sprites);
      else error = 'No se han encontrado sprites que la app sepa leer en esta ROM.';
    } catch (e) { error = e.message; }
    paso = '';
  }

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
        p.manifiesto.lectura = { ...p.manifiesto.lectura, crc32: crc, archivo: file.name, tamano: file.size };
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
  const sinCombate = false;
  const nombreEsp = id => ix.especies.get(id)?.nombre ?? id;
  const ents = $derived(ix.p.entrenadores ?? []);
  const cuenta = $derived(Object.fromEntries(TODOS.map(([k]) => [k, ents.filter(t => t.combate === k).length])));
  const baseEnt = $derived(new Map((hack?.base.entrenadores ?? []).map(t => [t.id, t])));
  const listaEnt = $derived.by(() => {
    const q = buscaEnt.trim().toLowerCase();
    return ents.filter(t => (q ? t.nombre.toLowerCase().includes(q) || String(t.indice) === q : !soloEsp || t.combate !== 'individual' || baseEnt.get(t.id)?.combate !== 'individual' || JSON.stringify(baseEnt.get(t.id)?.equipo) !== JSON.stringify(t.equipo)));
  });
  async function cambiarCombate(lista, combate) {
    guardandoEnt = true;
    try { await ed.guardarVarios('entrenadores', lista.map(t => ({ ...$state.snapshot(t), combate }))); } catch (e) { error = e.message; }
    guardandoEnt = false;
  }
  // ---- Pokémon salvajes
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
    <h2>Editar</h2>
    {#if !sprites.conjunto}
      <p class="nota">Este hack todavía no tiene sprites.
        {#if romGuardada || (romSesion && romSesion.crc === hack.base.manifiesto.lectura?.crc32)}<button class="enlace" disabled={!!paso} onclick={() => leerSprites()}>Leerlos de la ROM</button>
        {:else}<label class="enlace sel">Elige la ROM base para leerlos<input type="file" disabled={!!paso} onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; leerSprites(f); }} /></label>{/if}
      </p>
    {/if}
    <p class="sub">{contarCambios(hack.hijo) === 1 ? '1 cambio guardado' : `${contarCambios(hack.hijo)} cambios guardados`}. Abre un Pokémon o un movimiento y pulsa «Editar»; los entrenadores y los Pokémon salvajes se editan más abajo.</p>
    <div class="acciones">
      <button onclick={() => irVista('pokedex')}>Pokémon</button>
      <button onclick={() => irVista('movimientos')}>Movimientos</button>
    </div>
    <p class="nota">Se escriben en la ROM: los Pokémon salvajes (en Platino, HeartGold/SoulSilver y la 5.ª generación); el equipo y el tipo de combate de los entrenadores; estadísticas, tipos, habilidades, ratio de captura, género, crecimiento, movimientos por nivel, compatibilidad con MT y evoluciones de los Pokémon; tipo, categoría, potencia, precisión, PP y prioridad de los movimientos. Aún no: nombres y descripciones, efectos de movimientos y Pokémon o movimientos nuevos.</p>

    {#if ents.length}
      <h2>Entrenadores</h2>
      <p class="sub">{cuenta.individual} individuales · {cuenta.doble} dobles{#if COMBATES.length > 2}{' · '}{cuenta.triple} triples · {cuenta.rotatorio} rotatorios{/if}</p>
      <div class="acciones">
        <button disabled={guardandoEnt || cuenta.individual === ents.length} onclick={() => cambiarCombate(ents.filter(t => t.combate !== 'individual'), 'individual')}>Hacer todos individuales</button>
      </div>
      <div class="filtros-ent">
        <input type="search" placeholder="Buscar entrenador por nombre o número" bind:value={buscaEnt} aria-label="Buscar entrenador" />
        <label class="chk"><input type="checkbox" bind:checked={soloEsp} /> Solo combates no individuales o con cambios</label>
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
      <p class="nota">Los combates en pareja que el juego prepara con dos entrenadores distintos (o con un compañero tuyo) se deciden en los eventos del juego, no aquí. Si dejas uno de esos entrenadores en individual, el juego podría seguir planteándolo como doble.</p>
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
                <small class="resumen">{z.metodos.map(m => m.nombre.replace(/ \(.*\)$/, '')).filter((x, i, a) => a.indexOf(x) === i).join(', ')}: {resumenZona(z)}</small></span>
              <button class="mini" onclick={() => (editandoZ = editandoZ === z.id ? null : z.id)} aria-expanded={editandoZ === z.id}>{editandoZ === z.id ? 'Cerrar' : 'Editar'}</button>
            </div>
            {#if editandoZ === z.id}<EditorZona {z} {ix} guardar={nz => ed.guardar('zonas', nz)} cerrar={() => (editandoZ = null)} />{/if}
          </li>
        {:else}<li class="sub">Ninguna zona.</li>{/each}
      </ul>
      {#if listaZonas.length > 150}<p class="nota">Se muestran 150 de {listaZonas.length}; usa el buscador.</p>{/if}
      <p class="nota">Las probabilidades (%) de cada ranura las fija el juego; cambia qué Pokémon hay en cada una y su nivel. Las zonas sin nombre son mapas que el juego elige durante la partida.</p>
    {/if}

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
  .resultado { margin-top: 14px; padding: 12px; border: 1px solid color-mix(in srgb, var(--good) 45%, var(--line)); border-radius: var(--r); background: var(--card); }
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
