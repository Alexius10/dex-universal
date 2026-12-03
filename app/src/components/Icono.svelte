<script>
  // Icono de la app (lib/iconos.js). Decorativo salvo que se le dé `etiqueta`.
  import { ICONOS } from '../lib/iconos.js';
  let { n, tam = 22, grosor = 1.8, etiqueta = null, clase = '' } = $props();
</script>

<svg class="icono {clase}" width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width={grosor} stroke-linecap="round" stroke-linejoin="round"
  aria-hidden={etiqueta ? undefined : 'true'} role={etiqueta ? 'img' : undefined} aria-label={etiqueta ?? undefined}>{@html ICONOS[n] ?? ''}</svg>

<style>
  .icono { flex: none; display: block; }
</style>
