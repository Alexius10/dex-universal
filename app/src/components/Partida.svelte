<script>
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomBW } from '../lib/rom/bw.js';
  import { leerSavBW } from '../lib/sav/bw.js';
  import { nivelDeExp } from '../lib/sav/pk5.js';
  import { colorTipo } from '../lib/ui.js';
  import CrearPk from './CrearPk.svelte';
  let { ix, mapa, sav = $bindable(null), abrirPk, abrirMochila, editarDinero, crearPokemon, guardarPaqueteRom, oficialBW, descargarSav, descartarCambios } = $props();

  let archivoRom = $state(null), nombreRom = $state(''), leyendoRom = $state(false), msgRom = $state(''), errRom = $state('');
  let errSav = $state(''), caja = $state(0), creando = $state(false);
  let editandoDinero = $state(false), dineroTxt = $state(''), errDinero = $state('');

  const esGen5 = $derived(ix.reglas.motor === 'gen5');
  const deRom = $derived(ix.p.manifiesto.autor === 'Extraído de la ROM del usuario');

  const especieDe = pk => {
    if (pk.forma) {
      const f = ix.p.especies.find(e => e.numero === pk.especie && e.indice_forma === pk.forma);
      if (f) return f;
    }
    return ix.p.especies.find(e => e.numero === pk.especie && !e.forma_de);
  };
  const resumen = pk => {
    const e = especieDe(pk);
    return { e, nombre: pk.mote || e?.nombre || `N.º ${pk.especie}`, nivel: pk.nivel ?? (e ? nivelDeExp(e.crecimiento, pk.exp) : '?') };
  };

  function elegirRom(f) {
    errRom = ''; msgRom = ''; archivoRom = f ?? null;
    if (f) nombreRom = f.name.replace(/\.nds$/i, '').replace(/^\d+\s*-\s*/, '').replace(/[_]+/g, ' ').trim();
  }
  async function leerRom() {
    errRom = ''; msgRom = ''; leyendoRom = true;
    try {
      const oficial = await oficialBW();
      const id = 'rom-' + (nombreRom || 'hack').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const r = await leerRomBW(lectorDeArchivo(archivoRom), mapa, oficial, { id, nombre: nombreRom || 'Mi hack' });
      await guardarPaqueteRom(r.paquete);
      msgRom = `${r.paquete.especies.length} Pokémon y ${r.paquete.movimientos.length} movimientos leídos.`;
      archivoRom = null;
    } catch (e) { errRom = e.message; }
    leyendoRom = false;
  }
  async function elegirSav(f) {
    errSav = '';
    if (!f) return;
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      sav = { ...leerSavBW(buf), archivo: f.name, buf, original: buf, cambios: 0 };
      caja = Math.max(0, sav.cajas.findIndex(c => c.pokemon.length));
    } catch (e) { errSav = e.message; }
  }
  function aplicarDinero(ev) {
    ev.preventDefault(); errDinero = '';
    const n = Number(dineroTxt);
    if (!Number.isInteger(n) || n < 0 || n > 999999) return (errDinero = 'Entre 0 y 999.999.');
    editarDinero(n); editandoDinero = false;
  }
  const cajaSel = $derived(sav?.cajas[caja]);
  const pokemonDeCaja = $derived(cajaSel ? [...cajaSel.pokemon].sort((a, b) => a.lugar.i - b.lugar.i) : []);
</script>

