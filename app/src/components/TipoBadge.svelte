<script>
  import { colorTipo, textoTipo, nombreDe } from '../lib/ui.js';
  let { ix, id, peque = false } = $props();
</script>
<span class="tipo" class:peque class:oscuro={textoTipo(id) !== '#fff'} style:background={colorTipo(id)} style:color={textoTipo(id)}>{nombreDe(ix.tipos, id)}</span>
<style>
  .tipo{display:inline-block;color:#fff;font-weight:650;font-size:13px;line-height:1;padding:6px 10px;border-radius:999px;text-shadow:0 1px 0 rgba(0,0,0,.22);white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),inset 0 -1px 0 rgba(0,0,0,.12);letter-spacing:.01em}
  .oscuro{text-shadow:none}
  .peque{font-size:11.5px;padding:4px 8px}
</style>
