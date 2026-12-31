<script>
  // v1.46: qué se puede cambiar en cada juego (sacado de las secciones que ofrece la app con cada ROM)
  const NIVELES = [
    { t: 'Se puede cambiar casi todo', j: ['Oro', 'Plata', 'Cristal', 'Rubí', 'Zafiro', 'Esmeralda', 'Rojo Fuego', 'Verde Hoja'], x: 'Pokémon, ataques, entrenadores, salvajes, objetos, tiendas, regalos y MT. Además: juego al azar, dificultad, Nuzlocke, límite de nivel y mejoras como el Repelente infinito.' },
    { t: 'Se puede cambiar casi todo: 4.ª generación', j: ['Platino', 'Diamante', 'Perla', 'HeartGold', 'SoulSilver'], x: 'Pokémon, ataques, entrenadores, salvajes, evoluciones sin intercambio, iniciales, regalos, fósiles, objetos, tiendas, MT, combates fijos, errantes, intercambios y nombres. Además: juego al azar, dificultad, Hack rápido, Nuzlocke, límite de nivel y mejoras del juego (Botiquín, Recordador, MO sin enseñarlas, objetos de evento, mochila al empezar, IV y EV a la vista…). En Platino, HeartGold y SoulSilver: tutores y Frente Batalla. En Diamante y Perla: la Torre Batalla. En las parejas de versiones: los salvajes exclusivos de la otra.' },
    { t: 'Se puede cambiar casi todo: 5.ª generación', j: ['Negro', 'Blanco'], x: 'Pokémon, ataques, entrenadores con su clase y su forma de pensar, todos los salvajes, iniciales y regalos, combates fijos, legendarios, el errante, intercambios, nombres, objetos, tiendas, MT, evoluciones sin intercambio, los salvajes de la otra versión, juego al azar, dificultad, Nuzlocke, Resumen de jefes, Hack rápido, Metro Batalla, Bosque Blanco, Ciudad Negra y mejoras del juego (Botiquín, Recordador, MO sin enseñarlas, límite de nivel, objetos de evento, combates individuales, IV y EV a la vista…).' },
    { t: 'Se puede cambiar bastante', j: ['Negro 2', 'Blanco 2'], x: 'Pokémon, ataques, entrenadores con su clase y su forma de pensar (también los del modo Reto), todos los salvajes, apariciones masivas, Claros Ocultos, iniciales, regalos y fósiles, combates fijos, legendarios e intercambios, los exclusivos de la otra versión, nombres, objetos, tiendas, MT, tutores, evoluciones sin intercambio, juego al azar, dificultad, Nuzlocke, Resumen de jefes y mejoras del juego (límite de nivel, modo Reto desde el principio, combates individuales, MO sin enseñarlas…), Metro Batalla, PWT, Rascacielos Negro y Cavernogal Blanco, y Hack rápido.' },
    { t: 'Solo datos', j: ['Amarillo'], x: 'Pokémon, ataques y evoluciones sin intercambio.' },
  ];
</script>

<h2 class="ja-tit">Qué juegos sirven</h2>
<div class="ja">
  {#each NIVELES as n}<section><h3>{n.t}</h3><ul>{#each n.j as j}<li>{j}</li>{/each}</ul><p>{n.x}</p></section>{/each}
</div>
<p class="sub">Ediciones españolas. También se abren algunos hacks hechos sobre estos juegos, si conservan la estructura del original.</p>

<style>
  .ja-tit { margin: 28px 0 10px; font: 400 24px var(--display); }
  .ja { display: grid; gap: 10px; }
  section { background: var(--card); border: 1px solid var(--line); padding: 14px 16px; }
  h3 { margin: 0 0 8px; font: 400 19px var(--display); color: var(--ink); }
  ul { list-style: none; margin: 0 0 8px; padding: 0; display: flex; flex-wrap: wrap; gap: 6px; }
  li { background: var(--card2); border: 1px solid var(--line2); padding: 3px 9px; font-size: 14px; font-weight: 700; }
  p { margin: 0; font-size: 14.5px; line-height: 1.45; color: var(--sub); }
  .sub { margin-top: 10px; }
</style>
