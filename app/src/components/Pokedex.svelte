<script>
  import Icono from './Icono.svelte';
  import Sprite from './Sprite.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  import TipoBadge from './TipoBadge.svelte';
  import { normalizar } from '../lib/ui.js';
  let { ix, abrir, ed, activo = null, filtro = $bindable({ texto: '', tipo: '', formas: true, mod: false, cambios: false }) } = $props();
  let nombreNuevo = $state(''), creando = $state(false);
  const lista = $derived.by(() => {
    const q = normalizar(filtro.texto.trim());
    return ix.p.especies.filter(e =>
      (filtro.formas || !e.forma_de) &&
      (!filtro.mod || !ed.activo || ed.modificado('especies', e.id)) &&
      (!filtro.cambios || !ix.ref || ix.difEsp.get(e.id)?.basicos) &&
      (!filtro.tipo || e.tipos.includes(filtro.tipo)) &&
      (!q || normalizar(e.nombre).includes(q) || String(e.numero) === q || e.id.includes(q)));
  });
</script>
<div class="filtros">
  <input type="search" placeholder="Buscar por nombre o número" bind:value={filtro.texto} aria-label="Buscar Pokémon" />
  <select bind:value={filtro.tipo} aria-label="Filtrar por tipo">
    <option value="">Todos los tipos</option>
    {#each ix.p.tipos as t (t.id)}<option value={t.id}>{t.nombre}</option>{/each}
  </select>
  <label class="chk"><input type="checkbox" bind:checked={filtro.formas} /> Formas</label>
  {#if ed.activo}<label class="chk"><input type="checkbox" bind:checked={filtro.mod} /> Solo modificados</label>{/if}
  {#if ix.ref}<label class="chk"><input type="checkbox" bind:checked={filtro.cambios} /> Solo con cambios</label>{/if}
  {#if ed.activo && !ed.deRom}<button type="button" class="nuevo-btn" aria-expanded={creando} onclick={() => (creando = !creando)}><Icono n="mas" tam={18} grosor={2.2} />Nuevo Pokémon</button>{/if}
</div>
{#if ed.activo && creando}
  <form class="nuevo" onsubmit={ev => { ev.preventDefault(); if (nombreNuevo.trim()) { ed.crearEspecie(nombreNuevo.trim()); nombreNuevo = ''; creando = false; } }}>
    <input placeholder="Nombre del nuevo Pokémon" aria-label="Nombre del nuevo Pokémon" bind:value={nombreNuevo} />
    <button type="submit" disabled={!nombreNuevo.trim()}>Crear Pokémon</button>
  </form>
{/if}
<p class="cuenta">{lista.length} resultados</p>
<ul class="lista">
  {#each lista as e (e.id)}
    <li><button class:activo={activo === e.id} aria-current={activo === e.id ? 'true' : undefined} onclick={() => abrir('especie', e.id)}>
      {#if sprites.conjunto || sprites.web}<span class="ranura"><Sprite id={e.id} numero={e.numero} tam={36} /></span>{/if}
      <span class="num">{String(e.numero).padStart(4, '0')}</span>
      <span class="nom">{e.nombre}{#if ed.activo && ed.modificado('especies', e.id)}{' '}<span class="mod">mod.</span>{/if}{#if ix.difEsp?.get(e.id)?.basicos}{' '}<span class="tag-cambio">cambios</span>{/if}</span>
      <span class="tipos">{#each e.tipos as t}<TipoBadge {ix} id={t} peque />{/each}</span>
    </button></li>
  {:else}
    <li class="vacio">Ningún Pokémon coincide con la búsqueda.</li>
  {/each}
</ul>
