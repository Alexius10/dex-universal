<script>
  import { ui, cerrarDialogo, cerrarAviso } from '../lib/dialogo.svelte.js';
  import Icono from './Icono.svelte';
  let caja = $state(null);
  let previo = null;
  $effect(() => {
    if (ui.dialogo && caja) {
      previo = document.activeElement;
      // en los peligrosos (borrar, quitar) el foco va a «Cancelar» para que un Intro no borre sin querer
      caja.querySelector(ui.dialogo.peligro ? 'button.d-no' : 'button.d-si')?.focus();
    } else if (!ui.dialogo && previo) { previo.focus?.(); previo = null; }
  });
  function tecla(e) {
    if (!ui.dialogo) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrarDialogo(false); }
    if (e.key === 'Tab' && caja) {
      const bs = [...caja.querySelectorAll('button')];
      const i = bs.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); bs.at(-1).focus(); }
      else if (!e.shiftKey && i === bs.length - 1) { e.preventDefault(); bs[0].focus(); }
    }
  }
  async function deshacer() { const f = ui.aviso?.deshacer; cerrarAviso(); try { await f?.(); } catch {} }
</script>

<svelte:window onkeydown={tecla} />

{#if ui.dialogo}
  {@const d = ui.dialogo}
  <div class="velo" onclick={() => cerrarDialogo(false)} role="presentation"></div>
  <div class="dlg" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby={d.texto ? 'dlg-x' : undefined} bind:this={caja}>
    <span class="d-ico" class:peligro={d.peligro}><Icono n={d.peligro ? 'aviso' : 'original'} tam={22} grosor={2} /></span>
    <h2 id="dlg-t">{d.titulo}</h2>
    {#if d.texto}<p id="dlg-x">{d.texto}</p>{/if}
    {#if d.lista?.length}<ul>{#each d.lista as x}<li>{x}</li>{/each}</ul>{/if}
    <div class="d-bot">
      <button class="d-no" onclick={() => cerrarDialogo(false)}>{d.no}</button>
      <button class="d-si" class:peligro={d.peligro} onclick={() => cerrarDialogo(true)}>{d.si}</button>
    </div>
  </div>
{/if}

{#if ui.aviso}
  {#key ui.aviso.id}
  <div class="toast" class:error={ui.aviso.tipo === 'error'} role="status">
    <Icono n={ui.aviso.tipo === 'error' ? 'aviso' : 'hecho'} tam={18} grosor={2.4} />
    <span>{ui.aviso.texto}</span>
    {#if ui.aviso.deshacer}<button onclick={deshacer}>Deshacer</button>{:else}<button class="x" aria-label="Cerrar aviso" onclick={cerrarAviso}><Icono n="cerrar" tam={16} grosor={2.4} /></button>{/if}
  </div>
  {/key}
{/if}

<style>
  .velo { position: fixed; inset: 0; background: rgb(20 14 16 / .5); z-index: 90; animation: fundido .15s ease-out; }
  .dlg { position: fixed; z-index: 91; left: 50%; top: 50%; transform: translate(-50%, -50%); width: min(420px, calc(100vw - 32px)); max-height: calc(100dvh - 48px); overflow: auto; box-sizing: border-box; background: var(--card); color: var(--ink); border-radius: 22px; padding: 22px 20px 18px; display: flex; flex-direction: column; gap: 12px; box-shadow: 0 30px 60px -20px rgb(20 14 16 / .6); animation: sube .18s ease-out; }
  .d-ico { width: 44px; height: 44px; border-radius: 14px; display: grid; place-items: center; background: color-mix(in srgb, var(--red) 14%, transparent); color: var(--red); }
  .d-ico.peligro { background: color-mix(in srgb, var(--warn) 18%, transparent); color: var(--warn); }
  h2 { margin: 0; font-family: var(--display); font-size: 21px; line-height: 1.2; }
  p { margin: 0; font-size: 15px; line-height: 1.45; color: var(--sub); white-space: pre-line; }
  ul { margin: 0; padding-left: 20px; font-size: 14.5px; color: var(--sub); }
  .d-bot { display: flex; gap: 10px; margin-top: 4px; }
  .d-bot button { flex: 1; min-height: 48px; border-radius: 14px; font: 700 15px var(--texto); cursor: pointer; }
  .d-no { border: 1.5px solid var(--line2, var(--line)); background: var(--card); color: var(--ink); }
  .d-si { border: 0; background: var(--red); color: var(--sobre-acento); }
  .toast { position: fixed; z-index: 80; left: 50%; transform: translateX(-50%); bottom: calc(96px + env(safe-area-inset-bottom)); width: min(460px, calc(100vw - 24px)); box-sizing: border-box; background: #221a1c; color: #f3ece6; border-radius: 16px; padding: 6px 6px 6px 16px; display: flex; align-items: center; gap: 10px; box-shadow: 0 16px 30px -12px rgb(20 14 16 / .6); animation: sube .2s ease-out; }
  .toast :global(svg) { color: #7fd8a3; flex: none; }
  .toast.error :global(svg) { color: #f5b041; }
  .toast span { flex: 1; font-size: 14.5px; padding: 8px 0; }
  .toast button { min-height: 44px; padding: 0 14px; border: 0; border-radius: 12px; background: #3a2f32; color: #f5b041; font: 700 14.5px var(--texto); cursor: pointer; }
  .toast button.x { padding: 0 12px; color: #f3ece6; }
  .toast button.x :global(svg) { color: inherit; }
  @media (min-width: 900px) { .toast { bottom: 24px; } }
  @keyframes fundido { from { opacity: 0 } }
  @keyframes sube { from { opacity: 0; translate: 0 8px } }
  @media (prefers-reduced-motion: reduce) { .velo, .dlg, .toast { animation: none; } }
</style>
