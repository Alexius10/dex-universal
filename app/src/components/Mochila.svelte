<script>
  import { untrack } from 'svelte';
  let { ix, mapa, mochila, guardar } = $props();
  const nombreObj = ind => ix.objetos.get(mapa.objetos[ind])?.nombre ?? `Objeto ${ind}`;
  let bols = $state(structuredClone(untrack(() => $state.snapshot(mochila))));
  let pestana = $state('objetos'), nuevo = $state(''), nuevoN = $state(1), error = $state(''), sucio = $state(false);
  const b = $derived(bols.find(x => x.id === pestana));
  const inv = new Map(Object.entries(mapa.objetos).map(([k, v]) => [v, Number(k)]));
  const opciones = $derived([...ix.objetos.values()].filter(o => inv.has(o.id) && mapa.bolsillos[inv.get(o.id)] === pestana).map(o => o.nombre).sort((a, c) => a.localeCompare(c, 'es')));
  const porNombre = new Map([...ix.objetos.values()].map(o => [o.nombre.toLowerCase(), o]));

  function anadir() {
    error = '';
    const o = porNombre.get(nuevo.trim().toLowerCase());
    if (!o || !inv.has(o.id)) return (error = `"${nuevo}" no es un objeto de este juego.`);
    const ind = inv.get(o.id);
    if (mapa.bolsillos[ind] !== pestana) return (error = `${o.nombre} va en otro bolsillo.`);
    const n = Number(nuevoN);
    if (!Number.isInteger(n) || n < 1 || n > b.max) return (error = `Cantidad entre 1 y ${b.max}.`);
    const ya = b.items.find(i => i.indice === ind);
    if (ya) ya.cantidad = Math.min(b.max, ya.cantidad + n);
    else if (b.items.length >= b.huecos) return (error = `Este bolsillo admite como máximo ${b.huecos} objetos distintos.`);
    else b.items.push({ indice: ind, cantidad: n });
    nuevo = ''; nuevoN = 1; sucio = true;
  }
  function aplicar() {
    error = '';
    for (const x of bols) for (const it of x.items) {
      const n = Number(it.cantidad);
      if (!Number.isInteger(n) || n < 1 || n > x.max) { pestana = x.id; return (error = `${x.nombre} · ${nombreObj(it.indice)}: cantidad entre 1 y ${x.max}.`); }
      it.cantidad = n;
    }
    guardar($state.snapshot(bols)); sucio = false;
  }
</script>

<article class="ficha">
  <header><h1>Mochila</h1><p class="sub">Los cambios se aplican a la partida al pulsar "Aplicar cambios" y se guardan al descargar el .sav.</p></header>
  <div class="pestanas" role="tablist">
    {#each bols as x}<button role="tab" aria-selected={pestana === x.id} class:on={pestana === x.id} onclick={() => { pestana = x.id; error = ''; }}>{x.nombre} <small>{x.items.length}</small></button>{/each}
  </div>
  <datalist id="dl-mochila">{#each opciones as o}<option value={o}></option>{/each}</datalist>
  <div class="filamov">
    <input list="dl-mochila" placeholder="Añadir objeto a {b.nombre}" aria-label="Objeto a añadir" bind:value={nuevo} onkeydown={e => { if (e.key === 'Enter') { e.preventDefault(); anadir(); } }} />
    <button type="button" onclick={anadir}>Añadir</button>
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#if b.max > 1}<label class="chk">Cantidad a añadir <input class="cant" type="number" inputmode="numeric" bind:value={nuevoN} /></label>{/if}
  <table class="movs">
    <tbody>
      {#each b.items as it, i (it.indice)}
        <tr><td>{nombreObj(it.indice)}</td>
          <td class="n">{#if b.max > 1}<input class="cant" type="number" inputmode="numeric" aria-label={`Cantidad de ${nombreObj(it.indice)}`} bind:value={it.cantidad} oninput={() => (sucio = true)} />{:else}1{/if}</td>
          <td class="n"><button class="peq" aria-label={`Quitar ${nombreObj(it.indice)}`} onclick={() => { b.items.splice(i, 1); sucio = true; }}>Quitar</button></td></tr>
      {:else}<tr><td class="sub">Vacío.</td></tr>{/each}
    </tbody>
  </table>
  <div class="acciones"><button class="prim" disabled={!sucio} onclick={aplicar}>Aplicar cambios</button></div>
</article>
