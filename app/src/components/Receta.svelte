<script>
  import { GRUPOS_LEG } from '../lib/dificultad.js';
  // Receta del hack (v0.83): las capas que se aplican siempre en el mismo orden desde el juego original, y los
  // cambios a mano, que van encima. Desde aquí se abre cada herramienta o se quita su capa.
  import { monsFrente } from '../lib/rom/frente4.js';
  import { avisar } from '../lib/dialogo.svelte.js';
  let { ed, hack, abrir, disponibles, manuales, nMejoras } = $props();

  const r = $derived(hack.hijo.receta ?? {});
  const cifras = $derived.by(() => { hack.hijo; return ed.resumenReceta(); });
  let ocupado = $state(false);
  const nom = { normal: 'Normal', dificil: 'Difícil', muy_dificil: 'Muy difícil', personal: 'Personalizado' };
  const pl = (n, a, b) => `${n} ${n === 1 ? a : b}`;

  const capas = $derived([
    { k: 'regulacion', ir: 'actualizar', t: 'Regulación actual', vacia: 'Movimientos y Pokémon como en los juegos recientes.',
      on: !!r.regulacion, estado: r.regulacion ? 'Activa' : '',
      d: r.regulacion ? [cifras.regulacion?.movimientos != null && pl(cifras.regulacion.movimientos, 'movimiento', 'movimientos'), cifras.regulacion?.especies != null && pl(cifras.regulacion.especies, 'Pokémon', 'Pokémon')].filter(Boolean).join(' · ') || [r.regulacion.movs && 'Movimientos', r.regulacion.esp && 'Pokémon'].filter(Boolean).join(' y ') : '' },
    { k: 'aleatorio', ir: 'aleatorio', t: 'Aleatorio', vacia: 'Salvajes, entrenadores, iniciales, objetos, habilidades y movimientos.',
      on: !!r.aleatorio, estado: r.aleatorio ? 'Activo' : '',
      d: r.aleatorio ? `${[r.aleatorio.salv && `salvajes${(r.aleatorio.modoSalv === 'global' ? ' (global 1 a 1)' : r.aleatorio.modoSalv === 'hueco' ? ' (todo al azar)' : '')}${r.aleatorio.variedad ? ', con más variedad entre rutas' : ''}${r.aleatorio.todos ? ', todos conseguibles' : ''}`, r.aleatorio.ent && (r.aleatorio.libre ? 'entrenadores (todo al azar)' : 'entrenadores'), r.aleatorio.reg && `iniciales y regalos${(r.aleatorio.modoIni === 'tres_fases' ? ' (que evolucionen dos veces)' : r.aleatorio.modoIni === 'trio' ? ' (Planta, Fuego y Agua)' : r.aleatorio.modoIni === 'libre' ? ' (todo al azar)' : '')}`, r.aleatorio.enc && 'combates fijos, Casino e intercambios', r.aleatorio.mts && `qué enseña cada MT${r.aleatorio.mts === 'libre' ? ' (cualquier movimiento)' : ''}`, r.aleatorio.suelo && 'objetos del suelo', r.aleatorio.tiendas && `tiendas${r.aleatorio.tiendas === 'libre' ? ' (cualquiera)' : ''}`, r.aleatorio.hab && 'habilidades', r.aleatorio.movs && 'movimientos que aprenden', r.aleatorio.leg?.length && `con ${r.aleatorio.leg.map(k => GRUPOS_LEG[k]?.nombre.toLowerCase()).join(', ')}`].filter(Boolean).join(', ').replace(/^./, c => c.toUpperCase())}. Semilla ${r.aleatorio.semilla}.` : '' },
    { k: 'evo', ir: 'evoluciones', t: 'Evoluciones', vacia: 'Quita las evoluciones por intercambio.',
      on: !!r.evo, estado: r.evo ? 'Activa' : '',
      d: r.evo ? [(r.evo === true || r.evo.auto) && 'Sin intercambio: a nivel o con piedra', r.evo.cambios?.length && pl(r.evo.cambios.length, 'evolución elegida a mano', 'evoluciones elegidas a mano'), cifras.evo && pl(cifras.evo.especies, 'Pokémon cambiado', 'Pokémon cambiados')].filter(Boolean).join(' · ') : '' },
    { k: 'dificultad', ir: 'dificultad', t: 'Dificultad', vacia: 'Sube niveles y refuerza a los jefes.',
      on: !!r.dificultad, estado: r.dificultad ? (r.dificultad.nombre ?? nom[r.dificultad.perfil] ?? 'Personalizada') : '',
      d: r.dificultad ? [r.dificultad.porcentaje ? `Niveles +${r.dificultad.porcentaje} %` : 'Mismos niveles', r.dificultad.modo === 'tramos' ? 'jefes por tramos' : r.dificultad.modo === 'sencillo' ? 'refuerzo sencillo de jefes' : 'jefes sin reforzar', cifras.dificultad && pl(cifras.dificultad.entrenadores, 'entrenador cambiado', 'entrenadores cambiados')].filter(Boolean).join(' · ') : '' },
    // v1.36: va con la división física/especial (no es una capa que se quite aquí: se quita en Físico/Especial)
    ...(cifras.ajuste ? [{ k: 'ajuste', ir: 'categorias', t: 'Ataques según Físico/Especial', vacia: '', fija: true, on: true, estado: 'Con la división',
      d: [cifras.ajuste.entrenadores && pl(cifras.ajuste.entrenadores, 'entrenador', 'entrenadores'), cifras.ajuste.frente && pl(cifras.ajuste.frente, monsFrente(hack.base.manifiesto.juego_base), monsFrente(hack.base.manifiesto.juego_base))].filter(Boolean).join(' · ') }] : []),
  ].filter(c => disponibles.includes(c.ir)));

  async function quitar(c) {
    ocupado = true;
    try {
      const extra = c.k === 'dificultad' ? { reglas: { jefes_cristal: null }, fragua: { dificultad: null, difCfg: null } } : {};
      await ed.fijarReceta({ [c.k]: null }, { ...extra, preguntar: false });
      avisar(`${c.t}: quitado de la receta`, { deshacer: () => ed.deshacer() });
    } finally { ocupado = false; }
  }
