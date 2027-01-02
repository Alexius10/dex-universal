<script module>
  let organizandoAntes = false, ultimaCaja = 0; // v2.05: al volver de la ficha de un Pokémon se sigue en la misma caja
</script>
<script>
  import { comprobarRom } from '../lib/rom/comprobar.js'; // v1.45
  import { guardarSprites } from '../lib/sprites.svelte.js';
  import Sprite from './Sprite.svelte';
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomGen5 } from '../lib/rom/gen5.js';
  import OrganizarPk from './OrganizarPk.svelte'; // v2.06
  import { FORMATOS } from '../lib/sav/partida.js';
  import { nivelDeExp } from '../lib/sav/pk5.js';
  import { colorTipo } from '../lib/ui.js';
  import CrearPk from './CrearPk.svelte';
  import HuevosCajas from './HuevosCajas.svelte'; // v2.05
  let { ix, mapa, sav = $bindable(null), abrirPk, abrirMochila, editarDinero, crearPokemon, llenarHuevos, vaciarHuevos, usarJuego, abrirSav, especieSav, organizar, deshacerSav, compatible, guardarPaqueteRom, cargarOficial, cargarNombres, mapaBase, descargarSav, descartarCambios } = $props();

  let avisosRom = $state([]), archivoRom = $state(null), nombreRom = $state(''), leyendoRom = $state(false), msgRom = $state(''), errRom = $state('');
  let errSav = $state(''), avisoSav = $state(''), organizando = $state(organizandoAntes && !!sav), caja = $state(sav ? ultimaCaja : 0), creando = $state(false), conHuevos = $state(false), msgHuevos = $state('');
  let editandoDinero = $state(false), dineroTxt = $state(''), errDinero = $state('');

  const esGen5 = $derived(ix.reglas.motor === 'gen5');
  const deRom = $derived(ix.p.manifiesto.autor === 'Extraído de la ROM del usuario');

  const especieDe = pk => especieSav(pk);
  const resumen = pk => {
    const e = especieDe(pk);
    return { e, nombre: pk.mote || e?.nombre || `N.º ${pk.especie}`, nivel: pk.nivel ?? (e ? nivelDeExp(e.crecimiento, pk.exp) : '?') };
  };

  async function elegirRom(f) {
    errRom = ''; msgRom = ''; archivoRom = null;
    if (f) try { f = await comprobarRom(f); } catch (e) { errRom = e.message; return; }
    archivoRom = f ?? null;
    if (f) nombreRom = f.name.replace(/\.(nds|gba|gbc?)$/i, '').replace(/^\d+\s*-\s*/, '').replace(/[_]+/g, ' ').trim();
  }
  async function leerRom() {
    errRom = ''; msgRom = ''; leyendoRom = true;
    try {
      const id = 'rom-' + (nombreRom || 'hack').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const r = await leerRomGen5(lectorDeArchivo(archivoRom), mapaBase, await cargarNombres(), cargarOficial, { id, nombre: nombreRom || 'Mi hack' });
      if (r.sprites) await guardarSprites(r.paquete.manifiesto.id, r.sprites);
      await guardarPaqueteRom(r.paquete);
      const nv = r.info.nuevos;
      msgRom = `${r.info.juego}: ${r.paquete.especies.length} Pokémon y formas, ${r.paquete.movimientos.length} movimientos y ${r.paquete.habilidades.length} habilidades leídos.` + (nv.especies + nv.movimientos + nv.habilidades ? ` Propios del hack: ${nv.especies} Pokémon, ${nv.movimientos} movimientos, ${nv.habilidades} habilidades.` : '');
      avisosRom = r.avisos.filter(a => !a.startsWith('Naturalezas'));
      archivoRom = null;
    } catch (e) { errRom = e.message; }
    leyendoRom = false;
  }
  async function elegirSav(f) {
    errSav = '';
    if (!f) return;
    // v2.10: antes de abrirla se sale de Organizar y de los formularios: la caja que se estaba viendo puede no existir en la otra partida
    const antes = [organizando, caja, creando, conHuevos]; organizando = creando = conHuevos = false; caja = 0;
    try {
      avisoSav = await abrirSav(new Uint8Array(await f.arrayBuffer()), f.name); msgHuevos = '';
      caja = Math.max(0, sav.cajas.findIndex(c => c.pokemon.length));
    } catch (e) { errSav = e.message; [organizando, caja, creando, conHuevos] = antes; }
  }
  function aplicarDinero(ev) {
    ev.preventDefault(); errDinero = '';
    const n = Number(dineroTxt);
    if (!Number.isInteger(n) || n < 0 || n > sav.dineroMax) return (errDinero = `Entre 0 y ${sav.dineroMax.toLocaleString('es')}.`);
    editarDinero(n); editandoDinero = false;
  }
  async function huevos(o) { const v = await llenarHuevos(o); conHuevos = false; caja = v[0]; msgHuevos = `${v.length * 30} Huevos en ${v.length === 1 ? 'una caja' : `${v.length} cajas`}. Descarga la partida para usarla en el juego.`; }
  $effect(() => { ultimaCaja = caja; organizandoAntes = organizando; });
  const cajaSel = $derived(sav?.cajas[caja]);
  const pokemonDeCaja = $derived(cajaSel ? [...cajaSel.pokemon].sort((a, b) => a.lugar.i - b.lugar.i) : []);
