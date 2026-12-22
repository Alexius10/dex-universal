<script>
  import { untrack } from 'svelte';
  import { autoguardar } from '../lib/autoguardar.svelte.js';
  let { ix, e, ap, guardar, cerrar, deshacerPaso = null } = $props();
  // Copia editable inicial (el editor se recrea con {#key} al cambiar de Pokémon)
  const ini = untrack(() => ap);
  const nom = id => ix.movimientos.get(id)?.nombre ?? id;
  let nivel = $state((ini.nivel ?? []).map(([lv, mv]) => ({ lv, txt: nom(mv) })));
  let listas = $state({
    maquinas: (ini.maquinas ?? []).map(nom), huevo: (ini.huevo ?? []).map(nom), tutor: (ini.tutor ?? []).map(nom),
  });
  let nuevo = $state({ maquinas: '', huevo: '', tutor: '' });
  let pestana = $state('nivel'), error = $state('');
  const porNombre = $derived(new Map([...ix.movimientos.values()].map(m => [m.nombre.toLowerCase(), m.id])));
  const opciones = $derived([...ix.movimientos.values()].map(m => m.nombre).sort((a, b) => a.localeCompare(b, 'es')));
  const resolverId = txt => porNombre.get((txt ?? '').trim().toLowerCase());
  const METODOS = [['nivel', 'Nivel'], ['maquinas', 'Máquinas'], ['huevo', 'Huevo'], ['tutor', 'Tutor']];

  function anadir(k) {
    const id = resolverId(nuevo[k]);
    if (!id) return (error = `"${nuevo[k]}" no es un movimiento de este juego.`);
    error = '';
    if (!listas[k].some(t => resolverId(t) === id)) listas[k] = [...listas[k], nom(id)];
    nuevo[k] = '';
  }
  function enviar() {
    const out = { nivel: [], maquinas: [], huevo: [], tutor: [] };
    for (const [i, f] of nivel.entries()) {
      if (!(f.txt ?? '').trim()) continue; // fila recién añadida, sin escribir aún
      const lv = Number(f.lv), id = resolverId(f.txt);
      if (!Number.isInteger(lv) || lv < 0 || lv > 100) return `Fila ${i + 1}: el nivel debe ser un entero entre 0 y 100 (0 = al evolucionar).`;
      if (!id) return `Fila ${i + 1}: "${f.txt}" no es un movimiento de este juego.`;
      out.nivel.push([lv, id]);
    }
    out.nivel.sort((a, b) => a[0] - b[0]);
    for (const k of ['maquinas', 'huevo', 'tutor']) {
      out[k] = [...new Set(listas[k].map(resolverId).filter(Boolean))].sort();
    }
    return guardar(out);
  }
  const auto = autoguardar({ firma: () => JSON.stringify([nivel.filter(x => (x.txt ?? '').trim()), listas]), guardar: enviar, deshacer: deshacerPaso, titulo: () => e.nombre });
</script>

<form class="editor" novalidate use:auto.nodo>
  <datalist id="dl-movs">{#each opciones as o}<option value={o}></option>{/each}</datalist>
  {#if ap.heredado}<p class="sub">Ahora usa los movimientos de su forma base; si cambias algo tendrá su propia lista.</p>{/if}
  <div class="pestanas" role="tablist">
    {#each METODOS as [k, t]}<button type="button" role="tab" aria-selected={pestana === k} class:on={pestana === k} onclick={() => (pestana = k)}>{t} <small>{k === 'nivel' ? nivel.length : listas[k].length}</small></button>{/each}
  </div>
  {#if pestana === 'nivel'}
    {#each nivel as f, i}
      <div class="filamov">
        <input type="number" inputmode="numeric" aria-label="Nivel" bind:value={f.lv} />
        <input list="dl-movs" aria-label="Movimiento" bind:value={f.txt} />
        <button type="button" class="quitar" aria-label="Quitar" onclick={() => (nivel = nivel.filter((_, j) => j !== i))}>×</button>
      </div>
    {/each}
    <div class="acciones"><button type="button" onclick={() => (nivel = [...nivel, { lv: nivel.at(-1)?.lv ?? 1, txt: '' }])}>Añadir fila</button></div>
    <p class="sub">Nivel 0 = se aprende al evolucionar. En el juego quedan ordenados por nivel.</p>
  {:else}
    <div class="chips">
      {#each listas[pestana] as t, i}<span class="chip">{t}<button type="button" aria-label={`Quitar ${t}`} onclick={() => (listas[pestana] = listas[pestana].filter((_, j) => j !== i))}>×</button></span>
      {:else}<span class="sub">Ninguno.</span>{/each}
    </div>
    <div class="filamov">
      <input list="dl-movs" placeholder="Escribe un movimiento" aria-label="Movimiento a añadir" bind:value={nuevo[pestana]}
        onkeydown={ev => { if (ev.key === 'Enter') { ev.preventDefault(); anadir(pestana); } }} />
      <button type="button" onclick={() => anadir(pestana)}>Añadir</button>
    </div>
  {/if}
  {#if error || auto.error}<p class="error" role="alert">{error || `${auto.error} No se guarda hasta que lo corrijas.`}</p>{/if}
  <div class="acciones"><button type="button" class="prim" onclick={cerrar}>Listo</button></div>
</form>
