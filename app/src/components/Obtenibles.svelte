<script>
  // Comprobador de Pokédex (v0.50): qué Pokémon se pueden conseguir en el hack y cómo.
  import Sprite from './Sprite.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  import { obtenibles, viaPrincipal } from '../lib/obtenibles.js';
  let { ix, ir } = $props();

  const conSprites = $derived(!!(sprites.conjunto || sprites.web));
  const nEsp = id => ix.especies.get(id)?.nombre ?? id;
  const datos = $derived(obtenibles(ix.p));
  const especies = $derived(ix.p.especies.filter(e => !e.forma_de).sort((a, b) => (a.numero ?? 999) - (b.numero ?? 999)));
  const VIAS = {
    salvaje: ['Salvaje', 'ok'], regalo: ['Regalo o inicial', 'ok'], otro: ['Combate fijo, premio o intercambio', 'ok'], evolucion: ['Evolución', 'ok'], cria: ['Cría', 'ok'],
    intercambio: ['Solo por intercambio', 'mal'], evento: ['Evento no disponible', 'mal'], sin_datos: ['Sin datos', 'duda'],
  };
  const via = $derived(new Map(especies.map(e => [e.id, viaPrincipal(datos.get(e.id))])));
  const cuenta = $derived(Object.fromEntries(Object.keys(VIAS).map(k => [k, especies.filter(e => via.get(e.id) === k).length])));
  const conseguibles = $derived(especies.length - cuenta.intercambio - cuenta.evento - cuenta.sin_datos);
  let filtro = $state('problemas'), abierto = $state(null);
  const lista = $derived(especies.filter(e => filtro === 'todos' || (filtro === 'problemas' ? ['intercambio', 'evento', 'sin_datos'].includes(via.get(e.id)) : via.get(e.id) === filtro)));
  const detalle = x => [
    x.salvaje.length && `Salvaje en ${x.salvaje.slice(0, 6).join(', ')}${x.salvaje.length > 6 ? ` y ${x.salvaje.length - 6} más` : ''}`,
    x.regalo.length && `Regalo: ${x.regalo.join(', ')}`,
    ...x.otro,
    ...x.evento.map(l => (l.includes(': con el cartucho') ? l : `Evento: ${l}`)),
    x.evolucion.length && `Evoluciona de ${x.evolucion.map(y => `${nEsp(y.de)}${y.metodo === 'intercambio' ? ' (por intercambio)' : ''}`).join(', ')}`,
    x.cria.length && `Cría de ${x.cria.map(nEsp).join(', ')}`,
  ].filter(Boolean);
</script>

<p class="sub">Qué Pokémon de este juego se pueden conseguir con lo que tiene tu hack: salvajes, regalos, combates fijos, premios, intercambios con personajes, evoluciones y cría.</p>

<div class="resumen">
  <div class="grande"><b>{conseguibles}</b><span>de {especies.length} se pueden conseguir</span></div>
  <div class="cifras">
    <span>{cuenta.salvaje} salvajes</span><span>{cuenta.regalo} regalos</span><span>{cuenta.otro} fijos, premios o intercambios</span><span>{cuenta.evolucion} por evolución</span><span>{cuenta.cria} por cría</span>
    <span class="mal">{cuenta.intercambio} solo por intercambio</span>{#if cuenta.evento}<span class="mal">{cuenta.evento} de evento</span>{/if}<span class="duda">{cuenta.sin_datos} sin datos</span>
  </div>
</div>
<p class="nota">{['cristal', 'oro-plata', 'frlg', 'e', 'rs', 'pt', 'dp', 'hgss', 'bw', 'b2w2'].includes(ix.p.manifiesto?.juego_base) ? '«Sin datos»: no aparece en nada de lo que lee Fragua; normalmente solo se consigue intercambiando con otro juego.' : '«Sin datos» no siempre es imposible: puede conseguirse con un encuentro fijo, en el Casino, intercambiando con un personaje o por evento, que Fragua todavía no lee en este juego.'}</p><details class="mas-info"><summary>Más información</summary><p>Para hacerlo conseguible, ponlo en una zona de <button class="enlace" onclick={() => ir('salvajes')}>Pokémon salvajes</button> o en un <button class="enlace" onclick={() => ir('regalos')}>regalo</button>. Los de «Solo por intercambio» se arreglan con la herramienta <button class="enlace" onclick={() => ir('evoluciones')}>Evoluciones</button>.</p></details>

<div class="filtros">
  <select bind:value={filtro} aria-label="Qué Pokémon ver">
    <option value="problemas">Sin datos o solo por intercambio</option>
    <option value="todos">Todos</option>
    {#each Object.entries(VIAS) as [k, [t]]}<option value={k}>{t}</option>{/each}
  </select>
</div>

<ul class="rejilla">
  {#each lista as e (e.id)}
    {@const v = via.get(e.id)}
    <li class={VIAS[v][1]}>
      <button onclick={() => (abierto = abierto === e.id ? null : e.id)} aria-expanded={abierto === e.id}>
        {#if conSprites}<Sprite id={e.id} numero={e.numero} tam={40} />{/if}
        <span class="t"><b>{e.nombre}</b><small>{VIAS[v][0]}</small></span>
      </button>
      {#if abierto === e.id}
        <div class="det">{#each detalle(datos.get(e.id)) as l}<p>{l}</p>{:else}<p>No aparece en salvajes, regalos, combates fijos, premios, intercambios, evoluciones ni cría.</p>{/each}</div>
      {/if}
    </li>
  {:else}<li class="vacio">Ninguno en este grupo.</li>{/each}
</ul>

<style>
  .resumen { display: flex; flex-wrap: wrap; gap: 12px 18px; align-items: center; background: var(--card); border: 1px solid var(--line); border-radius: var(--r); padding: 14px 16px; margin: 6px 0 10px; box-shadow: var(--sombra); }
  .grande { display: grid; }
  .grande b { font: 800 34px/1 var(--display); color: var(--ink); }
  .grande span { color: var(--sub); font-size: 13.5px; }
  .cifras { display: flex; flex-wrap: wrap; gap: 6px; }
  .cifras span { font-size: 13px; padding: 4px 9px; border-radius: 99px; background: var(--card2); border: 1px solid var(--line); }
  .cifras .mal { color: var(--red2); border-color: color-mix(in srgb, var(--red) 40%, var(--line)); }
  .cifras .duda { color: var(--warn); border-color: color-mix(in srgb, var(--ambar) 40%, var(--line)); }
  .filtros { margin: 10px 0; }
  .filtros select { width: 100%; max-width: 360px; }
  .rejilla { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 6px; }
  .rejilla li { background: var(--card); border: 1px solid var(--line); border-radius: 12px; }
  .rejilla li.mal { border-left: 4px solid var(--red); }
  .rejilla li.duda { border-left: 4px solid var(--ambar); }
  .rejilla button { display: flex; align-items: center; gap: 8px; width: 100%; border: 0; background: none; padding: 6px 10px; min-height: 52px; text-align: left; color: var(--ink); cursor: pointer; }
  .t { display: grid; }
  .t small { color: var(--sub); font-size: 12.5px; }
  .det { padding: 0 10px 8px; font-size: 13px; color: var(--sub); }
  .det p { margin: 2px 0; }
  .vacio { padding: 12px; color: var(--sub); }
</style>
