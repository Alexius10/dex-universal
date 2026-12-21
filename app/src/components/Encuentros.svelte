<script>
  import { especiesJuego } from '../lib/ui.js';
  import ElegirPokemon from './ElegirPokemon.svelte';
  import Paso from './Paso.svelte';
  // v0.90 (Cristal): combates fijos, errantes, premios del Casino e intercambios con personajes. El Concurso de Bichos
  // solo se lee (sus Pokémon salen en la Pokédex del hack).
  let { ix, ed, hack } = $props();

  const todos = $derived((ix.p.encuentros ?? []).filter(x => x.tipo !== 'concurso'));
  const base = $derived(new Map((hack.base.encuentros ?? []).map(x => [x.id, x])));
  const nomEsp = $derived(new Map(ix.p.especies.map(e => [e.id, e.nombre])));
  const lista = $derived(especiesJuego(ix).filter(e => !e.forma_de));
  const idEsp = $derived(new Map(lista.map(e => [e.nombre.toLowerCase(), e.id])));
  const GRUPOS = [['fijo', 'Combates fijos'], ['evento', 'Eventos'], ['errante', 'Errantes'], ['casino', 'Premios del Casino'], ['intercambio', 'Intercambios con personajes']];
  const titulo = x => (x.lugar ? x.lugar[0].toUpperCase() + x.lugar.slice(1) : x.id);
  let error = $state(''), msg = $state('');

  let campos = $state({});
  const visto = {};
  $effect(() => { for (const x of todos) { const k = JSON.stringify(x); if (visto[x.id] !== k) { visto[x.id] = k; campos[x.id] = { esp: nomEsp.get(x.especie) ?? x.especie, nivel: x.nivel ?? 0, pide: x.pide ? nomEsp.get(x.pide) ?? x.pide : '' }; } } });

  async function guardar(x, f) {
    error = ''; msg = '';
    const esp = idEsp.get(f.esp.trim().toLowerCase());
    if (!esp) { error = `${titulo(x)}: «${f.esp}» no existe en este juego.`; return; }
    if (esp === 'unown' && ix.p.manifiesto?.juego_base === 'cristal') { error = `${titulo(x)}: Unown no puede ir aquí en Cristal; el juego se cuelga al enseñarlo.`; return; }
    const nuevo = { ...$state.snapshot(x), especie: esp };
    if (x.tipo === 'intercambio') {
      const pide = idEsp.get(f.pide.trim().toLowerCase());
      if (!pide) { error = `${titulo(x)}: «${f.pide}» no existe en este juego.`; return; }
      if (pide === esp) { error = `${titulo(x)}: el Pokémon que piden y el que dan no pueden ser el mismo.`; return; }
      nuevo.pide = pide;
    } else {
      const nivel = Number(f.nivel);
      if (!Number.isInteger(nivel) || nivel < 2 || nivel > 100) { error = `${titulo(x)}: el nivel debe estar entre 2 y 100.`; return; }
      nuevo.nivel = nivel;
    }
    try {
      // Raikou y Entei comparten nivel en el juego
      if (x.tipo === 'errante' && nuevo.nivel !== x.nivel) {
        const otros = todos.filter(y => y.tipo === 'errante' && y.id !== x.id).map(y => ({ ...$state.snapshot(y), nivel: nuevo.nivel }));
        await ed.guardarVarios('encuentros', [nuevo, ...otros]);
      } else await ed.guardar('encuentros', nuevo);
      msg = `${titulo(x)}: guardado.`;
    } catch (e) { error = e.message; }
  }
</script>

