<script>
  // Gráfica de dificultad (v0.74): nivel máximo de cada jefe en orden de partida, el del juego original
  // y, si el límite de nivel está activo, el tope al llegar. Una sola escala (niveles).
  let { puntos } = $props(); // [{ nombre, lugar, hack, orig, tope }]
  let ancho = $state(600), sel = $state(null), tabla = $state(false);
  const alto = 230, m = { i: 34, d: 12, s: 12, b: 26 };
  const hayTope = $derived(puntos.some(p => p.tope != null));
  const hayCambio = $derived(puntos.some(p => p.orig != null && p.orig !== p.hack));
  const yMax = $derived(Math.max(10, Math.ceil(Math.max(...puntos.flatMap(p => [p.hack, p.orig ?? 0, p.tope ?? 0])) / 10) * 10));
  const x = i => m.i + (puntos.length < 2 ? 0 : (i * (ancho - m.i - m.d)) / (puntos.length - 1));
  const y = v => m.s + (1 - v / yMax) * (alto - m.s - m.b);
  const linea = (k, escalon = false) => {
    let d = '', prev = null;
    puntos.forEach((p, i) => {
      const v = p[k];
      if (v == null) { prev = null; return; }
      if (prev == null) d += `M${x(i)},${y(v)}`;
      else d += escalon ? `H${x(i)}V${y(v)}` : `L${x(i)},${y(v)}`;
      prev = v;
    });
    return d;
  };
  const marcas = $derived(Array.from({ length: yMax / 10 + 1 }, (_, i) => i * 10));
  const paso = $derived(puntos.length < 2 ? ancho : (ancho - m.i - m.d) / (puntos.length - 1));
  const p = $derived(sel != null ? puntos[sel] : null);
  function elegir(e) {
    const r = e.currentTarget.getBoundingClientRect();
    const i = Math.round((e.clientX - r.left - m.i) / (paso || 1));
    sel = Math.max(0, Math.min(puntos.length - 1, i));
  }
</script>