</script>

{#snippet tarjeta(pk)}
  {@const r = pk.huevo ? { e: null, nombre: 'Huevo', nivel: 1 } : resumen(pk)}
  <button class="pkcard" onclick={() => abrirPk(pk, especieDe)} style:--c1={colorTipo(r.e?.tipos[0])} style:--c2={colorTipo(r.e?.tipos[1] ?? r.e?.tipos[0])}>
    <span class="pkfranja"></span>
    {#if r.e && !pk.huevo}<span class="pkspr"><Sprite id={r.e.id} numero={r.e.numero} variocolor={pk.variocolor} tam={56} /></span>{/if}
    <span class="pknom">{r.nombre}{#if pk.variocolor && !pk.huevo}<span class="estrella" title="Variocolor">★</span>{/if}</span>
    <span class="pkesp">{pk.huevo ? 'Sin eclosionar' : r.e?.nombre ?? '¿?'}</span>
    {#if !pk.huevo}<span class="pknv">Nv. {r.nivel}</span>{/if}
  </button>
{/snippet}

<!-- Archivos -->
<section class="archivos">
  <div class="archivo" class:hecho={deRom}>
    <div class="arch-cab"><span class="paso">{deRom ? '✓' : '1'}</span><div><b>Datos del juego</b><small>{deRom ? ix.p.manifiesto.nombre : 'La ROM con la que juegas, original o hack'}</small></div>
      {#if deRom}<label class="boton-archivo mini">Cambiar<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) elegirRom(f); }} /></label>{/if}</div>
    {#if !deRom}<label class="boton-archivo">Cargar ROM ({sav?.gen === 3 ? '.gba' : sav ? '.nds' : '.gba o .nds'})<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; if (f) elegirRom(f); }} /></label>{/if}
    {#if archivoRom}
      <div class="nuevo">
        <input bind:value={nombreRom} placeholder="Nombre del hack" aria-label="Nombre del hack" />
        <button onclick={leerRom} disabled={leyendoRom}>{leyendoRom ? 'Leyendo…' : 'Leer datos'}</button>
      </div>
    {/if}
    {#if msgRom}<p class="msg">{msgRom}</p>{/if}
    {#each avisosRom as a}<p class="nota aviso">{a}</p>{/each}
    {#if errRom}<p class="error">{errRom}</p>{/if}
    {#if !deRom && !archivoRom}<p class="sub">Opcional, pero recomendado si juegas un hack: la app usa sus estadísticas, movimientos y evoluciones.</p>{/if}
  </div>
  <div class="archivo" class:hecho={!!sav}>
    <div class="arch-cab"><span class="paso">{sav ? '✓' : '2'}</span><div><b>Partida</b><small>{sav ? sav.archivo : 'Archivo .sav de Rubí, Zafiro, Esmeralda o un juego de DS'}</small></div>
      {#if sav}<label class="boton-archivo mini">Cambiar<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; elegirSav(f); }} /></label>{/if}</div>
    {#if !sav}<label class="boton-archivo">Cargar partida (.sav)<input type="file" onchange={e => { const f = e.currentTarget.files?.[0]; e.currentTarget.value = ''; elegirSav(f); }} /></label>{/if}
    {#if avisoSav}<p class="nota aviso">{avisoSav}</p>{/if}
    {#if errSav}<p class="error">{errSav}</p>{/if}
  </div>
</section>
<p class="privacidad">Tus archivos se procesan solo en este dispositivo. Al guardar se descarga un archivo nuevo; el original no se toca.</p>

{#if sav && !compatible}
  <section class="vacio-partida"><h2>Partida de otro juego</h2><p class="sub">La partida abierta es de {FORMATOS[sav.juego].nombre} y los datos elegidos son de otro juego. Tus cambios siguen ahí.</p>
    <button class="prim" onclick={() => usarJuego(FORMATOS[sav.juego].oficial)}>Volver a {FORMATOS[sav.juego].nombre}</button></section>
{:else if sav}
  <!-- Entrenador -->
  <section class="entrenador tarjeta-ent">
    <div>
      <h1>{sav.entrenador.nombre}</h1>
      <p class="sub">{FORMATOS[sav.juego].nombre} · ID {sav.entrenador.tid} · {sav.entrenador.medallas} {sav.entrenador.medallas === 1 ? 'medalla' : 'medallas'}</p>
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
    <button onclick={() => { creando = !creando; conHuevos = false; organizando = false; }}>{creando ? 'Cancelar' : 'Crear Pokémon'}</button>
    <button onclick={() => { conHuevos = !conHuevos; creando = false; organizando = false; msgHuevos = ''; }}>{conHuevos ? 'Cancelar' : 'Llenar cajas de huevos'}</button>
    <button aria-pressed={organizando} onclick={() => { organizando = !organizando; creando = false; conHuevos = false; }}>{organizando ? 'Ver en lista' : 'Organizar'}</button>
  </div>
  {#if creando}{#key sav.cambios}<CrearPk {ix} {mapa} {sav} crear={o => { const pk = crearPokemon(o); if (pk) { creando = false; abrirPk(pk, especieDe); } }} cerrar={() => (creando = false)} />{/key}{/if}
  {#if conHuevos}<HuevosCajas {ix} {sav} llenar={huevos} cerrar={() => (conHuevos = false)} />{/if}
  {#if msgHuevos && sav.cambios}<p class="msg" role="status">{msgHuevos}</p>{/if}

  {#if organizando}<OrganizarPk {sav} bind:caja {resumen} hacer={organizar} abrir={pk => abrirPk(pk, especieDe)} />{:else}
  <h2>Equipo</h2>
  <div class="rejilla equipo">{#each sav.equipo as pk}{@render tarjeta(pk)}{/each}</div>

  <div class="cab-cajas">
    <h2>Cajas</h2>
    <select bind:value={caja} aria-label="Caja">
      {#each sav.cajas as c, b}<option value={b}>{c.nombre} ({c.pokemon.length})</option>{/each}
    </select>
  </div>
  {#if pokemonDeCaja.length}
    {#if pokemonDeCaja.every(x => x.huevo)}<button class="peq" onclick={() => { vaciarHuevos(caja); msgHuevos = ''; }}>Vaciar esta caja de Huevos</button>{/if}
    <div class="rejilla">{#each pokemonDeCaja as pk}{@render tarjeta(pk)}{/each}</div>
  {:else}<p class="sub">Esta caja está vacía.</p>{/if}
  {/if}

  {#if sav.cambios}
    <div class="barra-cambios" role="status">
      <span><b>{sav.cambios}</b> {sav.cambios === 1 ? 'cambio' : 'cambios'}{sav.sumasMal.length ? ' · error en sumas' : ''}</span>
      <button onclick={deshacerSav}>Deshacer</button>
      <button onclick={() => { descartarCambios(); msgHuevos = ''; }}>Descartar todo</button>
      <button class="prim" onclick={descargarSav}>Descargar .sav</button>
    </div>
  {/if}
{:else}
  <section class="vacio-partida">
    <h2>Qué puedes hacer</h2>
    <ul>
      <li>Ver tu equipo y tus cajas con los datos reales de tu hack.</li>
      <li>Editar nivel, naturaleza, habilidad, objeto, movimientos, IV, EV, mote, especie, variocolor, Poké Ball, amistad y entrenador original.</li>
      <li>Mover, duplicar y soltar Pokémon entre equipo y cajas, y guardarlos en un archivo para meterlos en otra partida.</li>
      <li>Crear Pokémon, editar la mochila y el dinero.</li>
      <li>Llenar de Huevos al azar las cajas vacías.</li>
    </ul>
    <p class="sub">Juegos: Rubí, Zafiro, Esmeralda, Diamante, Perla, Platino, HeartGold, SoulSilver, Negro, Blanco, Negro 2 y Blanco 2, y sus hacks si no cambian el formato de la partida. Los demás irán llegando.</p>
  </section>
{/if}