{#if hack.base.manifiesto.juego_base === 'frlg'}<p class="nota">Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás un Snorlax dormido aunque luches contra otro). Lugia, Ho-Oh y Deoxys están en islas a las que solo se llega con los tickets de evento. Casino: el menú muestra el nombre nuevo; el precio en fichas no cambia. Intercambios: el Pokémon que te dan lleva su nombre como mote (el mote original era del Pokémon de antes).</p>{:else if hack.base.manifiesto.juego_base === 'e'}<p class="nota">Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás una Poké Ball o un Kecleon aunque luches contra otro). Latios y Latias son dos opciones del mismo combate de la Isla del Sur: sale el que no vaga por Hoenn (el que no elegiste en la televisión). Isla del Sur, Isla Suprema, Isla Origen y Roca Ombligo solo se alcanzan con los tickets de evento. El Casino de Malvalona no da Pokémon (solo objetos), así que no sale aquí. Intercambios: el Pokémon que te dan lleva su nombre como mote.</p>{:else if hack.base.manifiesto.juego_base === 'rs'}<p class="nota">Se cambia el Pokémon y su nivel; el dibujo del mapa sigue siendo el original (verás una Poké Ball o un Kecleon aunque luches contra otro). La Isla del Sur solo se alcanza con el Ticket Eón, que no se consigue jugando. El Casino de Malvalona no da Pokémon (solo objetos), así que no sale aquí. Intercambios: el Pokémon que te dan lleva su nombre como mote.</p>{/if}
{#each GRUPOS as [tipo, nombre] (tipo)}
  {@const grupo = todos.filter(x => x.tipo === tipo)}
  {#if grupo.length}
    <h3>{nombre}</h3>
    {#if tipo === 'errante'}<p class="nota">En el juego comparten nivel: al cambiar uno, cambia el del otro.</p>{/if}
    <ul class="reg">
      {#each grupo as x (x.id)}
        {@const b = base.get(x.id)}
        {@const f = campos[x.id]}
        {#if f}
          <li>
            <b>{titulo(x)}</b>{#if b && (b.especie !== x.especie || b.nivel !== x.nivel || b.pide !== x.pide)} <small class="cambiado">antes {x.tipo === 'intercambio' ? `${nomEsp.get(b.pide)} por ${nomEsp.get(b.especie)}` : `${nomEsp.get(b.especie)} nv. ${b.nivel}`}</small>{/if}
            <form class="fila" onsubmit={e => { e.preventDefault(); guardar(x, f); }}>
              {#if x.tipo === 'intercambio'}
                <div class="esp"><span class="et">Piden</span><ElegirPokemon {ix} bind:texto={f.pide} etiqueta="Pokémon que piden en {titulo(x)}" {lista} /></div>
                <div class="esp"><span class="et">Dan</span><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon que dan en {titulo(x)}" {lista} /></div>
              {:else}
                <div class="esp"><ElegirPokemon {ix} bind:texto={f.esp} etiqueta="Pokémon de {titulo(x)}" {lista} /></div>
                <span class="nv"><span class="et">Nivel</span><Paso bind:valor={f.nivel} min={2} etiqueta="Nivel de {titulo(x)}" /></span>
              {/if}
              <button class="guardar">Guardar</button>
            </form>
          </li>
        {/if}
      {/each}
    </ul>
  {/if}
{/each}
{#if error}<p class="error">{error}</p>{/if}
{#if msg}<p class="ok">{msg}</p>{/if}
<p class="nota">Cambia el Pokémon con el que combates o el que recibes; el dibujo del mapa y los textos del juego no cambian (Sudowoodo sigue pareciendo un árbol, por ejemplo). En los intercambios el Pokémon recibido conserva su mote y, si piden un sexo que el nuevo no puede tener, se acepta cualquiera.</p>

<style>
  h3 { margin: 16px 0 4px; font-size: 16px; }
  .reg { list-style: none; padding: 0; margin: 4px 0; display: grid; gap: 8px; }
  .reg li { padding: 8px 0; border-bottom: 1px solid var(--line); display: grid; gap: 6px; }
  .fila { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .nv { display: inline-flex; align-items: center; gap: 8px; }
  .et { font-size: 13px; color: var(--sub); }
  .esp { flex: 1 1 220px; min-width: 0; display: grid; gap: 3px; }
  .guardar { min-height: 46px !important; }
  button { padding: 8px 12px; min-height: 40px; border: 1px solid var(--line2); border-radius: 10px; background: var(--card); color: var(--ink); font: inherit; cursor: pointer; }
  .ok { font-size: 14px; color: var(--sub); }
  .cambiado { color: var(--warn); }
</style>
