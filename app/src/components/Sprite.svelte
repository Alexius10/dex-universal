<script>
  import { urlSprite, animSprite, sprites } from '../lib/sprites.svelte.js';
  let { id, idBase = null, variocolor = false, tam = 48, alt = '', animado = false } = $props();
  // El sprite se dibuja solo cuando está cerca de la pantalla (listas largas)
  let visible = $state(false), caja = $state(null), fot = $state(0);
  $effect(() => {
    if (!caja || visible) return;
    if (typeof IntersectionObserver === 'undefined') { visible = true; return; }
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { visible = true; io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(caja);
    return () => io.disconnect();
  });
  const hay = $derived(!!sprites.conjunto && (id in sprites.conjunto.indice || (idBase && idBase in sprites.conjunto.indice)));
  const anim = $derived(animado && hay ? animSprite(id, idBase) : null);
  const url = $derived(visible && hay ? urlSprite(id, variocolor, idBase, fot) : null);

  // Animación (solo en la ficha): recorre la secuencia del juego; se para con «reducir movimiento»
  $effect(() => {
    fot = 0;
    if (!anim || !visible) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let paso = 0, t = null, vivo = true;
    const sig = () => {
      if (!vivo) return;
      const [f, dur] = anim.secuencia[paso % anim.secuencia.length];
      fot = f; paso++;
      t = setTimeout(sig, Math.max(16, (dur * 1000) / 60));
    };
    t = setTimeout(sig, 400);
    return () => { vivo = false; clearTimeout(t); };
  });
</script>

{#if hay}<span class="caja" bind:this={caja} style:width="{tam}px" style:height="{tam}px">{#if url}<img class="sprite" src={url} {alt} width={tam} height={tam} />{/if}</span>{/if}

<style>
  .caja { display: inline-block; flex: none; }
  .sprite { image-rendering: pixelated; object-fit: contain; display: block; }
</style>
