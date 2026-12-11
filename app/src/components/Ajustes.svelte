<script>
  import Icono from './Icono.svelte';
  import { VERSION } from '../lib/version.js';
  import { NOVEDADES } from '../lib/novedades.js';
  let { tema = $bindable() } = $props();
  const OPCIONES = [['auto', 'Automático', 'Como el sistema'], ['claro', 'Claro', ''], ['oscuro', 'Oscuro', '']];
  let todas = $state(false);
</script>

<section class="aj">
  <h2>Apariencia</h2>
  <div class="seg" role="radiogroup" aria-label="Tema">
    {#each OPCIONES as [k, t, d]}
      <button role="radio" aria-checked={tema === k} class:on={tema === k} onclick={() => (tema = k)}><b>{t}</b>{#if d}<small>{d}</small>{/if}</button>
    {/each}
  </div>
</section>

<section class="aj">
  <h2><Icono n="novedades" tam={20} />Novedades</h2>
  <ul class="nov">
    {#each (todas ? NOVEDADES : NOVEDADES.slice(0, 4)) as [v, t]}<li><b>{v}</b><span>{t}</span></li>{/each}
  </ul>
  {#if !todas}<button class="link" onclick={() => (todas = true)}>Ver anteriores</button>{/if}
</section>

<section class="aj">
  <h2><Icono n="info" tam={20} />Acerca de Fragua</h2>
  <p>Fragua {VERSION}. Herramienta para crear hacks y editar partidas de los juegos de Pokémon que ya tienes.</p>
  <p><b>Tus archivos no salen de tu dispositivo.</b> Las ROM y las partidas se procesan en el navegador; Fragua no incluye juegos ni ayuda a conseguirlos. Al generar se crea siempre un archivo nuevo y el original no se toca.</p>
  <p class="legal">Fragua es un proyecto de aficionados, gratuito y sin ánimo de lucro. No está afiliado, patrocinado ni aprobado por Nintendo, Game Freak, Creatures ni The Pokémon Company. Pokémon y los nombres de sus personajes son marcas de sus respectivos propietarios. Las imágenes de los Pokémon se cargan desde tu ROM o desde PokeAPI y no forman parte de la app.</p>
</section>

<style>
  .aj { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px 18px; margin-bottom: 14px; }
  h2 { margin: 0 0 12px; display: flex; align-items: center; gap: 8px; font: 700 18px var(--display); }
  h2 :global(svg) { color: var(--red); }
  .seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .seg button { min-height: 56px; border-radius: 14px; border: 1.5px solid var(--line); background: var(--card2); color: var(--ink); display: grid; place-content: center; gap: 2px; cursor: pointer; font: 600 15px var(--texto); }
  .seg button small { font-size: 12px; color: var(--sub); font-weight: 500; }
  .seg button.on { border-color: var(--red); background: var(--red-suave); }
  .nov { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .nov li { display: grid; grid-template-columns: 78px 1fr; gap: 10px; font-size: 14.5px; line-height: 1.45; }
  .nov b { color: var(--red); font-variant-numeric: tabular-nums; }
  .link { margin-top: 10px; background: none; border: 0; padding: 0; min-height: 36px; color: var(--red); font: 700 14px var(--texto); cursor: pointer; }
  p { margin: 0 0 10px; font-size: 15px; line-height: 1.5; }
  .legal { font-size: 13.5px; color: var(--sub); margin: 0; }
</style>
