<script>
  // Número con botones − y + (v0.41). Se puede escribir o pulsar; `cambio` avisa del nuevo valor.
  import Icono from './Icono.svelte';
  let { valor = $bindable(), min = 1, max = 100, etiqueta, cambio = null } = $props();
  function poner(v) {
    const n = Math.max(min, Math.min(max, Math.round(Number(v) || min)));
    valor = n; cambio?.(n);
  }
</script>

<span class="paso">
  <button type="button" onclick={() => poner(Number(valor) - 1)} disabled={Number(valor) <= min} aria-label="Bajar {etiqueta}"><Icono n="menos" tam={16} grosor={2.4} /></button>
  <input type="number" {min} {max} value={valor} aria-label={etiqueta} inputmode="numeric"
    oninput={e => { valor = e.currentTarget.value === '' ? '' : Number(e.currentTarget.value); cambio?.(valor); }}
    onblur={e => { if (e.currentTarget.value !== '') poner(e.currentTarget.value); }} />
  <button type="button" onclick={() => poner(Number(valor) + 1)} disabled={Number(valor) >= max} aria-label="Subir {etiqueta}"><Icono n="mas" tam={16} grosor={2.4} /></button>
</span>

<style>
  .paso { display: inline-flex; align-items: stretch; width: 122px; min-width: 122px; border: 1px solid var(--borde-ctl); border-radius: var(--r-ctl); background: var(--card2); overflow: hidden; height: 46px; flex: none; }
  .paso:focus-within { border-color: var(--red); }
  .paso button { flex: none; width: 38px; padding: 0; min-height: 0; border: 0; background: none; color: var(--red2); display: grid; place-items: center; cursor: pointer; }
  .paso button:hover:not(:disabled) { background: var(--red-suave); }
  .paso button:disabled { color: var(--line2); cursor: default; }
  .paso input, .paso input:focus, .paso input:hover { flex: none; width: 44px; min-height: 0; border: 0; border-radius: 0; box-shadow: none; background: none; text-align: center; font: 700 16px var(--texto); color: var(--ink); padding: 0; -moz-appearance: textfield; appearance: textfield; outline: none; }
  .paso input::-webkit-outer-spin-button, input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
</style>
