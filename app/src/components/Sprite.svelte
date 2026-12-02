<script>
  import { urlSprite } from '../lib/sprites.svelte.js';
  let { id, idBase = null, variocolor = false, tam = 48, alt = '' } = $props();
  const url = $derived(urlSprite(id, variocolor, idBase));
</script>

{#if url}<img class="sprite" src={url} {alt} width={tam} height={tam} loading="lazy" />{/if}

<style>
  .sprite { image-rendering: pixelated; object-fit: contain; flex: none; }
</style>
