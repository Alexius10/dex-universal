<script>
  // Editor de los Pokémon salvajes de una zona (Crear hack)
  let { z, ix, guardar, cerrar } = $props();

  const copia = $state.snapshot(z);
  const elegibles = ix.p.especies.filter(e => e.indice_juego != null || !e.forma_de || e.indice_forma);
  const nomEsp = new Map(ix.p.especies.map(e => [e.id, e.nombre]));
  const idEsp = new Map(elegibles.map(e => [e.nombre.toLowerCase(), e.id]));
  const uid = Math.random().toString(36).slice(2);

  let met = $state(0), error = $state(''), guardando = $state(false);
  // Texto visible y niveles de cada ranura, por forma de encuentro
  let filas = $state(copia.metodos.map(m => m.ranuras.map(r => ({ esp: r.especie ? nomEsp.get(r.especie) ?? r.especie : '', min: r.nivel_min, max: r.nivel_max }))));
  const m = $derived(copia.metodos[met]);
  const comunes = $derived(m.grupo_niveles ? copia.metodos.filter(x => x.grupo_niveles === m.grupo_niveles).length > 1 : false);

  // Los niveles de hierba de HeartGold/SoulSilver son comunes a mañana, día y noche
  function nivel(j, v) {
    const n = Number(v);
    filas[met][j].min = n;
    if (m.nivel_unico) filas[met][j].max = n;
    if (m.grupo_niveles) copia.metodos.forEach((x, k) => { if (k !== met && x.grupo_niveles === m.grupo_niveles) { filas[k][j].min = n; filas[k][j].max = n; } });
  }
  function rellenar() {
    const s = filas[met][0].esp;
    filas[met].forEach(f => (f.esp = s));
  }

  async function enviar(ev) {
    ev.preventDefault(); error = '';
    const metodos = [];
    for (let k = 0; k < copia.metodos.length; k++) {
      const mm = copia.metodos[k];
      const ranuras = [];
      for (let j = 0; j < mm.ranuras.length; j++) {
        const f = filas[k][j], r = mm.ranuras[j];
        const t = f.esp.trim();
        const e = t ? idEsp.get(t.toLowerCase()) ?? (nomEsp.get(r.especie) === t ? r.especie : null) : null;
        if (t && !e) { met = k; return (error = `${mm.nombre}, ranura ${j + 1}: «${t}» no existe en este juego.`); }
        if (!e && r.especie) { met = k; return (error = `${mm.nombre}, ranura ${j + 1}: elige un Pokémon (las ranuras no pueden quedar vacías).`); }
        const min = Number(f.min), max = Number(f.max);
        if (e && !(Number.isInteger(min) && Number.isInteger(max) && min >= 1 && max <= 100 && min <= max)) { met = k; return (error = `${mm.nombre}, ranura ${j + 1}: niveles entre 1 y 100, el mínimo no mayor que el máximo.`); }
        ranuras.push({ ...r, especie: e, nivel_min: min, nivel_max: max, crudo: e === r.especie ? r.crudo : { forma: 0 } });
      }
      metodos.push({ ...mm, ranuras });
    }
    guardando = true;
    try { await guardar({ ...copia, metodos }); cerrar(); } catch (e) { error = e.message; }
    guardando = false;
  }
</script>

<form class="zona" onsubmit={enviar}>
  <datalist id="espz-{uid}">{#each elegibles as e}<option value={e.nombre}></option>{/each}</datalist>
  {#if z.descripcion}<p class="nota">{z.descripcion}</p>{/if}
  {#if copia.metodos.length > 1}
    <label class="met">Forma de encuentro
      <select bind:value={met} aria-label="Forma de encuentro">{#each copia.metodos as x, k}<option value={k}>{x.nombre}</option>{/each}</select>
    </label>
  {:else}<p class="sub">{m.nombre}</p>{/if}
  {#if m.sin_nivel}<p class="nota">Estos Pokémon sustituyen a las ranuras 3 y 4 de «Hierba» en esa franja del día y usan sus niveles; los niveles se cambian allí.</p>{/if}
  {#if m.hueco_hora != null}<p class="nota">Este Pokémon sale solo {m.clave.includes('_noche_') ? 'de noche' : 'de día'}; la otra franja se edita en su propia forma de encuentro.{#if m.nombre.includes('compartido')}{' '}Esta ranura la usa también otra zona de pesca: el cambio afecta a las dos.{/if}</p>{/if}
  {#if comunes}<p class="nota">En este juego los niveles de la hierba son los mismos por la mañana, de día y de noche: al cambiar uno cambia en las tres.</p>{/if}
  <table>
    <thead><tr><th>%</th><th>Pokémon</th>{#if m.sin_nivel}{:else if m.nivel_unico}<th>Nivel</th>{:else}<th>Mín.</th><th>Máx.</th>{/if}</tr></thead>
    <tbody>
      {#each m.ranuras as r, j (met + '-' + j)}
        <tr>
          <td class="p">{r.prob}</td>
          <td><input list="espz-{uid}" bind:value={filas[met][j].esp} aria-label="Pokémon de la ranura {j + 1}" /></td>
          {#if m.sin_nivel}
          {:else if m.nivel_unico}
            <td><input type="number" min="1" max="100" value={filas[met][j].min} oninput={e => nivel(j, e.currentTarget.value)} aria-label="Nivel de la ranura {j + 1}" /></td>
          {:else}
            <td><input type="number" min="1" max="100" bind:value={filas[met][j].min} aria-label="Nivel mínimo de la ranura {j + 1}" /></td>
            <td><input type="number" min="1" max="100" bind:value={filas[met][j].max} aria-label="Nivel máximo de la ranura {j + 1}" /></td>
          {/if}
        </tr>
      {/each}
    </tbody>
  </table>
  {#if error}<p class="error">{error}</p>{/if}
  <div class="acciones">
    <button type="button" onclick={rellenar}>Poner el primero en todas</button>
    <button type="button" onclick={cerrar}>Cancelar</button>
    <button class="prim" disabled={guardando}>Guardar zona</button>
  </div>
</form>

<style>
  .zona { padding: 10px 0 4px; display: grid; gap: 10px; }
  .met { display: grid; gap: 3px; font-size: 13px; color: var(--muted, #666); }
  select, input { padding: 7px; border: 1px solid var(--line2); border-radius: 10px; font: inherit; color: var(--ink); background: var(--card2); min-height: 42px; min-width: 0; width: 100%; box-sizing: border-box; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; }
  th { font-size: 12px; font-weight: 600; color: var(--muted, #777); text-align: left; padding: 0 4px 4px; }
  th:first-child { width: 34px; }
  th:nth-child(n + 3) { width: 64px; }
  td { padding: 2px 4px; }
  .p { font-size: 13px; color: var(--muted, #777); text-align: right; }
</style>
