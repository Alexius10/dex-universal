<script>
  import { GRUPOS_LEG } from '../lib/dificultad.js';
  import { cajasVacias } from '../lib/sav/partida.js';
  let { ix, sav, llenar, cerrar } = $props();
  const vacias = cajasVacias(sav.buf);
  let n = $state(Math.min(8, vacias.length)), leg = $state([]), hab = $state('azar'), finalPropia = $state(true), vario = $state(true), evolucionados = $state(false), error = $state(''), haciendo = $state(false);
  const ejemplos = k => { const l = ix.p.especies.filter(e => !e.forma_de && GRUPOS_LEG[k].ids.has(e.numero)).map(e => e.nombre); return l.length > 6 ? `${l.slice(0, 6).join(', ')}…` : l.join(', '); };
  const cuales = $derived(vacias.slice(0, Number(n)).map(b => sav.cajas[b].nombre));
  async function enviar(ev) {
    ev.preventDefault(); error = ''; haciendo = true;
    try { await llenar({ cajas: Number(n), leg: [...leg], hab, finalPropia, vario, evolucionados }); } catch (e) { error = e.message; }
    haciendo = false;
  }
</script>
<form class="editor huevos" novalidate onsubmit={enviar}>
  {#if vacias.length}
    <p class="sub">Llena de Huevos las cajas vacías, 30 en cada una. Especie, naturaleza, sexo e IV salen al azar, {sav.gen <= 4 ? `y nace uno cada ${sav.pasosHuevo} pasos como mucho` : `y eclosionan en ${sav.pasosHuevo} pasos como mucho`}. Los demás Pokémon de la partida no se tocan.</p>
    <p class="nota">Salen con los datos de «{ix.p.manifiesto.nombre}». Si juegas un hack, carga antes su ROM aquí arriba.</p>
    <div class="fila2"><label>Cajas <select bind:value={n}>{#each vacias as _, i}<option value={i + 1}>{i + 1} ({(i + 1) * 30} Huevos)</option>{/each}</select></label></div>
    <p class="nota">{cuales.length > 3 ? `De ${cuales[0]} a ${cuales.at(-1)}, solo las vacías.` : `${cuales.join(', ')}.`}</p>
    <label class="chk ex"><input type="checkbox" bind:checked={vario} /><span>Un variocolor en cada caja<small class="exp">Uno y solo uno, en un hueco al azar. Sin marcar, ninguno lo es.</small></span></label>
    <label class="chk ex"><input type="checkbox" bind:checked={evolucionados} /><span>También Pokémon ya evolucionados<small class="exp">Sin marcar, solo la primera etapa de cada familia. Desequilibra: de un Huevo puede salir un Dragonite.</small></span></label>
    {#if sav.habHuevo}<fieldset class="leg-grupos"><legend>Habilidad</legend>
      <label class="chk ex"><input type="radio" name="hab-huevo" value="azar" bind:group={hab} /><span>Cualquiera del juego<small class="exp">Para bien y para mal. Al evolucionar la pierde: el juego le pone una de las de su nueva especie.</small></span></label>
      <label class="chk ex"><input type="radio" name="hab-huevo" value="propia" bind:group={hab} /><span>Una de las suyas<small class="exp">También puede tocar la oculta.</small></span></label>
      <label class="chk ex"><input type="radio" name="hab-huevo" value="ausente" bind:group={hab} /><span>Ausente hasta que evolucionen<small class="exp">Atacan un turno sí y otro no. Al evolucionar reciben la habilidad que tu ROM da a su nueva especie.</small></span></label>
      {#if hab === 'ausente'}<label class="chk ex sub-op"><input type="checkbox" bind:checked={finalPropia} /><span>Los que no evolucionan nacen con su habilidad<small class="exp">Por ejemplo, Lapras o Skarmory. Sin marcar, también llevan Ausente y de momento solo se les quita aquí, editando el Pokémon.</small></span></label>{/if}
    </fieldset>{:else}<p class="nota">La habilidad es una de las de su especie: {sav.gen === 3 ? 'en este juego un Pokémon no puede llevar otra' : 'en este juego se decide al eclosionar'}. Para que sean otras, aleatoriza las habilidades en la ROM.</p>{/if}
    <fieldset class="leg-grupos"><legend>Legendarios</legend>
      <p class="nota">Cuáles pueden salir. Sin marcar ninguno, no sale ninguno.</p>
      {#each Object.entries(GRUPOS_LEG) as [k, g] (k)}{#if ejemplos(k)}<label class="chk ex"><input type="checkbox" value={k} bind:group={leg} /><span>{g.nombre}<small class="exp">{ejemplos(k)}</small></span></label>{/if}{/each}
    </fieldset>
  {:else}<p class="sub">No hay ninguna caja vacía en esta partida. Vacía alguna en el juego y vuelve a cargarla.</p>{/if}
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones">{#if vacias.length}<button type="submit" class="prim" disabled={haciendo}>Llenar {n === 1 || n === '1' ? 'la caja' : `${n} cajas`}</button>{/if}<button type="button" onclick={cerrar}>Cancelar</button></div>
</form>
<style>
  .leg-grupos { border: 1px solid var(--line); border-radius: 14px; padding: 6px 12px 10px; margin: 0; display: grid; gap: 4px; }
  .leg-grupos legend { font-weight: 700; padding: 0 4px; }
  .sub-op { margin-left: 26px; }
  .nota, .sub { margin: 0; }
  .huevos input[type='radio'] { width: auto; flex: none; }
</style>
