<script>
  import Objeto from './Objeto.svelte'; // v1.48
  // Resumen de jefes (v0.69, Cristal; v0.98, Rojo Fuego): todos los jefes en orden de partida para revisar el equilibrio de un vistazo.
  import Sprite from './Sprite.svelte';
  import { sprites } from '../lib/sprites.svelte.js';
  import { resumenJefes, inicialRival } from '../lib/jefes.js';
  import { tramosDe } from '../lib/dificultad.js';
  import GraficaDificultad from './GraficaDificultad.svelte';
  let { ix, irA, base = null } = $props();

  let variante = $state(1);
  const TRAMOS = $derived(tramosDe(ix.p.manifiesto?.juego_base));
  const lista = $derived(resumenJefes(ix.p, variante));
  const esp = $derived(new Map(ix.p.especies.map(e => [e.id, e])));
  const nom = $derived(new Map([...ix.p.movimientos, ...(ix.p.objetos ?? [])].map(x => [x.id, x.nombre])));
  const conSprites = $derived(!!(sprites.conjunto || sprites.web));
  const limite = $derived(!!(ix.reglas.parches_cristal?.limite || ix.reglas.parches_gba?.limite));
  const maxNv = t => Math.max(...t.equipo.map(m => m.nivel));
  const puntos = $derived(lista.flatMap(b => b.entrenadores.map(({ t, tope }) => {
    const o = base?.get(t.id);
    return { nombre: t.nombre, lugar: b.lugar, hack: maxNv(t), orig: o?.equipo?.length ? maxNv(o) : null, tope };
  })));
  const inicialNombre = v => esp.get(inicialRival(ix.p, v))?.nombre ?? `Variante ${v}`;
</script>

<p class="sub">Los jefes en el orden habitual de la partida, con su equipo{limite ? ' y el tope de nivel que tienes al llegar' : ''}. Para cambiar uno, pulsa «Editar».</p>

<div class="var" role="radiogroup" aria-label="Inicial con el que sale el rival">
  <span>Rival con</span>
  {#each [1, 2, 3] as v (v)}
    <button role="radio" aria-checked={variante === v} class:on={variante === v} onclick={() => (variante = v)}>{inicialNombre(v)}</button>
  {/each}
</div>

{#if puntos.length > 1}<GraficaDificultad {puntos} />{/if}

{#each lista as b (b.lugar)}
  <h3 class="lugar">{b.lugar}</h3>
  {#each b.entrenadores as { t, tramo, tope } (t.id)}
    <article class="jefe">
      <header>
        <div><b>{t.nombre}</b>
          <small>{t.equipo.length} Pokémon · nivel máximo {maxNv(t)}{tramo != null ? ` · ${TRAMOS[tramo]}` : ''}</small></div>
        {#if tope != null}<span class="tope" class:alto={maxNv(t) > tope + 5} title="Tope del límite de nivel al llegar">Tope {tope}</span>{/if}
        <button class="editar" onclick={() => irA('entrenadores', t.nombre)}>Editar</button>
      </header>
      <ul>
        {#each t.equipo as m, i (i)}
          {@const e = esp.get(m.especie)}
          <li>
            {#if conSprites}<Sprite id={m.especie} numero={e?.numero} tam={36} />{/if}
            <div class="pk">
              <span class="n"><b>{e?.nombre ?? m.especie}</b> Nv {m.nivel}{#if m.objeto}<em>&nbsp;· <Objeto {ix} id={m.objeto} tam={24} /> {nom.get(m.objeto) ?? m.objeto}</em>{/if}</span>
              <span class="mv">{t.con_movimientos && m.movimientos?.length ? m.movimientos.filter(Boolean).map(x => nom.get(x) ?? x).join(' · ') : 'Movimientos por nivel'}</span>
            </div>
          </li>
        {/each}
      </ul>
    </article>
  {/each}
{/each}

<style>
  .var { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; margin: 8px 0 4px; }
  .var span { color: var(--sub); font-size: 13.5px; }
  .var button { padding: 8px 12px; border-radius: 999px; border: 1.5px solid var(--line); background: var(--card); color: var(--ink); font-weight: 600; cursor: pointer; min-height: 38px; }
  .var button.on { border-color: var(--red); background: var(--hundido); }
  .lugar { font: 700 15px var(--display); margin: 16px 0 6px; color: var(--sub); }
  .jefe { border: 1px solid var(--line); border-radius: 14px; background: var(--card); padding: 10px 12px; margin: 0 0 8px; }
  .jefe header { display: flex; gap: 8px; align-items: center; }
  .jefe header > div { flex: 1; display: grid; gap: 2px; min-width: 0; }
  .jefe header small { color: var(--sub); font-size: 12.5px; }
  .tope { font-size: 12.5px; font-weight: 700; padding: 4px 8px; border-radius: 999px; background: var(--hundido); white-space: nowrap; }
  .tope.alto { color: var(--warn); }
  .editar { padding: 6px 12px; border-radius: 10px; border: 1px solid var(--line2); background: var(--card); color: var(--ink); font-weight: 600; cursor: pointer; min-height: 36px; }
  .jefe ul { list-style: none; margin: 8px 0 0; padding: 0; display: grid; gap: 6px; }
  .jefe li { display: flex; gap: 8px; align-items: center; }
  .pk { display: grid; min-width: 0; }
  .pk .n { font-size: 14px; }
  .pk em { font-style: normal; color: var(--sub); }
  .pk .mv { font-size: 12.5px; color: var(--sub); }
  @media (min-width: 900px) { .jefe ul { grid-template-columns: 1fr 1fr; } }
</style>
