<script>
  import { colorTipo, nombreDe } from '../lib/ui.js';
  let { ix, id, peque = false } = $props();
</script>
<span class="tipo" class:peque style:background={colorTipo(id)}>{nombreDe(ix.tipos, id)}</span>
<style>
  .tipo{display:inline-block;color:#fff;font-weight:600;font-size:13px;line-height:1;padding:5px 8px;border-radius:6px;text-shadow:0 1px 0 rgba(0,0,0,.25);white-space:nowrap}
  .peque{font-size:12px;padding:4px 6px}
</style>