{#snippet tarjeta(pk)}
  {@const r = resumen(pk)}
  <button class="pkcard" onclick={() => abrirPk(pk, especieDe)} style:--c1={colorTipo(r.e?.tipos[0])} style:--c2={colorTipo(r.e?.tipos[1] ?? r.e?.tipos[0])}>
    <span class="pkfranja"></span>
    <span class="pknom">{r.nombre}{#if pk.variocolor}<span class="estrella" title="Variocolor">★</span>{/if}</span>
    <span class="pkesp">{r.e?.nombre ?? '¿?'}{pk.huevo ? ' · huevo' : ''}</span>
    <span class="pknv">Nv. {r.nivel}</span>
  </button>
{/snippet}

<!-- Archivos -->
<section class="archivos">
  <div class="archivo" class:hecho={deRom}>
    <div class="arch-cab"><span class="paso">{deRom ? '✓' : '1'}</span><div><b>Datos del juego</b><small>{deRom ? ix.p.manifiesto.nombre : esGen5 ? 'Negro / Blanco oficial' : 'Elige Negro/Blanco o carga tu ROM'}</small></div>
      {#if deRom}<label class="boton-archivo mini">Cambiar<input type="file" accept=".nds" onchange={e => elegirRom(e.currentTarget.files?.[0])} /></label>{/if}</div>
    {#if !deRom}<label class="boton-archivo">Cargar ROM (.nds)<input type="file" accept=".nds" onchange={e => elegirRom(e.currentTarget.files?.[0])} /></label>{/if}
    {#if archivoRom}
      <div class="nuevo">
        <input bind:value={nombreRom} placeholder="Nombre del hack" aria-label="Nombre del hack" />
        <button onclick={leerRom} disabled={leyendoRom}>{leyendoRom ? 'Leyendo…' : 'Leer datos'}</button>
      </div>
    {/if}
    {#if msgRom}<p class="msg">{msgRom}</p>{/if}
    {#if errRom}<p class="error">{errRom}</p>{/if}
    {#if !deRom && !archivoRom}<p class="sub">Opcional, pero recomendado si juegas un hack: la app usa sus estadísticas, movimientos y evoluciones.</p>{/if}
  </div>
  <div class="archivo" class:hecho={!!sav}>
    <div class="arch-cab"><span class="paso">{sav ? '✓' : '2'}</span><div><b>Partida</b><small>{sav ? sav.archivo : 'Archivo .sav de Negro / Blanco'}</small></div>
      {#if sav}<label class="boton-archivo mini">Cambiar<input type="file" accept=".sav,.dsv,.bin" onchange={e => elegirSav(e.currentTarget.files?.[0])} /></label>{/if}</div>
    {#if !sav}<label class="boton-archivo">Cargar partida (.sav)<input type="file" accept=".sav,.dsv,.bin" onchange={e => elegirSav(e.currentTarget.files?.[0])} /></label>{/if}
    {#if errSav}<p class="error">{errSav}</p>{/if}
  </div>
</section>
{#if !esGen5}<p class="nota aviso">El juego activo no es de 5.ª generación. Para editar partidas de Negro/Blanco, carga tu ROM o elige Negro y Blanco en Juegos.</p>{/if}
<p class="privacidad">Tus archivos se procesan solo en este dispositivo. Al guardar se descarga un archivo nuevo; el original no se toca.</p>

{#if sav}
  <!-- Entrenador -->
  <section class="entrenador">
    <div>
      <h1>{sav.entrenador.nombre}</h1>
      <p class="sub">ID {sav.entrenador.tid} · {sav.entrenador.medallas} medallas</p>
    </div>
    <button class="dinero" onclick={() => { editandoDinero = !editandoDinero; dineroTxt = String(sav.entrenador.dinero); errDinero = ''; }} title="Cambiar dinero">
      {sav.entrenador.dinero.toLocaleString('es')} ₽ <span class="lapiz">✎</span>
    </button>
  </section>
  {#if editandoDinero}
    <form class="nuevo" onsubmit={aplicarDinero}>
      <input type="number" inputmode="numeric" aria-label="Dinero" bind:value={dineroTxt} />
      <button type="submit">Aplicar</button>
    </form>
    {#if errDinero}<p class="error">{errDinero}</p>{/if}
  {/if}
  {#each sav.avisos as a}<p class="nota aviso">{a}</p>{/each}

  <div class="acciones">
    <button onclick={abrirMochila}>Mochila</button>
    <button onclick={() => (creando = !creando)}>{creando ? 'Cancelar' : 'Crear Pokémon'}</button>
  </div>
  {#if creando}{#key sav.cambios}<CrearPk {ix} {mapa} {sav} crear={o => { const pk = crearPokemon(o); if (pk) { creando = false; abrirPk(pk, especieDe); } }} cerrar={() => (creando = false)} />{/key}{/if}

  <h2>Equipo</h2>
  <div class="rejilla equipo">{#each sav.equipo as pk}{@render tarjeta(pk)}{/each}</div>

  <div class="cab-cajas">
    <h2>Cajas</h2>
    <select bind:value={caja} aria-label="Caja">
      {#each sav.cajas as c, b}<option value={b}>{c.nombre} ({c.pokemon.length})</option>{/each}
    </select>
  </div>
  {#if pokemonDeCaja.length}
    <div class="rejilla">{#each pokemonDeCaja as pk}{@render tarjeta(pk)}{/each}</div>
  {:else}<p class="sub">Esta caja está vacía.</p>{/if}

  {#if sav.cambios}
    <div class="barra-cambios" role="status">
      <span><b>{sav.cambios}</b> {sav.cambios === 1 ? 'cambio' : 'cambios'}{sav.sumasMal.length ? ' · error en sumas' : ''}</span>
      <button onclick={descartarCambios}>Descartar</button>
      <button class="prim" onclick={descargarSav}>Descargar .sav</button>
    </div>
  {/if}
{:else}
  <section class="vacio-partida">
    <h2>Qué puedes hacer</h2>
    <ul>
      <li>Ver tu equipo y tus cajas con los datos reales de tu hack.</li>
      <li>Editar nivel, naturaleza, habilidad, objeto, movimientos, IV, EV, mote, especie y variocolor.</li>
      <li>Crear Pokémon, editar la mochila y el dinero.</li>
    </ul>
    <p class="sub">Compatible con Pokémon Negro / Blanco y sus hacks (si no cambian el formato de la partida).</p>
  </section>
{/if}
