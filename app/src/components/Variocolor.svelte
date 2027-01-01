<script>
  // v2.03: probabilidad de variocolor. La usan Mejoras del juego (2.ª generación y las demás) y el Hack rápido (corto)
  import { VARIOS, textoVario } from '../lib/rom/variocolor.js';
  let { valor = null, juego = '', corto = false, cambiar } = $props();
  const es2 = $derived(juego === 'cristal' || juego === 'oro-plata'), es5 = $derived(juego === 'bw' || juego === 'b2w2');
  const mayus = s => s[0].toUpperCase() + s.slice(1);
</script>

<div class="vario" class:corto>
  <label><b>Probabilidad de variocolor</b>
    <select value={valor ?? ''} onchange={e => cambiar(Number(e.currentTarget.value) || null)}>
      <option value="">La del juego (1 de 8192)</option>
      {#each VARIOS as n (n)}<option value={n}>{mayus(textoVario(n))}{n === 4096 ? ' (como en los juegos recientes)' : ''}</option>{/each}
    </select></label>
  <small>Cuántos de los Pokémon que consigues salen variocolor: salvajes, combates fijos, regalos y Huevos. Los de los entrenadores no cambian.{corto ? '' : ' Lo son de verdad: lo siguen siendo aunque luego quites esta opción o pases la partida a otra ROM. Vale también para una partida empezada.'}</small>
  {#if valor && !corto}
    <small>{es2 ? 'En este juego, un variocolor tiene siempre 10 en los DV de Defensa, Velocidad y Especial. Por eso dos variocolor no crían entre sí (el juego los toma por parientes), y los de especies con pocas hembras, como los iniciales, siempre son machos.' : es5 ? 'Los que el juego marca para no ser nunca variocolor siguen sin serlo.' : 'Conservan su naturaleza, su sexo y su habilidad.'}{valor === 1 && es2 ? ' Con «Todos», la Guardería no dará Huevos.' : ''}</small>
  {/if}
</div>

<style>
  .vario { display: grid; gap: 6px; padding: 12px; margin: 0 0 8px; background: var(--card); border: 1px solid var(--line); }
  .vario.corto { padding: 10px 0 0; margin: 0; background: none; border: 0; }
  .vario label { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .8rem; }
  .vario select { max-width: 100%; }
  .vario small { color: var(--sub); font-size: 13px; line-height: 1.4; }
</style>
