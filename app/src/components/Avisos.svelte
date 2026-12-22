<script>
  // v1.45: avisos fijos de abajo: versión nueva lista y fallo inesperado (con informe para copiar)
  import { ui } from '../lib/dialogo.svelte.js';
  import { copiarTexto } from '../lib/informe.js';
  import { hayFormulario, enlaceFormulario } from '../lib/opiniones.js';
  import Icono from './Icono.svelte';
  let copiado = $state('');
  async function copiar() { copiado = (await copiarTexto(ui.fallo.informe)) ? 'Copiado' : 'No se ha podido copiar'; }
</script>

{#if ui.fallo}
  <div class="fijo mal" role="alert">
    <Icono n="aviso" tam={22} />
    <div><b>Algo ha fallado</b>
      <p>Tus cambios guardados siguen a salvo. Si se repite, recarga la página y envía el informe.</p>
      <details class="solo"><summary>Ver el informe</summary><pre>{ui.fallo.informe}</pre></details>
      <span class="bot">{#if hayFormulario()}<a class="boton prim" href={enlaceFormulario(ui.fallo.informe)} target="_blank" rel="noopener">Enviar informe</a>{/if}<button class="sec" onclick={copiar}>{copiado || 'Copiar informe'}</button><button class="sec" onclick={() => location.reload()}>Recargar</button></span>
    </div>
    <button class="cerrar" aria-label="Cerrar" onclick={() => { ui.fallo = null; copiado = ''; }}>×</button>
  </div>
{:else if ui.nueva}
  <div class="fijo" role="status">
    <Icono n="novedades" tam={22} />
    <div><b>Hay una versión nueva de Fragua</b>
      <p>Termina lo que estés haciendo y actualiza. Tus hacks se conservan.</p>
      <span class="bot"><button class="prim" onclick={() => location.reload()}>Actualizar</button><button class="sec" onclick={() => (ui.nueva = false)}>Luego</button></span>
    </div>
  </div>
{/if}

<style>
  .fijo { position: fixed; z-index: 60; left: 50%; transform: translateX(-50%); bottom: calc(84px + env(safe-area-inset-bottom)); width: min(520px, calc(100vw - 24px)); box-sizing: border-box; display: flex; gap: 12px; padding: 16px; background: var(--card); color: var(--ink); border: 3px solid var(--red); box-shadow: 0 6px 0 var(--sombra-px); }
  .fijo > div { flex: 1; min-width: 0; }
  .fijo > :global(svg) { flex: none; color: var(--red); }
  p { margin: 4px 0 10px; font-size: 14.5px; line-height: 1.45; }
  pre { max-height: 160px; overflow: auto; font-size: 12px; white-space: pre-wrap; overflow-wrap: anywhere; user-select: text; }
  .bot { display: flex; flex-wrap: wrap; gap: 8px; }
  summary { cursor: pointer; font-size: 14px; padding: 6px 0; }
  .cerrar { align-self: flex-start; border: 0; background: none; min-height: 36px; padding: 0 10px; font-size: 22px; }
  @media (min-width: 800px) { .fijo { bottom: 24px; } }
</style>
