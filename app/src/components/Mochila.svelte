<script>
  import Objeto from './Objeto.svelte'; // v1.48
  import ElegirObjeto from './ElegirObjeto.svelte'; // v1.48
  import { untrack } from 'svelte';
  let { ix, mapa, mochila, maxObjeto = 638, sinObjetos = [], bolsilloDe = null, guardar } = $props();
  const nombreObj = ind => ix.objetos.get(mapa.objetos[ind])?.nombre ?? `Objeto ${ind}`;
  let bols = $state(structuredClone(untrack(() => $state.snapshot(mochila))));
  let pestana = $state('objetos'), nuevo = $state(''), nuevoN = $state(1), error = $state(''), sucio = $state(false);
  const b = $derived(bols.find(x => x.id === pestana));
  const inv = new Map(Object.entries(mapa.objetos).map(([k, v]) => [v, Number(k)]));
  const bolsilloEn = ind => bolsilloDe?.(ind) ?? mapa.bolsillos[ind];
  const opciones = $derived([...ix.objetos.values()].filter(o => inv.has(o.id) && inv.get(o.id) <= maxObjeto && !sinObjetos.includes(inv.get(o.id)) && bolsilloEn(inv.get(o.id)) === pestana).sort((a, c) => a.nombre.localeCompare(c.nombre, 'es')));
  const porNombre = new Map([...ix.objetos.values()].map(o => [o.nombre.toLowerCase(), o]));

  function anadir() {
    error = '';
    const o = porNombre.get(nuevo.trim().toLowerCase());
    if (!o || !inv.has(o.id) || inv.get(o.id) > maxObjeto || sinObjetos.includes(inv.get(o.id))) return (error = `"${nuevo}" no es un objeto de este juego.`);
    const ind = inv.get(o.id);
    if (bolsilloEn(ind) !== pestana) return (error = `${o.nombre} va en otro bolsillo.`);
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
  <div class="filamov">
    <ElegirObjeto {ix} bind:texto={nuevo} vacio="Añadir objeto" etiqueta="Objeto a añadir" lista={opciones} />
    <button type="button" onclick={anadir}>Añadir</button>
  </div>
  {#if error}<p class="error">{error}</p>{/if}
  {#if b.max > 1}<label class="chk cuantos">Cantidad a añadir <input class="cant" type="number" inputmode="numeric" bind:value={nuevoN} /></label>{/if}
  <table class="movs">
    <tbody>
      {#each b.items as it, i (it.indice)}
        <tr><td><span class="obj-f"><Objeto {ix} id={mapa.objetos[it.indice]} /><span>{nombreObj(it.indice)}</span></span></td>
          <td class="n">{#if b.max > 1}<input class="cant" type="number" inputmode="numeric" aria-label={`Cantidad de ${nombreObj(it.indice)}`} bind:value={it.cantidad} oninput={() => (sucio = true)} />{:else}1{/if}</td>
          <td class="n"><button class="peq" aria-label={`Quitar ${nombreObj(it.indice)}`} onclick={() => { b.items.splice(i, 1); sucio = true; }}>Quitar</button></td></tr>
      {:else}<tr><td class="sub">Vacío.</td></tr>{/each}
    </tbody>
  </table>
  <div class="acciones"><button class="prim" disabled={!sucio} onclick={aplicar}>Aplicar cambios</button></div>
</article>

<style>
  .cuantos { margin: 10px 0 12px; }
  .obj-f { display: flex; align-items: center; gap: 8px; }
</style>
