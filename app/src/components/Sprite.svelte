<script>
  import { urlSprite, animSprite, sprites } from '../lib/sprites.svelte.js';
  import { urlsWeb, recortar } from '../lib/sprites-web.js';
  let { id, numero = null, idBase = null, variocolor = false, tam = 48, alt = '', animado = false } = $props();
  // El sprite se dibuja solo cuando está cerca de la pantalla (listas largas)
  let visible = $state(false), caja = $state(null), fot = $state(0);
  $effect(() => {
    if (!caja || visible) return;
    if (typeof IntersectionObserver === 'undefined') { visible = true; return; }
    const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { visible = true; io.disconnect(); } }, { rootMargin: '300px' });
    io.observe(caja);
    return () => io.disconnect();
  });
  // 1) Sprites de la ROM del usuario; 2) si no hay, los del juego desde internet (PokeAPI)
  const hay = $derived(!!sprites.conjunto && (id in sprites.conjunto.indice || (idBase && idBase in sprites.conjunto.indice)));
  const anim = $derived(animado && hay ? animSprite(id, idBase) : null);
  const url = $derived(visible && hay ? urlSprite(id, variocolor, idBase, fot) : null);
  const quieto = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const web = $derived(!hay && sprites.web && numero ? urlsWeb(sprites.web, numero, { id, variocolor, animado: animado && !quieto, grande: tam >= 96 }) : []);
  // v1.82: se apuntan las direcciones que fallan de este dibujo. Con un contador que volvía a cero, la ficha se quedaba en la primera, ya fallida
  const clave = $derived(`${id}|${variocolor}`);
  let fallos = $state.raw({ clave: '', urls: [] });
  const urlWeb = $derived(visible ? web.find(u => fallos.clave !== clave || !fallos.urls.includes(u)) ?? null : null);
  const falla = u => { fallos = { clave, urls: fallos.clave === clave ? [...fallos.urls, u] : [u] }; };
  // Las imágenes fijas se recortan (sin margen); las animadas (GIF) se muestran tal cual
  let recortada = $state(null);
  $effect(() => {
    recortada = null;
    const u = urlWeb;
    if (!u || u.endsWith('.gif')) return;
    let vivo = true;
    recortar(u).then(r => { if (vivo) recortada = r; });
    return () => { vivo = false; };
  });
  const pixel = $derived(!!sprites.web?.pixel && !!urlWeb && !/other\/home|pokemon\/(shiny\/)?\d+\.png$/.test(urlWeb));

  // Animación de la ROM (solo en la ficha): recorre la secuencia del juego; se para con «reducir movimiento»
  $effect(() => {
    fot = 0;
    if (!anim || !visible || quieto) return;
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

{#if hay || web.length}<span class="caja" bind:this={caja} style:width="{tam}px" style:height="{tam}px">
  {#if url}<img class="sprite" src={url} {alt} width={tam} height={tam} />
  {:else if urlWeb}<img class="sprite" class:suave={!pixel} src={recortada ?? urlWeb} {alt} width={tam} height={tam} crossorigin="anonymous" loading="lazy" decoding="async" onerror={() => falla(urlWeb)} />{/if}
</span>{/if}

<style>
  .caja { display: inline-block; flex: none; }
  .sprite { image-rendering: pixelated; object-fit: contain; display: block; }
  .sprite.suave { image-rendering: auto; }
</style>
