<script>
  import Icono from './Icono.svelte';
  import TipoBadge from './TipoBadge.svelte';
  import { normalizar, CATEGORIA, categoriaMov } from '../lib/ui.js';
  let { ix, abrir, ed, activo = null, filtro = $bindable({ texto: '', tipo: '', cat: '' }) } = $props();
  let nombreNuevo = $state(''), creando = $state(false);
  const lista = $derived.by(() => {
    const q = normalizar(filtro.texto.trim());
    return ix.p.movimientos.filter(m =>
      (!filtro.tipo || m.tipo === filtro.tipo) &&
      (!filtro.cat || categoriaMov(ix, m) === filtro.cat) &&
      (!q || normalizar(m.nombre).includes(q) || m.id.includes(q)))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });
</script>
<div class="filtros">
  <input type="search" placeholder="Buscar movimiento" bind:value={filtro.texto} aria-label="Buscar movimiento" />
  <select bind:value={filtro.tipo} aria-label="Filtrar por tipo">
    <option value="">Todos los tipos</option>
    {#each ix.p.tipos as t (t.id)}<option value={t.id}>{t.nombre}</option>{/each}
  </select>
  <select bind:value={filtro.cat} aria-label="Filtrar por categoría">
    <option value="">Todas las categorías</option>
    {#each Object.entries(CATEGORIA) as [k, v]}<option value={k}>{v}</option>{/each}
  </select>
  {#if ed.activo && !ed.deRom}<button type="button" class="nuevo-btn" aria-expanded={creando} onclick={() => (creando = !creando)}><Icono n="mas" tam={18} grosor={2.2} />Nuevo movimiento</button>{/if}
</div>
{#if ed.activo && creando}
  <form class="nuevo" onsubmit={ev => { ev.preventDefault(); if (nombreNuevo.trim()) { ed.crearMovimiento(nombreNuevo.trim()); nombreNuevo = ''; creando = false; } }}>
    <input placeholder="Nombre del nuevo movimiento" aria-label="Nombre del nuevo movimiento" bind:value={nombreNuevo} />
    <button type="submit" disabled={!nombreNuevo.trim()}>Crear movimiento</button>
  </form>
{/if}
<p class="cuenta">{lista.length} resultados</p>
<table class="movs">
  <thead><tr><th>Movimiento</th><th>Tipo</th><th class="colcat">Cat.</th><th class="n">Pot.</th><th class="n">Prec.</th><th class="n">PP</th></tr></thead>
  <tbody>
    {#each lista as m (m.id)}
      <tr class="click" class:activo={activo === m.id} onclick={() => abrir('movimiento', m.id)}>
        <td><button class="enlace">{m.nombre}</button>{#if ed.activo && ed.modificado('movimientos', m.id)}{' '}<span class="mod">mod.</span>{/if}{#if ix.difMov?.has(m.id)}{' '}<span class="tag-cambio">cambios</span>{/if}</td><td><TipoBadge {ix} id={m.tipo} peque /></td>
        <td class="colcat">{#if CATEGORIA[categoriaMov(ix, m)]}<span class="cat cat-{categoriaMov(ix, m)}">{CATEGORIA[categoriaMov(ix, m)].slice(0, 3)}</span>{:else}—{/if}</td>
        <td class="n">{m.potencia ?? '—'}</td><td class="n">{m.precision ?? '—'}</td><td class="n">{m.pp ?? '—'}</td>
      </tr>
    {:else}<tr><td colspan="6" class="sub">Ningún movimiento coincide.</td></tr>{/each}
  </tbody>
</table>
