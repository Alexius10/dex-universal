<script>
  // v1.46: lo que ve quien llega por primera vez, debajo del botón de elegir la ROM. Los ejemplos son resultados reales de la app
  // con Rojo Fuego (semilla 7). Los dibujos de los Pokémon se piden a PokeAPI al verlos; si no cargan, quedan los nombres.
  import { juegoSprites, urlsWeb } from '../lib/sprites-web.js';
  const conf = juegoSprites('rojofuego-verdehoja');
  const P = { Geodude: 74, Onix: 95, Sudowoodo: 185, Larvitar: 246, Rhyhorn: 111, Furret: 162, Pidgey: 16, Rattata: 19, Marill: 183, Jigglypuff: 39 };
  const EJ = [
    { t: 'Hazlo más difícil', d: 'Brock, el primer líder, con la dificultad «Muy difícil».', a: [['Geodude', 12], ['Onix', 14]], b: [['Geodude', 16], ['Sudowoodo', 16], ['Larvitar', 16], ['Rhyhorn', 16], ['Furret', 16], ['Onix', 18]] },
    { t: 'Ponlo al azar', d: 'Los Pokémon de la hierba en la Ruta 1. Cada sorteo es distinto.', a: [['Pidgey'], ['Rattata']], b: [['Marill'], ['Jigglypuff']] },
  ];
  const MAS = [
    ['Cada Pokémon a tu gusto', 'Tipos, estadísticas, ataques, habilidades y evoluciones.'],
    ['Sin intercambios', 'Kadabra, Haunter y los demás evolucionan subiendo de nivel o con una piedra.'],
    ['Listo para un Nuzlocke', 'Límite de nivel por medalla, sin Revivir y Poké Balls desde la primera tienda.'],
    ['Más cómodo', 'Repelente y Caramelo Raro infinitos, curar donde quieras, MT que no se gastan y texto rápido.'],
  ];
  const PREG = [
    ['¿Necesito instalar algo o saber programar?', 'No. Funciona en el navegador del móvil o del ordenador, y todo se elige en menús.'],
    ['¿De dónde saco el juego?', 'Tiene que ser tuyo: la app no incluye juegos ni ayuda a conseguirlos. Tú eliges el archivo de tu ROM y se crea una copia con los cambios. El original no se toca.'],
    ['¿Se sube mi juego a algún sitio?', 'No. Todo se hace en tu dispositivo, y después de la primera vez funciona también sin conexión.'],
    ['¿Dónde juego al resultado?', 'En el mismo emulador en el que abras ahora ese juego. Las mejoras del juego se notan al empezar una partida nueva.'],
    ['¿Y si me arrepiento?', 'Puedes deshacer, volver al original por partes o entero, y recuperar copias de seguridad.'],
  ];
  const src = n => urlsWeb(conf, P[n])[0];
</script>

{#snippet equipo(l)}<ul class="eq">{#each l as [n, nv]}<li><img src={src(n)} alt="" width="56" height="56" loading="lazy" onerror={e => (e.currentTarget.style.visibility = 'hidden')} /><b>{n}</b>{#if nv}<small>Nv. {nv}</small>{/if}</li>{/each}</ul>{/snippet}

<h2>Qué puedes hacer</h2>
{#each EJ as e}
  <section class="ej">
    <h3>{e.t}</h3><p>{e.d}</p>
    <div class="ad">
      <div><span class="et">En el juego</span>{@render equipo(e.a)}</div>
      <div class="tu"><span class="et">En tu hack</span>{@render equipo(e.b)}</div>
    </div>
  </section>
{/each}
<ul class="mas">{#each MAS as [t, d]}<li><b>{t}</b><span>{d}</span></li>{/each}</ul>
<p class="dep">No todo está en todos los juegos: más abajo tienes la lista.</p>

<h2>Preguntas</h2>
<div class="preg">{#each PREG as [p, r]}<details class="nz"><summary>{p}</summary><p>{r}</p></details>{/each}</div>

<style>
  h2 { margin: 28px 0 10px; font: 400 24px var(--display); }
  .ej { background: var(--card); border: 1px solid var(--line); padding: 16px; margin-bottom: 10px; }
  h3 { margin: 0; font: 400 20px var(--display); color: var(--ink); }
  p { margin: 4px 0 12px; font-size: 14.5px; line-height: 1.45; color: var(--sub); }
  .ad { display: grid; gap: 10px; }
  @media (min-width: 640px) { .ad { grid-template-columns: 1fr 2fr; } }
  .ad > div { background: var(--card2); border: 2px solid var(--line); padding: 10px; }
  .ad > .tu { border-color: var(--red); }
  .et { font-weight: 700; font-size: 13.5px; color: var(--sub); }
  .tu .et { color: var(--red); }
  .eq { list-style: none; margin: 8px 0 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; }
  .eq li { display: grid; justify-items: center; text-align: center; font-size: 13.5px; }
  .eq img { image-rendering: pixelated; }
  .eq small { font-size: 12.5px; color: var(--sub); }
  .mas { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); }
  .mas li { display: grid; gap: 4px; align-content: start; background: var(--card); border: 1px solid var(--line); padding: 14px 16px; }
  .mas b { font: 400 18px var(--display); }
  .mas span { font-size: 14.5px; line-height: 1.45; color: var(--sub); }
  .dep { margin: 10px 0 0; }
  .preg { display: grid; gap: 8px; }
  .preg details { margin: 0; background: var(--card); border: 1px solid var(--line); }
  .preg p { margin: 0; padding: 0 16px 14px; }
</style>
