<script>
  // Si el juego activo viene de una ROM y no tiene sprites (hack creado antes de v0.24, o el navegador los borró),
  // se leen de la ROM: automáticamente si está guardada en este dispositivo; si no, pidiéndola una vez.
  import { sprites, guardarSprites } from '../lib/sprites.svelte.js';
  import { listarRoms, leerRomGuardada, guardarRom } from '../lib/biblioteca.js';
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomGen5 } from '../lib/rom/gen5.js';
  import { crc32Archivo } from '../lib/rom/nds-escritura.js';
  let { base, mapaBase, cargarNombres, cargarOficial } = $props();

  let paso = $state(''), error = $state(''), guardar = $state(true), intentado = $state(null);
  const hex = n => (n >>> 0).toString(16).padStart(8, '0');
  const crcBase = $derived(base?.manifiesto.lectura?.crc32 ?? null);
  const falta = $derived(!!base && !sprites.conjunto && sprites.id === base.manifiesto.id);

  async function leer(file, crcConocido = null) {
    error = '';
    try {
      let crc = crcConocido;
      if (crc == null) { paso = 'Comprobando la ROM…'; crc = await crc32Archivo(file, () => {}); }
      if (crcBase != null && crc !== crcBase) throw new Error('Esta ROM no es la misma con la que se creó el juego activo. Elige la ROM original (sin modificar).');
      paso = 'Leyendo los sprites de la ROM…';
      const r = await leerRomGen5(lectorDeArchivo(file), mapaBase, await cargarNombres(), cargarOficial, { id: base.manifiesto.id, nombre: '' });
      if (!r.sprites) throw new Error('No se han encontrado sprites que la app sepa leer en esta ROM.');
      await guardarSprites(base.manifiesto.id, r.sprites);
      if (crcConocido == null && guardar && crcBase != null) {
        try { await guardarRom(file, { crc: hex(crc), juego: base.manifiesto.nombre.replace(/ \(ROM.*$/, '') }); } catch { /* sin espacio: no pasa nada */ }
      }
    } catch (e) { error = e.message; }
    paso = '';
  }

  // Automático si la ROM está guardada en este dispositivo (una vez por juego)
  $effect(() => {
    if (!falta || crcBase == null || intentado === base.manifiesto.id) return;
    intentado = base.manifiesto.id;
    (async () => {
      const r = (await listarRoms()).find(x => x.crc === hex(crcBase));
      if (!r) return;
      const f = await leerRomGuardada(r.crc);
      if (f) await leer(f, crcBase);
    })();
  });
</script>

{#if falta}
  <div class="aviso-sprites">
    {#if paso}<p>{paso}</p>
    {:else}
      <p><b>Este juego aún no tiene sprites.</b> Se sacan de su ROM; elígela una vez y quedan guardados en este dispositivo.</p>
      <div class="fila">
        <label class="boton-archivo mini">Elegir la ROM<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) leer(f); }} /></label>
        {#if crcBase != null}<label class="chk"><input type="checkbox" bind:checked={guardar} /> Guardar también la ROM aquí</label>{/if}
      </div>
    {/if}
    {#if error}<p class="error">{error}</p>{/if}
  </div>
{/if}

<style>
  .aviso-sprites { background: var(--card); border: 1px solid var(--line); border-left: 4px solid var(--red); border-radius: var(--r); padding: 10px 14px; margin: 0 0 14px; box-shadow: var(--sombra); }
  .aviso-sprites p { margin: 4px 0; font-size: 14.5px; }
  .fila { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: center; margin-top: 6px; }
  .chk { font-size: 14px; color: var(--sub); min-height: 38px; }
</style>
