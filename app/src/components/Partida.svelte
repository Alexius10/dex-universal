<script>
  import { lectorDeArchivo } from '../lib/rom/nds.js';
  import { leerRomBW } from '../lib/rom/bw.js';
  import { leerSavBW } from '../lib/sav/bw.js';
  import { nivelDeExp } from '../lib/sav/pk5.js';
  import CrearPk from './CrearPk.svelte';
  let { ix, mapa, sav = $bindable(null), abrirPk, abrirMochila, editarDinero, crearPokemon, guardarPaqueteRom, oficialBW, actual, descargarSav, descartarCambios } = $props();
  let dineroTxt = $state(''), editandoDinero = $state(false), errDinero = $state(''), creando = $state(false);
  let errRom = $state(''), msgRom = $state(''), cargandoRom = $state(false), nombreRom = $state('');
  let errSav = $state(''), cajaAbierta = $state(-1), archivoRom = $state(null);

  const especieDe = pk => {
    if (pk.forma) {
      const f = ix.p.especies.find(e => e.numero === pk.especie && e.indice_forma === pk.forma);
      if (f) return f;
    }
    return ix.p.especies.find(e => e.numero === pk.especie && !e.forma_de);
  };
  const esGen5 = $derived(ix.reglas.motor === 'gen5');

  async function elegirRom(f) {
    errRom = ''; msgRom = ''; archivoRom = f ?? null;
    if (!f) return;
    nombreRom = f.name.replace(/\.nds$/i, '').replace(/[_]+/g, ' ').trim();
  }
  async function leerRom() {
    if (!archivoRom) return;
    errRom = ''; msgRom = ''; cargandoRom = true;
    try {
      const oficial = await oficialBW();
      const id = 'rom-' + (nombreRom || 'hack').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const r = await leerRomBW(lectorDeArchivo(archivoRom), mapa, oficial, { id, nombre: nombreRom || 'Hack sin nombre' });
      await guardarPaqueteRom(r.paquete);
      msgRom = `Datos leídos de la ROM (${r.info.juego}, ${r.info.codigo}): ${r.paquete.especies.length} Pokémon y formas, ${r.paquete.movimientos.length} movimientos. Paquete "${r.paquete.manifiesto.nombre}" activado.`;
    } catch (e) { errRom = e.message; }
    cargandoRom = false;
  }
  async function elegirSav(f) {
    errSav = ''; sav = null; cajaAbierta = -1;
    if (!f) return;
    try { const buf = new Uint8Array(await f.arrayBuffer()); sav = { ...leerSavBW(buf), archivo: f.name, buf, original: buf, cambios: 0 }; }
    catch (e) { errSav = e.message; }
  }
  const resumen = pk => {
    const e = especieDe(pk);
    return { nombre: pk.mote || e?.nombre || `#${pk.especie}`, especie: e?.nombre ?? `#${pk.especie}`, nivel: pk.nivel ?? (e ? nivelDeExp(e.crecimiento, pk.exp) : '?'), tipos: e?.tipos ?? [] };
  };
</script>

<section class="aviso-modulo">
  <p><b>Editor de partidas</b> · Juego base compatible: <b>Pokémon Negro / Blanco</b> y sus hacks (si no cambian el formato de la partida).</p>
  <p class="sub">Tus archivos se procesan solo en este dispositivo; no se suben a ningún sitio. Los cambios se guardan en un archivo .sav nuevo que descargas; el original no se toca.</p>
</section>

