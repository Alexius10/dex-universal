<script>
  // Icono de la app. Decorativo salvo que se le dé `etiqueta`.
  // v1.43: en píxeles (lib/iconosPixel.js, 16×16); si falta alguno, el de línea de lib/iconos.js.
  import { ICONOS } from '../lib/iconos.js';
  import { ICONOS_PX } from '../lib/iconosPixel.js';
  let { n, tam = 22, grosor = 1.8, etiqueta = null, clase = '' } = $props();
  // tamaño múltiplo de 16 cuando se puede, para que cada píxel caiga entero
  const t = $derived(tam > 24 ? 32 : 16);
</script>

{#if ICONOS_PX[n]}
<svg class="icono px{t} {clase}" width={t} height={t} viewBox="0 0 16 16" shape-rendering="crispEdges"
  aria-hidden={etiqueta ? undefined : 'true'} role={etiqueta ? 'img' : undefined} aria-label={etiqueta ?? undefined}><path d={ICONOS_PX[n]} fill="currentColor" stroke="none" /></svg>
{:else}
<svg class="icono {clase}" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={grosor} stroke-linecap="round" stroke-linejoin="round"
  aria-hidden={etiqueta ? undefined : 'true'} role={etiqueta ? 'img' : undefined} aria-label={etiqueta ?? undefined}>{@html ICONOS[n] ?? ''}</svg>
{/if}

<style>
  .icono { flex: none; display: block; }
</style>
