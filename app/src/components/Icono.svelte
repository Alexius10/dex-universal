<script>
  // Icono de la app. Decorativo salvo que se le dé `etiqueta`.
  // v1.43: en píxeles (lib/iconosPixel.js, 16×16).
  import { ICONOS_PX } from '../lib/iconosPixel.js';
  let { n, tam = 22, etiqueta = null, clase = '' } = $props();
  // tamaño múltiplo de 16 cuando se puede, para que cada píxel caiga entero
  const t = $derived(tam > 24 ? 32 : 16);
</script>

{#if ICONOS_PX[n]}
<svg class="icono px{t} {clase}" width={t} height={t} viewBox="0 0 16 16" shape-rendering="crispEdges"
  aria-hidden={etiqueta ? undefined : 'true'} role={etiqueta ? 'img' : undefined} aria-label={etiqueta ?? undefined}><path d={ICONOS_PX[n]} fill="currentColor" stroke="none" /></svg>
{/if}

<style>
  .icono { flex: none; display: block; }
</style>