</script>

<p class="sub">La receta son los cambios automáticos de tu hack. Se aplican siempre en este orden, desde el juego original. Si cambias un paso, los de después se recalculan solos. Tus cambios a mano van encima y mandan siempre.</p>
<ol class="receta">
  {#each capas as c, i (c.k)}
    <li class:on={c.on}>
      <span class="num">{i + 1}</span>
      <div class="txt">
        <b>{c.t}{#if c.on}<span class="est">{c.estado}</span>{/if}</b>
        <small>{c.on ? c.d : c.vacia}</small>
      </div>
      <div class="acc">
        <button class="sec" onclick={() => abrir(c.ir)}>{c.on ? 'Cambiar' : 'Añadir'}</button>
        {#if c.on && !c.fija}<button class="enlace" disabled={ocupado} onclick={() => quitar(c)}>Quitar</button>{/if}
      </div>
    </li>
  {/each}
  {#if disponibles.includes('nivel')}
    <li class:on={nMejoras > 0}>
      <span class="num">{capas.length + 1}</span>
      <div class="txt"><b>Mejoras del juego{#if nMejoras}<span class="est">{pl(nMejoras, 'activa', 'activas')}</span>{/if}</b><small>Límite de nivel, Repelente y Botiquín en la mochila, correr con B…</small></div>
      <div class="acc"><button class="sec" onclick={() => abrir('nivel')}>{nMejoras ? 'Cambiar' : 'Añadir'}</button></div>
    </li>
  {/if}
</ol>
<button class="mano" onclick={() => abrir('cambios')}>
  <span class="txt"><b>Tus cambios a mano<span class="est">{manuales.n}</span></b><small>{manuales.n ? `Van encima de la receta y mandan siempre: ${manuales.texto}.` : 'Lo que cambies uno a uno (un Pokémon, un entrenador, una zona…) irá aquí.'}</small></span>
  <span class="ir">Ver y quitar</span>
</button>
<p class="nota">Nuzlocke, En bloque y Sustituir cambian los datos directamente: cuentan como cambios a mano.</p>

<style>
  .receta { list-style: none; padding: 0; margin: 10px 0; display: grid; gap: 8px; }
  .receta li { display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; align-items: start; padding: 12px; border: 1px solid var(--line); border-radius: 14px; background: var(--card); }
  .receta li.on { border-color: var(--red); }
  .num { width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center; font-weight: 700; font-size: 14px; background: var(--card2); color: var(--sub); }
  .on .num { background: var(--red); color: var(--sobre-acento); }
  .txt { display: grid; gap: 3px; min-width: 0; }
  .txt small { color: var(--sub); font-size: 13px; line-height: 1.35; }
  .est { margin-left: 8px; font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--card2); color: var(--ink); }
  .acc { grid-column: 2; display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
  .acc .sec { min-height: 40px; padding: 0 14px; border-radius: 12px; border: 1.5px solid var(--line2); background: var(--card); color: var(--ink); font: 600 14px var(--texto); cursor: pointer; }
  .mano { width: 100%; text-align: left; display: flex; gap: 10px; align-items: center; padding: 12px; border: 1px dashed var(--line2); border-radius: 14px; background: none; color: var(--ink); font: inherit; cursor: pointer; min-height: 56px; }
  .mano .txt { flex: 1; }
  .mano .ir { color: var(--red); font-weight: 600; font-size: 14px; }
  @media (min-width: 700px) { .receta li { grid-template-columns: auto 1fr auto; } .acc { grid-column: 3; } }
</style>
