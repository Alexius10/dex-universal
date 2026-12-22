<script>
  // v1.48: dibujo de un objeto. 1) el de la ROM del usuario (GBA); 2) el de PokeAPI, por internet la primera vez; 3) el icono genérico.
  // Las MT y MO se dibujan con el color del tipo del movimiento que enseñan en este hack.
  import { urlObjeto, sprites } from '../lib/sprites.svelte.js';
  import { urlsObjetoWeb } from '../lib/sprites-web.js';
  import Icono from './Icono.svelte';
  let { ix = null, id, tam = 30 } = $props();
  let visible = $state(false), caja = $state(null), intento = $state(0);
  $effect(() => {
    if (!caja || visible) return;
    if (typeof IntersectionObserver === 'undefined') { visible = true; return; }
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { visible = true; io.disconnect(); } }, { rootMargin: '200px' });
    io.observe(caja);
    return () => io.disconnect();
  });
  const esMT = $derived(/^(tm|hm|tr)\d+$/.test(id ?? ''));
  const tipo = $derived.by(() => { if (!esMT || !ix) return null; const m = ix.p.maquinas?.find(x => x.id === id); return m ? ix.movimientos.get(m.movimiento)?.tipo ?? null : null; });
  const rom = $derived(visible && sprites.conjunto?.objetos ? urlObjeto(id) : null);
  const web = $derived(urlsObjetoWeb(id, tipo));
  $effect(() => { web; intento = 0; });
  const src = $derived(!visible ? null : rom ?? web[intento] ?? null);
</script>

<span class="obj" bind:this={caja} style:width="{tam}px" style:height="{tam}px" aria-hidden="true">
  {#if src}<img {src} alt="" width={tam} height={tam} crossorigin="anonymous" decoding="async" onerror={() => intento++} />
  {:else if visible}<Icono n="objetos" tam={Math.round(tam * 0.6)} />{/if}
</span>

<style>
  .obj { display: inline-grid; place-items: center; flex: none; vertical-align: middle; }
  img { image-rendering: pixelated; object-fit: contain; display: block; }
</style>