<section>
  <h2>1. ROM del juego <small class="sub">(recomendado)</small></h2>
  <p class="sub">Con la ROM, la app lee los datos de tu hack (estadísticas, tipos, movimientos, evoluciones…). Sin ella se usan los datos oficiales de Negro/Blanco.</p>
  <input type="file" accept=".nds" onchange={e => elegirRom(e.currentTarget.files?.[0])} aria-label="Elegir ROM" />
  {#if archivoRom}
    <div class="nuevo">
      <input bind:value={nombreRom} placeholder="Nombre del hack (por ejemplo: Blaze Black)" aria-label="Nombre del hack" />
      <button onclick={leerRom} disabled={cargandoRom}>{cargandoRom ? 'Leyendo…' : 'Leer datos'}</button>
    </div>
  {/if}
  {#if msgRom}<p class="msg">{msgRom}</p>{/if}
  {#if errRom}<p class="error">{errRom}</p>{/if}
  <p class="sub">Paquete activo: <b>{ix.p.manifiesto.nombre}</b>{#if !esGen5}{' '}<span class="nota-in aviso">(no es de Gen 5: elige Negro/Blanco o lee tu ROM)</span>{/if}</p>
</section>

<section>
  <h2>2. Partida (.sav)</h2>
  <input type="file" accept=".sav,.dsv,.bin" onchange={e => elegirSav(e.currentTarget.files?.[0])} aria-label="Elegir partida" />
  {#if errSav}<p class="error">{errSav}</p>{/if}
</section>

{#if sav}
  <section>
    <h2>{sav.entrenador.nombre} <small class="sub">ID {sav.entrenador.tid}</small></h2>
    <p class="sub">{sav.entrenador.dinero.toLocaleString('es')} ₽ · {sav.entrenador.medallas} medallas · {sav.archivo}</p>
    <div class="acciones">
      <button onclick={abrirMochila}>Mochila</button>
      <button onclick={() => { editandoDinero = !editandoDinero; dineroTxt = String(sav.entrenador.dinero); errDinero = ''; }}>Cambiar dinero</button>
      <button onclick={() => (creando = !creando)}>Crear Pokémon</button>
    </div>
    {#if creando}{#key sav.cambios}<CrearPk {ix} {mapa} {sav} crear={o => { const pk = crearPokemon(o); if (pk) { creando = false; abrirPk(pk, especieDe); } }} cerrar={() => (creando = false)} />{/key}{/if}
    {#if editandoDinero}
      <form class="nuevo" onsubmit={ev => { ev.preventDefault(); errDinero = ''; const n = Number(dineroTxt); if (!Number.isInteger(n) || n < 0 || n > 999999) { errDinero = 'El dinero debe estar entre 0 y 999.999.'; return; } editarDinero(n); editandoDinero = false; }}>
        <input type="number" inputmode="numeric" aria-label="Dinero" bind:value={dineroTxt} />
        <button type="submit">Aplicar</button>
      </form>
      {#if errDinero}<p class="error">{errDinero}</p>{/if}
    {/if}
    {#each sav.avisos as a}<p class="nota aviso">{a}</p>{/each}
    {#if sav.cambios}
      <div class="confirma">
        <p><b>{sav.cambios} {sav.cambios === 1 ? 'cambio aplicado' : 'cambios aplicados'}</b> en esta partida (aún no descargada). Sumas de control: {sav.sumasMal.length ? 'ERROR' : 'correctas'}.</p>
        <div class="acciones"><button class="prim" onclick={descargarSav}>Descargar .sav editado</button><button onclick={descartarCambios}>Descartar cambios</button></div>
        <p class="sub">Haz una copia de tu partida original antes de sustituirla en el emulador.</p>
      </div>
    {/if}
    <h3>Equipo</h3>
    <ul class="lista">
      {#each sav.equipo as pk}
        {@const r = resumen(pk)}
        <li><button onclick={() => abrirPk(pk, especieDe)}>
          <span class="num">Nv. {r.nivel}</span><span class="nom">{r.nombre}{#if r.nombre !== r.especie}{' '}<small class="sub">{r.especie}</small>{/if}{#if pk.variocolor}{' '}★{/if}</span>
        </button></li>
      {/each}
    </ul>
    <h3>Cajas</h3>
    {#each sav.cajas as c, b}
      {#if c.pokemon.length}
        <details open={cajaAbierta === b} ontoggle={e => { if (e.currentTarget.open) cajaAbierta = b; }}>
          <summary>{c.nombre} <small class="sub">({c.pokemon.length})</small></summary>
          <ul class="lista">
            {#each c.pokemon as pk}
              {@const r = resumen(pk)}
              <li><button onclick={() => abrirPk(pk, especieDe)}><span class="num">Nv. {r.nivel}</span><span class="nom">{r.nombre}{#if r.nombre !== r.especie}{' '}<small class="sub">{r.especie}</small>{/if}{#if pk.variocolor}{' '}★{/if}</span></button></li>
            {/each}
          </ul>
        </details>
      {/if}
    {/each}
  </section>
{/if}
