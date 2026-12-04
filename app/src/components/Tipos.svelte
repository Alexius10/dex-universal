<script>
  import TipoBadge from './TipoBadge.svelte';
  import { colorTipo, textoTipo, perfilDefensivo, fmtMult, multiplicador } from '../lib/ui.js';
  let { ix, ed, sel = $bindable(['', '']) } = $props();
  const CICLO = [1, 2, 0.5, 0];
  const siguiente = m => CICLO[(CICLO.indexOf(m) + 1) % CICLO.length] ?? 1;
  const tipos = $derived(ix.p.tipos);
  const defensores = $derived(sel.filter(Boolean));
  const perfil = $derived(defensores.length ? perfilDefensivo(ix, defensores) : []);
  const clase = m => (m === 0 ? 'c0' : m > 1 ? 'c2' : m < 1 ? 'c5' : '');
</script>
<section>
  <h2>Calculadora defensiva</h2>
  <div class="filtros">
    <select bind:value={sel[0]} aria-label="Primer tipo"><option value="">Tipo 1</option>{#each tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select>
    <select bind:value={sel[1]} aria-label="Segundo tipo"><option value="">Tipo 2 (opcional)</option>{#each tipos as t}<option value={t.id}>{t.nombre}</option>{/each}</select>
  </div>
  {#if defensores.length}
    {#each perfil as [m, ts]}<div class="mult"><span class="x" class:malo={m > 1}>{fmtMult(m)}</span><span class="tipos">{#each ts as t}<TipoBadge {ix} id={t} peque />{/each}</span></div>
    {:else}<p class="sub">Sin modificadores.</p>{/each}
  {:else}<p class="sub">Elige uno o dos tipos para ver sus debilidades y resistencias.</p>{/if}
</section>
<section>
  <h2>Tabla de tipos</h2>
  <p class="sub">Filas: tipo atacante. Columnas: tipo defensor.{#if ed.activo}{" "}Toca una celda para cambiarla (1 → 2 → ½ → 0). Las celdas con borde están modificadas.{/if}</p>
  <div class="scroll">
    <table class="matriz">
      <thead><tr><th class="esq">Atq. \ Def.</th>{#each tipos as d}<th class="vert" style:background={colorTipo(d.id)} style:color={textoTipo(d.id)} title={d.nombre}><span>{d.nombre.slice(0, 3)}</span></th>{/each}</tr></thead>
      <tbody>
        {#each tipos as a}
          <tr><th class="fila" style:background={colorTipo(a.id)} style:color={textoTipo(a.id)}>{a.nombre}</th>
            {#each tipos as d}{@const m = multiplicador(ix.tabla, a.id, [d.id])}<td class={clase(m)} class:modc={ed.activo && ed.celdaModificada(a.id, d.id)} class:editable={ed.activo} onclick={() => ed.activo && ed.celda(a.id, d.id, siguiente(m))} title={ed.activo ? `${a.nombre} → ${d.nombre}` : undefined}>{m === 1 ? '' : fmtMult(m).slice(1)}</td>{/each}</tr>
        {/each}
      </tbody>
    </table>
  </div>
</section>
