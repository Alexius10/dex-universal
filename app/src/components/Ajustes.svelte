<script>
  import Icono from './Icono.svelte';
  import { VERSION } from '../lib/version.js';
  import { NOVEDADES } from '../lib/novedades.js';
  let { tema = $bindable() } = $props();
  import { hayFormulario, enlaceFormulario } from '../lib/opiniones.js';
  import { ui } from '../lib/dialogo.svelte.js';
  // v1.45: instalar como app. En iPhone/iPad no hay botón: se explica cómo (y Safari borra los datos de webs sin usar unos días)
  const instalada = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  async function instalar() { const e = ui.instalar; ui.instalar = null; try { await e.prompt(); } catch { /* ya usado */ } }
  const OPCIONES = [['auto', 'Automático', 'Como el sistema'], ['claro', 'Claro', ''], ['oscuro', 'Oscuro', '']];
  import { textoInforme, copiarTexto } from '../lib/informe.js';
  let todas = $state(false), copiado = $state('');
</script>

<section class="aj">
  <h2>Apariencia</h2>
  <div class="seg" role="radiogroup" aria-label="Tema">
    {#each OPCIONES as [k, t, d]}
      <button role="radio" aria-checked={tema === k} class:on={tema === k} onclick={() => (tema = k)}><b>{t}</b>{#if d}<small>{d}</small>{/if}</button>
    {/each}
  </div>
</section>

{#if !instalada && (ios || ui.instalar)}
<section class="aj">
  <h2><Icono n="descargar" tam={20} />Instalar Fragua</h2>
  {#if ios}
    <p>En Safari, pulsa Compartir y luego «Añadir a pantalla de inicio». Se abre como una app y funciona sin conexión.</p>
    <p>Es recomendable: Safari borra los datos de las webs que no abres en unos días, y tus hacks se guardan aquí. Al instalarla empieza vacía; para llevar un hack ya hecho, expórtalo desde Cambios e impórtalo en Juegos.</p>
  {:else}
    <p>Se abre como una app, con su icono, y funciona sin conexión. No ocupa casi nada.</p>
    <button class="prim" onclick={instalar}>Instalar</button>
  {/if}
</section>
{/if}

{#if hayFormulario()}
<section class="aj">
  <h2><Icono n="editar" tam={20} />Fallos e ideas</h2>
  <p>¿Algo no funciona o echas algo en falta? Se abre un formulario con los datos técnicos ya puestos (versión, juego y navegador). No se envía tu ROM ni tu hack.</p>
  <a class="boton prim" href={enlaceFormulario(textoInforme())} target="_blank" rel="noopener">Escribir</a>
</section>
{/if}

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
  <p class="legal lic">Letras: Jersey 10 y Atkinson Hyperlegible, con licencia SIL Open Font. Datos de referencia: PokeAPI. Sumas de verificación: No-Intro.</p>
  <button class="link" onclick={async () => (copiado = (await copiarTexto(textoInforme())) ? 'Copiado' : 'No se ha podido copiar')}>{copiado || 'Copiar datos técnicos para avisar de un problema'}</button>
</section>

<style>
  .aj { background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px 18px; margin-bottom: 14px; }
  h2 { margin: 0 0 12px; display: flex; align-items: center; gap: 8px; font: 700 18px var(--display); }
  h2 :global(svg) { color: var(--red); }
  .seg { display: grid; grid-template-columns: minmax(0, 1.3fr) repeat(2, minmax(0, 1fr)); gap: 8px; }
  .seg button { min-width: 0; min-height: 56px; padding: 6px 4px; text-align: center; border-radius: 14px; border: 1.5px solid var(--line); background: var(--card2); color: var(--ink); display: grid; place-content: center; gap: 2px; cursor: pointer; font: 600 15px var(--texto); }
  .seg button small { font-size: 12px; color: var(--sub); font-weight: 500; }
  .seg button.on { border-color: var(--red); background: var(--red-suave); }
  .nov { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  .nov li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 12px; font-size: 14.5px; line-height: 1.45; }
  .nov b { color: var(--red); font-variant-numeric: tabular-nums; }
  .link { margin-top: 10px; background: none; border: 0; padding: 0; min-height: 36px; color: var(--red); font: 700 14px var(--texto); cursor: pointer; }
  p { margin: 0 0 10px; font-size: 15px; line-height: 1.5; }
  .legal { font-size: 13.5px; color: var(--sub); margin: 0; }
  .lic { margin-top: 10px; }
</style>