<figure class="graf">
  <figcaption>
    <b>Nivel de los jefes a lo largo de la partida</b>
    <span class="ley">
      <span><i class="l hack"></i>Tu hack</span>
      {#if hayCambio}<span><i class="l orig"></i>Juego original</span>{/if}
      {#if hayTope}<span><i class="l tope"></i>Tope de nivel</span>{/if}
    </span>
  </figcaption>
  {#if tabla}
    <div class="tabla"><table>
      <thead><tr><th>Combate</th><th>Tu hack</th>{#if hayCambio}<th>Original</th>{/if}{#if hayTope}<th>Tope</th>{/if}</tr></thead>
      <tbody>{#each puntos as q, i (i)}<tr><td>{q.nombre}<small>{q.lugar}</small></td><td>{q.hack}</td>{#if hayCambio}<td>{q.orig ?? '—'}</td>{/if}{#if hayTope}<td>{q.tope ?? '—'}</td>{/if}</tr>{/each}</tbody>
    </table></div>
  {:else}
  <div class="lienzo" role="presentation" bind:clientWidth={ancho} onpointermove={elegir} onpointerdown={elegir} onpointerleave={e => { if (e.pointerType === 'mouse') sel = null; }}>
    <svg width={ancho} height={alto} role="img" aria-label="Gráfica del nivel máximo de {puntos.length} jefes en orden de partida. Usa «Ver como tabla» para leer los valores.">
      {#each marcas as v (v)}
        <line class="rej" x1={m.i} x2={ancho - m.d} y1={y(v)} y2={y(v)} />
        <text class="eje" x={m.i - 8} y={y(v) + 4} text-anchor="end">{v}</text>
      {/each}
      <text class="eje" x={m.i} y={alto - 6}>Primer jefe</text>
      <text class="eje" x={ancho - m.d} y={alto - 6} text-anchor="end">Último</text>
      {#if p}<line class="cruz" x1={x(sel)} x2={x(sel)} y1={m.s} y2={alto - m.b} />{/if}
      {#if hayTope}<path class="s tope" d={linea('tope', true)} />{/if}
      {#if hayCambio}<path class="s orig" d={linea('orig')} />{/if}
      <path class="s hack" d={linea('hack')} />
      {#each puntos as q, i (i)}<circle class="pt" class:on={sel === i} cx={x(i)} cy={y(q.hack)} r={sel === i ? 5.5 : 4} />{/each}
    </svg>
  </div>
  <div class="det" role="status">
    {#if p}
      <span class="det-n"><b>{p.nombre}</b><small>{p.lugar}</small></span>
      <span><i class="l hack"></i>Tu hack <b>{p.hack}</b></span>
      {#if hayCambio}<span><i class="l orig"></i>Original <b>{p.orig ?? '—'}</b></span>{/if}
      {#if hayTope && p.tope != null}<span><i class="l tope"></i>Tope <b>{p.tope}</b></span>{/if}
    {:else}<small>Pasa el ratón o toca la gráfica para ver cada combate.</small>{/if}
  </div>
  {/if}
  <button class="ver" onclick={() => { tabla = !tabla; sel = null; }}>{tabla ? 'Ver como gráfica' : 'Ver como tabla'}</button>
</figure>

<style>
  .graf { --c-hack: var(--red); --c-orig: var(--sub); --c-tope: #2563eb; margin: 10px 0 14px; background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 14px 14px 8px; }
  :global(:root[data-theme=dark]) .graf { --c-tope: #5b9af5; }
  figcaption { display: flex; flex-wrap: wrap; gap: 6px 14px; align-items: baseline; justify-content: space-between; margin-bottom: 6px; }
  figcaption > b { font: 700 16px var(--display); }
  .ley { display: flex; flex-wrap: wrap; gap: 12px; font-size: 13px; color: var(--sub); }
  .ley span { display: inline-flex; align-items: center; gap: 6px; }
  .l { display: inline-block; width: 16px; height: 0; border-top: 2px solid var(--c-hack); }
  .l.orig { border-top: 2px dashed var(--c-orig); }
  .l.tope { border-color: var(--c-tope); }
  .lienzo { position: relative; touch-action: pan-y; cursor: crosshair; }
  svg { display: block; overflow: visible; }
  .rej { stroke: var(--line); stroke-width: 1; }
  .eje { fill: var(--sub); font-size: 11.5px; font-family: var(--texto); }
  .s { fill: none; stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
  .s.hack { stroke: var(--c-hack); }
  .s.orig { stroke: var(--c-orig); stroke-dasharray: 5 4; stroke-width: 1.6; }
  .s.tope { stroke: var(--c-tope); }
  .pt { fill: var(--c-hack); stroke: var(--card); stroke-width: 2; }
  .cruz { stroke: var(--sub); stroke-width: 1; stroke-dasharray: 2 3; }
  .det { min-height: 44px; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; padding: 8px 2px 2px; border-top: 1px solid var(--line); margin-top: 4px; font-size: 13.5px; }
  .det span { display: inline-flex; align-items: center; gap: 6px; }
  .det-n { flex-basis: 100%; gap: 8px !important; }
  .det small, :global(.gd) small { color: var(--sub); font-size: 13px; }
  .ver { background: none; border: 0; color: var(--red); font: 700 13.5px var(--texto); min-height: 36px; padding: 0; cursor: pointer; }
  .tabla { max-height: 320px; overflow: auto; }
  table { width: 100%; border-collapse: collapse; font-size: 14px; }
  th { text-align: left; color: var(--sub); font-weight: 600; position: sticky; top: 0; background: var(--card); padding: 6px 4px; }
  td { padding: 6px 4px; border-top: 1px solid var(--line); font-variant-numeric: tabular-nums; }
  td small { display: block; color: var(--sub); font-size: 12px; }
</style>
